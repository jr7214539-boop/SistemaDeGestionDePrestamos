import { closeDatabase, initDatabase } from '../src/server/db/database.js';
import { prestamoService } from '../src/server/services/prestamoService.js';
import { reciboService } from '../src/server/services/reciboService.js';

console.log('--- REINICIANDO BASE DE DATOS Y POBLANDO DATOS SEMILLA ---');
await initDatabase(true);

console.log('--- GENERANDO 8 PRÉSTAMOS DE PRUEBA EN DISTINTOS ESTADOS ---');

// Préstamo 1: Cliente Juan Pérez (Saldo Insoluto, Mensual, 12 cuotas, Activo con 2 pagos normales)
const p1 = await prestamoService.crearPrestamo({
  cliente_id: 1,
  tipo_prestamo_id: 1, // Personal
  monto: 80000,
  plazo: 12,
  tasa: 3.0,
  tipo_plazo_id: 6, // Mensual
  tipo_amortizacion_id: 2, // Insoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'porcentaje',
  valor_mora: 5,
  seguro_tipo: 'repartido',
  seguro_monto: 1200,
  gasto_cierre: 1500,
  gasto_cierre_financiado: true,
  fecha_apertura: '2026-08-01',
  fecha_primer_pago: '2026-09-01'
});
console.log(`Préstamo 1 creado: #${p1.numero} (Insoluto, Activo)`);

// Aplicar 2 cuotas a P1
await reciboService.aplicarPago({
  prestamo_id: p1.id,
  tipo_pago: 'normal',
  monto_recibido: p1.cuotas[0].valor_cuota,
  fecha: p1.cuotas[0].fecha_pago,
  metodo_pago: 'Transferencia',
  detalles_pago: 'Pago cuota 1 en fecha'
});
await reciboService.aplicarPago({
  prestamo_id: p1.id,
  tipo_pago: 'normal',
  monto_recibido: p1.cuotas[1].valor_cuota,
  fecha: p1.cuotas[1].fecha_pago,
  metodo_pago: 'Efectivo',
  detalles_pago: 'Pago cuota 2 en fecha'
});

// Préstamo 2: Cliente María Gómez (Saldo Absoluto, Quincenal, 6 cuotas, Vencido con Mora)
const p2 = await prestamoService.crearPrestamo({
  cliente_id: 2,
  tipo_prestamo_id: 2, // Vehículo
  monto: 50000,
  plazo: 6,
  tasa: 2.5,
  tipo_plazo_id: 5, // Quincenal
  tipo_amortizacion_id: 1, // Absoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'porcentaje',
  valor_mora: 5,
  seguro_tipo: 'fijo',
  seguro_monto: 250,
  gasto_cierre: 1000,
  gasto_cierre_financiado: false,
  fecha_apertura: '2026-09-01',
  fecha_primer_pago: '2026-09-15'
});
console.log(`Préstamo 2 creado: #${p2.numero} (Absoluto, Vencido)`);

// Préstamo 3: Cliente Carlos Rodríguez (Saldo Fijo, Semanal, 8 cuotas, Activo)
const p3 = await prestamoService.crearPrestamo({
  cliente_id: 3,
  tipo_prestamo_id: 1, // Personal
  monto: 30000,
  plazo: 8,
  tasa: 2.0,
  tipo_plazo_id: 3, // Semanal
  tipo_amortizacion_id: 3, // Fijo
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'monto',
  valor_mora: 300,
  seguro_tipo: 'fijo',
  seguro_monto: 100,
  gasto_cierre: 500,
  gasto_cierre_financiado: false,
  fecha_apertura: '2026-10-01',
  fecha_primer_pago: '2026-10-08'
});
// Pagar la 1ra cuota para que el motor de Saldo Fijo genere automáticamente la 2da cuota
await reciboService.aplicarPago({
  prestamo_id: p3.id,
  tipo_pago: 'normal',
  monto_recibido: p3.cuotas[0].valor_cuota,
  fecha: p3.cuotas[0].fecha_pago,
  metodo_pago: 'Efectivo',
  detalles_pago: 'Pago cuota 1 saldo fijo'
});
console.log(`Préstamo 3 creado: #${p3.numero} (Saldo Fijo, Cuota 1 pagada y Cuota 2 autogenerada)`);

// Préstamo 4: Cliente Ferretería El Progreso (Comercial, Mensual, 10 cuotas, Abono a Capital realizado)
const p4 = await prestamoService.crearPrestamo({
  cliente_id: 4,
  tipo_prestamo_id: 3, // Comercial
  monto: 200000,
  plazo: 10,
  tasa: 2.8,
  tipo_plazo_id: 6, // Mensual
  tipo_amortizacion_id: 2, // Insoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'porcentaje',
  valor_mora: 5,
  seguro_tipo: 'repartido',
  seguro_monto: 2000,
  gasto_cierre: 3000,
  gasto_cierre_financiado: false,
  fecha_apertura: '2026-11-10',
  fecha_primer_pago: '2026-12-10'
});
// Aplicar abono a capital de 50,000
await reciboService.aplicarPago({
  prestamo_id: p4.id,
  tipo_pago: 'abono_capital',
  monto_recibido: 50000,
  metodo_pago: 'Cheque',
  detalles_pago: 'Abono extraordinario a capital'
});
console.log(`Préstamo 4 creado: #${p4.numero} (Insoluto, con Abono a Capital)`);

// Préstamo 5: Cliente David Smith (Vehículo, Intersemanal, 4 cuotas, Totalmente Saldado)
const p5 = await prestamoService.crearPrestamo({
  cliente_id: 6,
  tipo_prestamo_id: 2,
  monto: 40000,
  plazo: 4,
  tasa: 2.0,
  tipo_plazo_id: 4, // Intersemanal
  tipo_amortizacion_id: 1, // Absoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'monto',
  valor_mora: 200,
  seguro_tipo: 'fijo',
  seguro_monto: 150,
  gasto_cierre: 800,
  gasto_cierre_financiado: false,
  fecha_apertura: '2026-07-01',
  fecha_primer_pago: '2026-07-15'
});
// Saldar todas las cuotas
for (const c of p5.cuotas) {
  await reciboService.aplicarPago({
    prestamo_id: p5.id,
    tipo_pago: 'normal',
    monto_recibido: c.valor_cuota,
    fecha: c.fecha_pago,
    metodo_pago: 'Efectivo',
    detalles_pago: `Saldando cuota #${c.numero_cuota}`
  });
}
console.log(`Préstamo 5 creado: #${p5.numero} (Absoluto, Totalmente SALDADO)`);

// Préstamo 6: Cliente Rosa Vargas (Diario con fines de semana excluidos, 15 cuotas, Activo)
const p6 = await prestamoService.crearPrestamo({
  cliente_id: 7,
  tipo_prestamo_id: 1,
  monto: 25000,
  plazo: 15,
  tasa: 3.5,
  tipo_plazo_id: 1, // Diario
  tipo_amortizacion_id: 1, // Absoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'porcentaje',
  valor_mora: 5,
  seguro_tipo: 'fijo',
  seguro_monto: 50,
  gasto_cierre: 300,
  gasto_cierre_financiado: true,
  fecha_apertura: '2026-11-01',
  fecha_primer_pago: '2026-11-02'
});
console.log(`Préstamo 6 creado: #${p6.numero} (Diario, excluyendo sábados y domingos)`);

// Préstamo 7: Cliente Pedro Almonte (Hipotecario, Trimestral, 4 cuotas, Activo)
const p7 = await prestamoService.crearPrestamo({
  cliente_id: 8,
  tipo_prestamo_id: 4,
  monto: 60000,
  plazo: 4,
  tasa: 2.2,
  tipo_plazo_id: 7, // Trimestral
  tipo_amortizacion_id: 2, // Insoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'porcentaje',
  valor_mora: 5,
  seguro_tipo: 'repartido',
  seguro_monto: 800,
  gasto_cierre: 1200,
  gasto_cierre_financiado: false,
  fecha_apertura: '2026-06-01',
  fecha_primer_pago: '2026-09-01'
});
console.log(`Préstamo 7 creado: #${p7.numero} (Trimestral, Insoluto)`);

// Préstamo 8: Cliente Yomaira Bautista (Personal, Quincenal, 6 cuotas, Activo)
const p8 = await prestamoService.crearPrestamo({
  cliente_id: 9,
  tipo_prestamo_id: 1,
  monto: 35000,
  plazo: 6,
  tasa: 3.0,
  tipo_plazo_id: 5, // Quincenal
  tipo_amortizacion_id: 1, // Absoluto
  incluye_sabado: false,
  incluye_domingo: false,
  tipo_mora: 'monto',
  valor_mora: 250,
  seguro_tipo: 'fijo',
  seguro_monto: 100,
  gasto_cierre: 700,
  gasto_cierre_financiado: true,
  fecha_apertura: '2026-10-01',
  fecha_primer_pago: '2026-10-15'
});
console.log(`Préstamo 8 creado: #${p8.numero} (Quincenal, Absoluto)`);

// Sincronizar cuotas vencidas y mora acumulada en la base de datos (p. ej. Préstamo 2 Vencido)
const syncInfo = await prestamoService.sincronizarCuotasVencidas();
console.log(`Sincronización de cartera: ${syncInfo.cuotasActualizadas} cuotas marcadas como Vencidas con mora calculada.`);

console.log('--- BASE DE DATOS Y 8 PRÉSTAMOS SEMILLA GENERADOS SATISFACTORIAMENTE ---');

await closeDatabase();
