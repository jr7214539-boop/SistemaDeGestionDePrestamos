import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/server/index.js';
import { db, runInTransaction } from '../src/server/db/database.js';
import { authService } from '../src/server/services/authService.js';
import { clienteService } from '../src/server/services/clienteService.js';
import { generarTablaAmortizacion } from '../src/server/utils/calculations.js';
import { api } from '../src/client/services/api.js';
import { payloadError, todayISO } from '../src/shared/fieldValidation.js';
import { cajaService } from '../src/server/services/cajaService.js';
import { displayDate } from '../src/shared/displayDate.js';

let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
check(/^1 dic 2026$/.test(displayDate('2026-12-01')), 'Una fecha DATE conserva su día en República Dominicana');
check(displayDate('no-fecha') === 'Fecha no válida', 'Fecha incorrecta no rompe el comprobante');
check(todayISO('2026-12-02T02:30:00Z') === '2026-12-01', 'A las 22:30 dominicanas no se adelanta el día');
check((await db.prepare('SHOW TIME ZONE').get()).TimeZone === 'America/Santo_Domingo', 'PostgreSQL usa el día local dominicano');
const rollbackCase = async callback => {
  const marker = new Error('ROLLBACK_AUDIT');
  try { await runInTransaction(async () => { await callback(); throw marker; }); }
  catch (error) { if (error !== marker) throw error; }
};
const administrator = await db.prepare("SELECT id FROM usuarios WHERE rol='Administrador' AND estado='Activo' ORDER BY id LIMIT 1").get();
await rollbackCase(async () => {
  await assert.rejects(() => authService.create({nombre:'Prueba Clave',usuario:'clave_simple_prueba',password:'abcdef1234',rol:'Cajero'}), /10 caracteres.*mayúscula.*minúscula.*número/);
  const user = await authService.create({nombre:'Prueba Clave',usuario:'clave_simple_prueba',password:'ClaveSegura123',rol:'Cajero'});
  check(Boolean(user.id), 'Contraseñas con longitud y composición segura aceptadas');
});
await rollbackCase(async () => {
  const receipt = await db.prepare('SELECT id, fecha, monto_recibido FROM recibos_ingreso WHERE estado=\'Activo\' ORDER BY id LIMIT 1').get();
  assert.ok(receipt);
  await db.prepare("UPDATE recibos_ingreso SET metodo_pago='Efectivo'").run();
  for (const [label, category] of [['Transferencia Bancaria','Transferencia'],['Tarjeta de Débito / Crédito','Tarjeta']]) {
    await db.prepare('UPDATE recibos_ingreso SET metodo_pago=? WHERE id=?').run(label,receipt.id);
    const caja = await cajaService.getArqueo({fecha:receipt.fecha});
    check(caja.porMetodoPago[category] === receipt.monto_recibido, 'Caja clasifica correctamente '+label);
  }
});

await rollbackCase(async () => {
  await db.prepare("UPDATE usuarios SET estado='Inactivo' WHERE rol='Administrador' AND id<>?").run(administrator.id);
  await assert.rejects(() => authService.setEstado(administrator.id, 'Inactivo'), /al menos un administrador/);
  await assert.rejects(() => authService.update(administrator.id, { rol: 'Cajero' }), /al menos un administrador/);
  check(true, 'Protección del último administrador');
});
await rollbackCase(async () => {
  const saved = await authService.actualizarFoto(administrator.id, '/avatars/corporativo-1.svg');
  check(saved.foto === '/avatars/corporativo-1.svg', 'Guardar un avatar de la galería');
  await assert.rejects(() => authService.actualizarFoto(administrator.id, 'data:image/svg+xml;base64,PHN2Zz4='), /PNG, JPEG o WebP/);
  await assert.rejects(() => authService.actualizarFoto(administrator.id, 'data:image/png;base64,aG9sYQ=='), /contenido del archivo/);
  await assert.rejects(() => authService.actualizarFoto(administrator.id, {}), /imagen válida/);
  check(true, 'Fotos con tipo o contenido incorrecto rechazadas');
});
await rollbackCase(async () => {
  const people = await db.prepare('SELECT id FROM clientes ORDER BY id LIMIT 2').all();
  await db.prepare('UPDATE clientes SET id_garante=? WHERE id=?').run(people[1].id, people[0].id);
  await db.prepare('UPDATE clientes SET id_garante=? WHERE id=?').run(people[0].id, people[1].id);
  const person = await clienteService.getById(people[0].id);
  check(person.garante.id === people[1].id && person.garante.garante === null, 'Garantes cruzados sin recursión infinita');
});
await rollbackCase(async () => {
  const row = await db.prepare('SELECT c.id FROM clientes c WHERE c.id_garante IS NOT NULL ORDER BY c.id LIMIT 1').get();
  const person = await clienteService.getById(row.id);
  const updated = await clienteService.save({ ...person,
    telefonos: [{ tipo:'celular', numero:'809-555-1111', principal:0 }, { tipo:'casa', numero:'829-555-2222', principal:1 }]
  });
  check(updated.telefonos.filter(phone => phone.principal === 1).length === 1 && updated.telefonos.find(phone => phone.principal === 1).numero === '829-555-2222', 'Conservar el segundo teléfono como único principal');
});

const normal = { monto:10000, plazo:12, tasa:3, diasPeriodo:30, codigoPlazo:'mensual', codigoAmortizacion:'insoluto', fechaPrimerPago:'2026-12-01' };
for (const invalid of [{monto:Infinity},{monto:-1},{plazo:2.5},{plazo:0},{plazo:121},{tasa:NaN},{seguroMonto:-1},{fechaPrimerPago:'2026-02-30'}]) {
  assert.throws(() => generarTablaAmortizacion({...normal,...invalid})); checks++;
}
const missing = await request(app).get('/api/ruta-inexistente').timeout(3000);
check(missing.status === 404 && missing.type === 'application/json', 'Rutas de API inexistentes responden sin colgar la solicitud');
const malformed = await request(app).post('/api/auth/login').set('Content-Type','application/json').send('{mal').timeout(3000);
check(malformed.status === 400 && malformed.body.success === false, 'JSON mal formado responde con error JSON');
const bodyArray = await request(app).post('/api/auth/login').send([]);
check(bodyArray.status === 400, 'El cuerpo de una solicitud debe ser un objeto');
const badDate = await request(app).get('/api/caja/arqueo?fecha=2026-02-30');
check(badDate.status === 400, 'Fechas de consulta inválidas');
const badLimit = await request(app).get('/api/clientes?limit=-2');
check(badLimit.status === 400, 'Paginación inválida');
check(await authService.verifyToken('no-es-token') === null, 'Token mal formado rechazado');
const cajeroSession = await authService.login('cajero', 'cajero123');
const arqueoAjeno = await request(app).get('/api/caja/arqueo?usuario=admin')
  .set('Authorization', `Bearer ${cajeroSession.token}`);
check(arqueoAjeno.status === 200 && arqueoAjeno.body.data.usuarioFiltro === 'cajero', 'Un cajero solo consulta su propio arqueo aunque altere el filtro');
const consultaCajero = await request(app).get('/api/prestamos?estado=Saldado&limit=500')
  .set('Authorization', `Bearer ${cajeroSession.token}`);
check(consultaCajero.status === 200 && consultaCajero.body.data.every(prestamo => prestamo.estado === 'Activo'), 'La consulta del cajero solo muestra préstamos activos');
const prestamoCerrado = await db.prepare("SELECT id FROM prestamos WHERE estado <> 'Activo' ORDER BY id LIMIT 1").get();
if (prestamoCerrado) {
  const detalleCerrado = await request(app).get(`/api/prestamos/${prestamoCerrado.id}`)
    .set('Authorization', `Bearer ${cajeroSession.token}`);
  check(detalleCerrado.status === 404, 'Un cajero no obtiene el detalle de préstamos cerrados');
}
const pngHeader = Buffer.from('%PDF-1.7\n'+'x'.repeat(10000)).toString('base64');
check(payloadError({ pdf_base64: pngHeader }) === '', 'Un PDF no se trata como un campo de texto de 5000 caracteres');

// Regresión del cliente HTTP: el encabezado de idempotencia no debe quitar Bearer ni JSON.
const savedFetch = globalThis.fetch;
const savedWindow = globalThis.window;
try {
  let headers;
  globalThis.window = { localStorage: { getItem: () => 'token-auditoria' } };
  globalThis.fetch = async (_url, options) => { headers = options.headers; return new Response(JSON.stringify({ success:true }), {status:200}); };
  await api.aplicarPago({ monto_recibido:1, idempotency_key:'auditoria-idempotencia' });
  check(headers.Authorization === 'Bearer token-auditoria' && headers['Content-Type'] === 'application/json' && headers['Idempotency-Key'] === 'auditoria-idempotencia', 'Cobros conservan autenticación, JSON e idempotencia');
} finally {
  globalThis.fetch = savedFetch;
  if (savedWindow === undefined) delete globalThis.window; else globalThis.window = savedWindow;
}
console.log(`[AUDITORÍA] ${checks} comprobaciones adicionales superadas: cuentas, fotos, garantes, teléfonos, cálculo, API y cobros.`);
