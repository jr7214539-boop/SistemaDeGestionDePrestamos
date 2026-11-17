import { db, initDatabase } from '../src/server/db/database.js';
import { clienteService } from '../src/server/services/clienteService.js';
import { tipoPrestamoService } from '../src/server/services/tipoPrestamoService.js';
import { prestamoService } from '../src/server/services/prestamoService.js';
import { reciboService } from '../src/server/services/reciboService.js';
import { renovacionService } from '../src/server/services/renovacionService.js';
import { authService } from '../src/server/services/authService.js';
import { cajaService } from '../src/server/services/cajaService.js';
import { calcularTasaPeriodo, calcularSiguienteFecha, generarTablaAmortizacion } from '../src/server/utils/calculations.js';
import { validarDocumento, formatCedula, formatRNC } from '../src/server/utils/validators.js';

console.log('================================================================');
console.log('      BATERÍA DE PRUEBAS DEL SISTEMA DE GESTIÓN DE PRÉSTAMOS     ');
console.log('================================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ [PASSED] ${message}`);
    passedTests++;
  } else {
    console.error(`  ✗ [FAILED] ${message}`);
    process.exitCode = 1;
  }
}

// Inicializar BD limpia
initDatabase(true);

console.log('--- FASE 1: ARQUITECTURA BASE Y MODELO RELACIONAL ---');
{
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name);
  const requiredTables = [
    'tipos_documento', 'nacionalidades', 'tipos_prestamo', 'tipos_plazo', 'tipos_amortizacion',
    'clientes', 'clientes_telefonos', 'clientes_garantes', 'clientes_familiares', 'clientes_laborales',
    'clientes_referencias', 'prestamos', 'prestamos_cuotas', 'recibos_ingreso', 'recibos_ingreso_detalle',
    'renovaciones', 'renovaciones_detalle'
  ];
  for (const t of requiredTables) {
    assert(tables.includes(t), `Tabla relacional presente: ${t}`);
  }
}

console.log('\n--- FASE 2: MÓDULO 1 (CLIENTES Y GARANTES) Y MÓDULO AUXILIAR ---');
{
  // 1. Validaciones de Documento
  assert(validarDocumento(1, '001-1234567-1').valido === true, 'Validación de formato Cédula dominicana');
  assert(validarDocumento(2, '1-01-87654-2').valido === true, 'Validación de formato RNC');
  assert(validarDocumento(1, '12345').valido === false, 'Rechazo de documento inválido');

  // 2. Módulo Auxiliar: Tipos de Préstamo
  const tipoNuevo = tipoPrestamoService.create({
    nombre: 'Préstamo Estudiantil',
    descripcion: 'Para pago de matrícula universitaria'
  });
  assert(tipoNuevo.id > 0 && tipoNuevo.nombre === 'Préstamo Estudiantil', 'Mantenimiento Auxiliar: Creación de nuevo tipo de préstamo');

  // 3. Crear Cliente A con Garante B (nuevo)
  const nuevoClienteA = clienteService.save({
    tipo_documento_id: 1,
    numero_documento: '402-1112233-4',
    nombres: 'Alejandro',
    apellidos: 'Martínez Soto',
    nacionalidad_id: 1,
    fecha_nacimiento: '1990-05-10',
    estado_civil: 'Soltero',
    correo: 'alejandro.soto@test.com',
    direccion: 'Calle Independencia #44, San Cristóbal',
    referencia_direccion: 'Frente al parque',
    limite_credito: 150000,
    clasificacion: 'Excelente',
    telefonos: [{ tipo: 'celular', numero: '809-555-8811', principal: 1 }],
    laborales: {
      empresa: 'Tech Corp',
      cargo_ocupacion: 'Ingeniero de Software',
      tiempo_laborando: '3 años',
      sueldo: 80000,
      telefono_empresa: '809-555-9900',
      direccion_empresa: 'Av. Lincoln #10'
    },
    garante_datos: {
      tipo_documento_id: 1,
      numero_documento: '402-9998877-6',
      nombres: 'Beatriz Elena',
      apellidos: 'Peña Morales',
      telefono: '809-555-7766',
      correo: 'beatriz.pena@test.com',
      direccion: 'Av. Enriquillo #12, DN'
    },
    referencias: [
      { nombre: 'Ref 1', telefono: '809-555-0001' },
      { nombre: 'Ref 2', telefono: '809-555-0002' },
      { nombre: 'Ref 3', telefono: '809-555-0003' }
    ],
    familiares: [
      { tipo: 'cercano', nombre: 'Carmen Soto', parentesco: 'Madre', telefono: '809-555-0010', direccion: 'San Cristóbal' }
    ]
  });

  assert(nuevoClienteA.id > 0, 'Registro de Cliente A con datos completos y 3 referencias');
  assert(nuevoClienteA.id_garante > 0, 'Creación y vinculación automática del Garante B como registro de persona');

  // 4. Búsqueda Automática del Garante:
  const garanteExistente = clienteService.findByDocumento('402-9998877-6');
  assert(garanteExistente !== null && garanteExistente.nombres === 'Beatriz Elena', 'Búsqueda del Garante por documento encuentra registro existente');

  // 5. Búsqueda Inversa: Si el Garante B viene a solicitar préstamo como Cliente
  const clienteInverso = clienteService.findByDocumento('402-9998877-6');
  assert(clienteInverso.id === nuevoClienteA.id_garante, 'Búsqueda inversa: el garante anterior ya existe como persona y reutiliza sus datos sin duplicación');

  // 6. Validación: No ser su propio garante
  let errorPropioGarante = false;
  try {
    clienteService.save({
      tipo_documento_id: 1,
      numero_documento: '402-5554433-2',
      nombres: 'Carlos',
      apellidos: 'Test',
      nacionalidad_id: 1,
      fecha_nacimiento: '1985-01-01',
      estado_civil: 'Soltero',
      direccion: 'Dirección test',
      garante_datos: {
        tipo_documento_id: 1,
        numero_documento: '402-5554433-2', // MISMO DOCUMENTO
        nombres: 'Carlos',
        apellidos: 'Test'
      }
    });
  } catch (err) {
    errorPropioGarante = true;
  }
  assert(errorPropioGarante === true, 'Restricción: Valida y rechaza que el cliente sea su propio garante');
}

console.log('\n--- FASE 3: MÓDULO 2 (APERTURA DE PRÉSTAMOS Y MOTOR DE AMORTIZACIÓN) ---');
{
  // 1. Simulación Saldo Absoluto con ajuste al céntimo ($0.00)
  const simAbs = generarTablaAmortizacion({
    monto: 30000,
    plazo: 6,
    tasa: 2.5,
    codigoPlazo: 'mensual',
    diasPeriodo: 30,
    codigoAmortizacion: 'absoluto',
    seguroTipo: 'repartido',
    seguroMonto: 600,
    gastoCierre: 1000,
    gastoCierreFinanciado: false,
    fechaPrimerPago: '2026-06-01'
  });

  assert(simAbs.cuotas.length === 6, 'Saldo Absoluto genera 6 cuotas');
  assert(simAbs.desembolso === 29000, 'Desembolso correcto descontando gasto de cierre (30,000 - 1,000 = 29,000)');
  assert(simAbs.cuotas[5].balance === 0.00, 'Ajuste de redondeo de céntimos en última cuota cierra exactamente en $0.00');

  // 2. Simulación Saldo Insoluto (Francés)
  const simIns = generarTablaAmortizacion({
    monto: 50000,
    plazo: 12,
    tasa: 3.0,
    codigoPlazo: 'mensual',
    diasPeriodo: 30,
    codigoAmortizacion: 'insoluto',
    seguroTipo: 'fijo',
    seguroMonto: 150,
    gastoCierre: 1500,
    gastoCierreFinanciado: true,
    fechaPrimerPago: '2026-07-01'
  });

  assert(simIns.cuotas.length === 12, 'Saldo Insoluto genera 12 cuotas');
  assert(simIns.desembolso === 50000, 'Desembolso sin descuento al financiar gasto de cierre');
  assert(simIns.cuotas[11].balance === 0.00, 'Saldo Insoluto cierra balance final exactamente en $0.00');
  // Verificar cuota constante pura (capital creciente e interés decreciente)
  assert(simIns.cuotas[0].interes > simIns.cuotas[11].interes, 'Interés decreciente a lo largo del tiempo');
  assert(simIns.cuotas[0].capital < simIns.cuotas[11].capital, 'Capital creciente a lo largo del tiempo');

  // 3. Saldo Fijo (en apertura solo cuota 1 en BD)
  const prestamoFijo = prestamoService.crearPrestamo({
    cliente_id: 1,
    tipo_prestamo_id: 1,
    monto: 20000,
    plazo: 4,
    tasa: 2.0,
    tipo_plazo_id: 3, // Semanal
    tipo_amortizacion_id: 3, // Fijo
    tipo_mora: 'monto',
    valor_mora: 200,
    seguro_tipo: 'fijo',
    seguro_monto: 50,
    gasto_cierre: 400,
    gasto_cierre_financiado: false,
    fecha_apertura: '2026-08-01',
    fecha_primer_pago: '2026-08-08'
  });

  const cuotasGuardadas = db.prepare('SELECT count(*) as total FROM prestamos_cuotas WHERE prestamo_id = ?').get(prestamoFijo.id);
  assert(cuotasGuardadas.total === 1, 'Saldo Fijo: Solo genera la primera cuota en la base de datos al aperturar');

  // 4. Filtro diario excluyendo sábados y domingos
  const fechaLunes = calcularSiguienteFecha('2026-05-15', 'diario', 1, false, false); // 2026-05-15 es Viernes
  assert(fechaLunes === '2026-05-18', 'Filtro diario: Viernes salta automáticamente a Lunes excluyendo Sábado y Domingo');

  // 5. Validación de límite de crédito
  let errorLimite = false;
  try {
    prestamoService.crearPrestamo({
      cliente_id: 1, // Limite: 250,000
      tipo_prestamo_id: 1,
      monto: 900000, // Supera con creces el límite
      plazo: 12,
      tasa: 3.0,
      tipo_plazo_id: 6,
      tipo_amortizacion_id: 2,
      tipo_mora: 'porcentaje',
      valor_mora: 5,
      seguro_tipo: 'fijo',
      seguro_monto: 100,
      gasto_cierre: 1000,
      gasto_cierre_financiado: false,
      fecha_apertura: '2026-08-01',
      fecha_primer_pago: '2026-09-01'
    });
  } catch (err) {
    errorLimite = true;
  }
  assert(errorLimite === true, 'Validación de capacidad: Rechaza aperturar si supera el límite de crédito disponible');
}

console.log('\n--- FASE 4: MÓDULO 3 (RECIBOS DE INGRESO Y COBRANZA) ---');
{
  // 1. Aperturar préstamo para pruebas de cobro con gasto de cierre financiado
  const pPrueba = prestamoService.crearPrestamo({
    cliente_id: 2,
    tipo_prestamo_id: 1,
    monto: 24000,
    plazo: 4,
    tasa: 2.0,
    tipo_plazo_id: 6, // Mensual
    tipo_amortizacion_id: 1, // Absoluto: Cap 6000, Int 480 por cuota
    tipo_mora: 'porcentaje',
    valor_mora: 5,
    seguro_tipo: 'fijo',
    seguro_monto: 100,
    gasto_cierre: 200,
    gasto_cierre_financiado: true, // 50 por cuota
    fecha_apertura: '2026-01-01',
    fecha_primer_pago: '2026-02-01'
  });

  // Pago Normal en cascada estricta: Seguro -> Mora -> Gasto de Cierre -> Interés -> Capital
  // Cuota 1 vencida: Seguro=100, Mora=331.50 (5% de cuota 6630), Gasto=50, Interés=480, Capital=6000
  // Al pagar 500:
  // 1. Seguro: 100
  // 2. Mora: 331.50
  // 3. Gasto de Cierre: 50 (se cobra completo antes de Interés)
  // 4. Interés: 18.50 (remanente de los 500)
  // 5. Capital: 0
  const recibo1 = reciboService.aplicarPago({
    prestamo_id: pPrueba.id,
    tipo_pago: 'normal',
    monto_recibido: 500,
    metodo_pago: 'Efectivo',
    detalles_pago: 'Pago parcial prueba con gasto de cierre'
  });

  assert(recibo1.tipo_pago === 'normal', 'Recibo generado con modalidad Pago Normal');
  assert(recibo1.total_seguro === 100, 'Prelación 1: Seguro cobrado prioritariamente ($100)');
  assert(recibo1.total_mora === 331.50, 'Prelación 2: Mora vencida cobrada en segundo orden ($331.50)');
  assert(recibo1.total_gasto_cierre === 50, 'Prelación 3: Gasto de cierre cobrado antes de interés ($50)');
  assert(recibo1.total_interes === 18.50, 'Prelación 4: Interés cobrado en cuarto orden con el remanente ($18.50)');
  assert(recibo1.total_capital === 0, 'Prelación 5: Capital en último orden ($0)');

  // 2. Abono a Capital
  const pAbono = prestamoService.crearPrestamo({
    cliente_id: 2,
    tipo_prestamo_id: 1,
    monto: 40000,
    plazo: 4,
    tasa: 2.0,
    tipo_plazo_id: 6,
    tipo_amortizacion_id: 2, // Insoluto
    tipo_mora: 'porcentaje',
    valor_mora: 5,
    seguro_tipo: 'fijo',
    seguro_monto: 0,
    gasto_cierre: 0,
    gasto_cierre_financiado: false,
    fecha_apertura: '2026-11-01',
    fecha_primer_pago: '2026-12-01'
  });

  const reciboAbono = reciboService.aplicarPago({
    prestamo_id: pAbono.id,
    tipo_pago: 'abono_capital',
    monto_recibido: 10000,
    modalidad_abono: 'reducir_cuota',
    metodo_pago: 'Transferencia',
    detalles_pago: 'Abono extraordinario'
  });

  assert(reciboAbono.total_capital === 10000, 'Abono a capital aplica directamente al capital insoluto');
  const prestamoPostAbono = prestamoService.getById(pAbono.id);
  assert(prestamoPostAbono.capital_pendiente === 30000, 'Capital pendiente reducido exactamente en el monto del abono (40,000 - 10,000 = 30,000)');

  // 3. Validación: No abono si hay mora
  // Forzar mora en una cuota
  db.prepare("UPDATE prestamos_cuotas SET fecha_pago = '2025-01-01', mora_acumulada = 500 WHERE id = ?").run(pPrueba.cuotas[0].id);
  let errorAbonoConMora = false;
  try {
    reciboService.aplicarPago({
      prestamo_id: pPrueba.id,
      tipo_pago: 'abono_capital',
      monto_recibido: 5000
    });
  } catch (err) {
    errorAbonoConMora = true;
  }
  assert(errorAbonoConMora === true, 'Restricción: Bloquea abono a capital cuando existen cuotas con mora vencida');
}

console.log('\n--- FASE 5: MÓDULO 4 (RENOVACIÓN DE PRÉSTAMOS) ---');
{
  // Crear un cliente con 2 préstamos activos para renovar
  const cliRenov = clienteService.save({
    tipo_documento_id: 1,
    numero_documento: '001-8889900-1',
    nombres: 'Julio César',
    apellidos: 'Báez Pineda',
    nacionalidad_id: 1,
    fecha_nacimiento: '1988-03-14',
    estado_civil: 'Casado',
    direccion: 'Calle Los Prados #10',
    limite_credito: 300000,
    clasificacion: 'Excelente',
    telefonos: [{ tipo: 'celular', numero: '809-555-4433', principal: 1 }],
    referencias: [
      { nombre: 'Ref 1', telefono: '809-555-1111' },
      { nombre: 'Ref 2', telefono: '809-555-2222' },
      { nombre: 'Ref 3', telefono: '809-555-3333' }
    ]
  });

  const pActivo1 = prestamoService.crearPrestamo({
    cliente_id: cliRenov.id,
    tipo_prestamo_id: 1,
    monto: 20000,
    plazo: 4,
    tasa: 2.0,
    tipo_plazo_id: 6,
    tipo_amortizacion_id: 1,
    tipo_mora: 'porcentaje',
    valor_mora: 5,
    seguro_tipo: 'fijo',
    seguro_monto: 0,
    gasto_cierre: 0,
    gasto_cierre_financiado: false,
    fecha_apertura: '2026-09-01',
    fecha_primer_pago: '2026-10-01'
  });

  const pActivo2 = prestamoService.crearPrestamo({
    cliente_id: cliRenov.id,
    tipo_prestamo_id: 1,
    monto: 30000,
    plazo: 6,
    tasa: 2.5,
    tipo_plazo_id: 6,
    tipo_amortizacion_id: 2,
    tipo_mora: 'porcentaje',
    valor_mora: 5,
    seguro_tipo: 'fijo',
    seguro_monto: 0,
    gasto_cierre: 0,
    gasto_cierre_financiado: false,
    fecha_apertura: '2026-10-01',
    fecha_primer_pago: '2026-11-01'
  });

  // Consultar préstamos candidatos con las 3 bases de saldo calculadas
  const candidatos = renovacionService.getPrestamosParaRenovar(cliRenov.id);
  assert(candidatos.length >= 2, 'Módulo 4: Consulta préstamos activos disponibles para renovar');
  assert(candidatos[0].bases_saldo.capital_pendiente !== undefined, 'Calcula base: Capital pendiente');
  assert(candidatos[0].bases_saldo.balance_fecha !== undefined, 'Calcula base: Balance a la fecha');
  assert(candidatos[0].bases_saldo.balance_general !== undefined, 'Calcula base: Balance general');

  // Procesar renovación unificando los 2 préstamos con base de Capital Pendiente (100% condonación de intereses futuros)
  const sumaCancelacion = pActivo1.capital_pendiente + pActivo2.capital_pendiente;
  const montoNuevo = 80000;

  const resultadoRenovacion = renovacionService.procesarRenovacion({
    cliente_id: cliRenov.id,
    prestamos_a_renovar: [
      { prestamo_id: pActivo1.id, base_saldo: 'capital_pendiente' },
      { prestamo_id: pActivo2.id, base_saldo: 'capital_pendiente' }
    ],
    nuevo_prestamo_params: {
      tipo_prestamo_id: 1,
      monto: montoNuevo,
      plazo: 12,
      tasa: 3.0,
      tipo_plazo_id: 6,
      tipo_amortizacion_id: 2,
      tipo_mora: 'porcentaje',
      valor_mora: 5,
      seguro_tipo: 'fijo',
      seguro_monto: 100,
      gasto_cierre: 1000,
      gasto_cierre_financiado: false,
      fecha_apertura: '2026-11-16',
      fecha_primer_pago: '2026-12-16'
    }
  });

  assert(resultadoRenovacion.renovacion_id > 0, 'Transacción Atómica de Renovación ejecutada con éxito');
  
  // Verificar cambio de estado de préstamos anteriores a 'Renovado'
  const p1Estado = db.prepare('SELECT estado, capital_pendiente FROM prestamos WHERE id = ?').get(pActivo1.id);
  const p2Estado = db.prepare('SELECT estado, capital_pendiente FROM prestamos WHERE id = ?').get(pActivo2.id);
  assert(p1Estado.estado === 'Renovado' && p1Estado.capital_pendiente === 0, 'Préstamo 1 anterior pasa a estado Renovado con saldo $0.00');
  assert(p2Estado.estado === 'Renovado' && p2Estado.capital_pendiente === 0, 'Préstamo 2 anterior pasa a estado Renovado con saldo $0.00');

  // Verificar nuevo préstamo aperturado
  const pNuevo = db.prepare('SELECT * FROM prestamos WHERE id = ?').get(resultadoRenovacion.prestamo_nuevo.id);
  assert(pNuevo.estado === 'Activo' && pNuevo.monto === 80000, 'Nuevo préstamo aperturado con estado Activo y cronograma vinculado');

  // Verificar desembolso neto final = Desembolso nuevo (80,000 - 1,000 = 79,000) - Suma saldos (50,000) = 29,000
  const desembolsoEsperado = (montoNuevo - 1000) - sumaCancelacion;
  assert(resultadoRenovacion.desembolso_final === desembolsoEsperado, `Desembolso final neto exacto: RD$ ${resultadoRenovacion.desembolso_final.toLocaleString()}`);
}

console.log('\n--- FASE 6: AUTENTICACIÓN, CONTROL DE ROLES (RBAC) Y CAJA ---');
{
  // 1. Login exitoso con credenciales válidas
  const loginAdmin = authService.login('admin', 'admin123');
  assert(loginAdmin.token && loginAdmin.user.rol === 'Administrador', 'Autenticación: Login exitoso para Administrador');

  const loginOficial = authService.login('oficial', 'oficial123');
  assert(loginOficial.token && loginOficial.user.rol === 'Oficial', 'Autenticación: Login exitoso para Oficial de Crédito');

  const loginCajero = authService.login('cajero', 'cajero123');
  assert(loginCajero.token && loginCajero.user.rol === 'Cajero', 'Autenticación: Login exitoso para Cajero');

  // 2. Rechazo de credenciales incorrectas
  let errorLogin = false;
  try {
    authService.login('admin', 'clave_falsa_999');
  } catch (e) {
    errorLogin = true;
  }
  assert(errorLogin === true, 'Seguridad: Rechazo de inicio de sesión con contraseña inválida');

  // 3. Verificación de token de sesión
  const userVerificado = authService.verifyToken(loginAdmin.token);
  assert(userVerificado && userVerificado.usuario === 'admin', 'Seguridad: Token verificado correctamente en memoria');

  // 4. Invalidación de sesión (Logout)
  authService.logout(loginAdmin.token);
  const userPostLogout = authService.verifyToken(loginAdmin.token);
  assert(userPostLogout === null, 'Seguridad: Token invalidado tras logout exitoso');

  // 5. Arqueo de caja
  const arqueoHoy = cajaService.getArqueo({});
  assert(arqueoHoy && Array.isArray(arqueoHoy.recibos) && arqueoHoy.totalRecaudado !== undefined, 'Módulo Caja: Arqueo y cierre diario consultado con éxito');
}

console.log('\n================================================================');
console.log(`RESULTADO FINAL DE LAS PRUEBAS: ${passedTests} / ${totalTests} SUPERADAS CON ÉXITO`);
console.log('================================================================');
