import express from 'express';
import rateLimit from 'express-rate-limit';
import { fieldError } from '../../shared/fieldValidation.js';
import { db, initDatabase } from '../db/database.js';
import { clienteService } from '../services/clienteService.js';
import { tipoPrestamoService } from '../services/tipoPrestamoService.js';
import { prestamoService } from '../services/prestamoService.js';
import { reciboService } from '../services/reciboService.js';
import { renovacionService } from '../services/renovacionService.js';
import { authService } from '../services/authService.js';
import { cajaService } from '../services/cajaService.js';
import { geocodificacionService } from '../services/geocodificacionService.js';
import { emailService } from '../services/emailService.js';

const router = express.Router();
const isProduction = process.env.NODE_ENV === 'production';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    error: 'Demasiados intentos de acceso. Espere 15 minutos antes de volver a intentarlo.'
  }
});

const internalError = (res, error) => {
  if (!isProduction) {
    return res.status(500).json({ success: false, error: error.message });
  }
  return res.status(500).json({ success: false, error: 'Ocurrió un error interno. Intente nuevamente.' });
};

// Middleware de extracción de token Bearer
router.use(async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const user = await authService.verifyToken(token);
      if (user) {
        req.user = user;
      }
    }
    return next();
  } catch (error) {
    return internalError(res, error);
  }
});

for (const key of ['id', 'clienteId']) router.param(key, (req, res, next, value) => {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
    return res.status(400).json({ success: false, error: 'El identificador no es válido.' });
  }
  next();
});
router.use((req, res, next) => {
  if (req.query.fecha && fieldError(req.query.fecha, 'date')) return res.status(400).json({ success: false, error: 'La fecha de consulta no es válida.' });
  if (req.query.limit !== undefined && (!/^\d+$/.test(req.query.limit) || Number(req.query.limit) < 1 || Number(req.query.limit) > 500)) return res.status(400).json({ success: false, error: 'El límite debe ser un entero entre 1 y 500.' });
  next();
});

// Middleware: Requerir autenticación
export const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Acceso no autorizado. Debe iniciar sesión con un token válido.'
    });
  }
  next();
};

// Middleware: Requerir rol específico
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Acceso no autorizado. Debe iniciar sesión.'
    });
  }
  if (roles.length > 0 && !roles.includes(req.user.rol)) {
    return res.status(403).json({
      success: false,
      error: `Permiso denegado. Se requiere uno de los siguientes roles: ${roles.join(', ')}.`
    });
  }
  next();
};

// Helper estricto: Obtener nombre del usuario autenticado (sin permitir falsificación)
const getUsuarioActivo = (req) => {
  if (!req.user?.usuario) {
    throw new Error('Usuario no autenticado.');
  }
  return req.user.usuario;
};

// -------------------------------------------------------------
// AUTENTICACIÓN Y USUARIOS (LOGIN & RBAC)
// -------------------------------------------------------------
router.post('/auth/login', loginLimiter, async (req, res) => {
  try {
    const { usuario, password } = req.body;
    const result = await authService.login(usuario, password);
    res.json({ success: true, data: result, message: `Bienvenido(a), ${result.user.nombre}.` });
  } catch (error) {
    if (['Debe ingresar usuario y contraseña.', 'Credenciales incorrectas o usuario inactivo.'].includes(error.message)) {
      return res.status(401).json({ success: false, error: error.message });
    }
    return internalError(res, error);
  }
});

router.get('/auth/me', requireAuth, async (req, res) => {
  res.json({ success: true, data: req.user });
});

// Cambiar contraseña del usuario activo
router.put('/auth/cambiar-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const token = req.headers.authorization?.substring(7) || null;
    await authService.cambiarPassword(req.user.id, currentPassword, newPassword, token);
    res.json({ success: true, message: 'Contraseña actualizada exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Actualizar foto de perfil del usuario activo
router.put('/auth/foto', requireAuth, async (req, res) => {
  try {
    const { foto } = req.body;
    const user = await authService.actualizarFoto(req.user.id, foto);
    res.json({ success: true, data: user, message: 'Foto de perfil actualizada exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Actualizar datos personales de perfil
router.put('/auth/perfil', requireAuth, async (req, res) => {
  try {
    const { nombre, correo } = req.body;
    const user = await authService.actualizarPerfil(req.user.id, { nombre, correo });
    res.json({ success: true, data: user, message: 'Perfil actualizado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/auth/logout', requireAuth, async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      await authService.logout(authHeader.substring(7));
    }
    return res.json({ success: true, message: 'Sesión cerrada exitosamente.' });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/usuarios', requireRole('Administrador'), async (req, res) => {
  try {
    const usuarios = await authService.getAll();
    res.json({ success: true, data: usuarios });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/usuarios', requireRole('Administrador'), async (req, res) => {
  try {
    const usuario = await authService.create(req.body);
    res.status(201).json({ success: true, data: usuario, message: 'Usuario creado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/usuarios/:id', requireRole('Administrador'), async (req, res) => {
  try {
    const usuario = await authService.update(req.params.id, req.body);
    res.json({ success: true, data: usuario, message: 'Usuario actualizado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/usuarios/:id/estado', requireRole('Administrador'), async (req, res) => {
  try {
    const usuario = await authService.setEstado(req.params.id, req.body.estado);
    res.json({ success: true, data: usuario, message: 'Estado del usuario actualizado.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// ARQUEO Y CIERRE DE CAJA DIARIO
// -------------------------------------------------------------
router.get('/caja/arqueo', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const { fecha } = req.query;
    const esAdministrador = req.user.rol === 'Administrador';
    const usuarioSolicitado = typeof req.query.usuario === 'string' ? req.query.usuario : '';
    const usuario = esAdministrador ? usuarioSolicitado : req.user.usuario;
    const data = await cajaService.getArqueo({
      fecha,
      usuario,
      usuarioActivo: esAdministrador ? (usuario || req.user.usuario) : req.user.usuario
    });
    res.json({ success: true, data });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/caja/cierres/:fecha', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const cierre = await cajaService.getCierre({ fecha: req.params.fecha, usuario: req.user.usuario });
    res.json({ success: true, data: cierre });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/caja/cierres', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const cierre = await cajaService.cerrarCaja(req.body, getUsuarioActivo(req));
    res.status(201).json({ success: true, data: cierre, message: 'Cierre de caja guardado correctamente.' });
  } catch (error) {
    const status = /ya fue cerrada/i.test(error.message) ? 409 : 400;
    res.status(status).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// DASHBOARD & RESUMEN
// -------------------------------------------------------------
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const totalClientes = (await db.prepare("SELECT count(*) as count FROM clientes WHERE estado = 'Activo'").get()).count;
    const prestamosActivos = await db.prepare("SELECT count(*) as count, COALESCE(SUM(capital_pendiente), 0) as cartera FROM prestamos WHERE estado = 'Activo'").get();
    const totalPrestado = (await db.prepare("SELECT COALESCE(SUM(monto), 0) as total FROM prestamos").get()).total;
    const totalCobrado = (await db.prepare("SELECT COALESCE(SUM(monto_recibido), 0) as total FROM recibos_ingreso WHERE estado = 'Activo'").get()).total;

    // Cuotas vencidas
    const ahora = new Date();
    const hoyStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Santo_Domingo',
      year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(ahora);
    const horaCorte = new Intl.DateTimeFormat('es-DO', {
      timeZone: 'America/Santo_Domingo',
      hour: '2-digit', minute: '2-digit', hour12: true
    }).format(ahora);
    await prestamoService.sincronizarCuotasVencidas(hoyStr);
    const vencidas = await db.prepare(`
      SELECT count(*) as count,
             COALESCE(SUM(
               MAX(0, pc.capital - pc.capital_pagado) +
               MAX(0, pc.interes - pc.interes_pagado) +
               MAX(0, pc.seguro - pc.seguro_pagado) +
               MAX(0, pc.gasto_cierre - pc.gasto_cierre_pagado) +
               MAX(0, pc.mora_acumulada - pc.mora_pagada)
             ), 0) as monto
      FROM prestamos_cuotas pc
      JOIN prestamos p ON p.id = pc.prestamo_id
      WHERE pc.estado != 'Pagada' AND pc.fecha_pago < ? AND p.estado = 'Activo'
    `).get(hoyStr);

    const distribucionCapital = await db.prepare(`
      WITH cartera_clasificada AS (
        SELECT p.id,
               MAX(0, p.capital_pendiente) AS capital_pendiente,
               CASE
                 WHEN EXISTS (
                   SELECT 1 FROM prestamos_cuotas pc
                   WHERE pc.prestamo_id = p.id
                     AND pc.estado != 'Pagada'
                     AND pc.fecha_pago < ?
                 ) THEN 'Vencido'
                 WHEN EXISTS (
                   SELECT 1 FROM prestamos_cuotas pc
                   WHERE pc.prestamo_id = p.id
                     AND pc.estado != 'Pagada'
                     AND pc.fecha_pago <= date(?, '+14 days')
                 ) THEN 'Por Vencer'
                 ELSE 'Al Día'
               END AS clasificacion
        FROM prestamos p
        WHERE p.estado = 'Activo' AND p.capital_pendiente > 0
      )
      SELECT COALESCE(SUM(capital_pendiente), 0) AS total,
             COALESCE(SUM(CASE WHEN clasificacion = 'Al Día' THEN capital_pendiente ELSE 0 END), 0) AS al_dia,
             COALESCE(SUM(CASE WHEN clasificacion = 'Por Vencer' THEN capital_pendiente ELSE 0 END), 0) AS por_vencer,
             COALESCE(SUM(CASE WHEN clasificacion = 'Vencido' THEN capital_pendiente ELSE 0 END), 0) AS vencido
      FROM cartera_clasificada
    `).get(hoyStr, hoyStr);

    const capitalClasificado = Number(distribucionCapital.total || 0);
    const porcentajePorVencer = capitalClasificado > 0
      ? Number(((Number(distribucionCapital.por_vencer) / capitalClasificado) * 100).toFixed(1))
      : 0;
    const porcentajeVencido = capitalClasificado > 0
      ? Number(((Number(distribucionCapital.vencido) / capitalClasificado) * 100).toFixed(1))
      : 0;
    const porcentajeAlDia = capitalClasificado > 0
      ? Number(Math.max(0, 100 - porcentajePorVencer - porcentajeVencido).toFixed(1))
      : 0;

    const cobradoHoy = (await db.prepare(`
      SELECT COALESCE(SUM(monto_recibido), 0) as total
      FROM recibos_ingreso
      WHERE estado = 'Activo' AND fecha = ?
    `).get(hoyStr)).total;

    const cobrosAgrupados = await db.prepare(`
      SELECT fecha, ROUND(SUM(monto_recibido), 2) as total
      FROM recibos_ingreso
      WHERE estado = 'Activo' AND fecha BETWEEN date(?, '-11 days') AND ?
      GROUP BY fecha
      ORDER BY fecha ASC
    `).all(hoyStr, hoyStr);
    const cobrosPorFecha = new Map(cobrosAgrupados.map((item) => [item.fecha, Number(item.total)]));
    const fechaCorte = new Date(`${hoyStr}T00:00:00Z`);
    const flujoCobros = Array.from({ length: 12 }, (_, index) => {
      const fecha = new Date(fechaCorte);
      fecha.setUTCDate(fecha.getUTCDate() - (11 - index));
      const fechaStr = fecha.toISOString().split('T')[0];
      return { fecha: fechaStr, total: cobrosPorFecha.get(fechaStr) || 0 };
    });

    const vencidasRecientes = await db.prepare(`
      SELECT MIN(pc.id) as id,
             MIN(pc.fecha_pago) as fecha_pago,
             ROUND(SUM(
               MAX(0, pc.capital - pc.capital_pagado) +
               MAX(0, pc.interes - pc.interes_pagado) +
               MAX(0, pc.seguro - pc.seguro_pagado) +
               MAX(0, pc.gasto_cierre - pc.gasto_cierre_pagado) +
               MAX(0, pc.mora_acumulada - pc.mora_pagada)
             ), 2) as monto_pendiente,
             p.id as prestamo_id, p.numero,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo
      FROM prestamos_cuotas pc
      JOIN prestamos p ON p.id = pc.prestamo_id
      JOIN clientes c ON c.id = p.cliente_id
      WHERE pc.estado != 'Pagada' AND pc.fecha_pago < ? AND p.estado = 'Activo'
      GROUP BY p.id, p.numero, c.id, c.nombres, c.apellidos
      ORDER BY MIN(pc.fecha_pago) ASC, MIN(pc.id) ASC
      LIMIT 3
    `).all(hoyStr);

    const agendaCobros = await db.prepare(`
      SELECT pc.id, pc.numero_cuota, pc.fecha_pago,
             ROUND(
               MAX(0, pc.capital - pc.capital_pagado) +
               MAX(0, pc.interes - pc.interes_pagado) +
               MAX(0, pc.seguro - pc.seguro_pagado) +
               MAX(0, pc.gasto_cierre - pc.gasto_cierre_pagado) +
               MAX(0, pc.mora_acumulada - pc.mora_pagada),
             2) as monto_pendiente,
             p.id as prestamo_id, p.numero as prestamo_numero,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento,
             CASE 
               WHEN pc.fecha_pago < ? THEN 'Vencida'
               WHEN pc.fecha_pago <= date(?, '+14 days') THEN 'Por Vencer'
               ELSE 'Al Día'
             END as estado_vencimiento
      FROM prestamos_cuotas pc
      JOIN prestamos p ON p.id = pc.prestamo_id
      JOIN clientes c ON c.id = p.cliente_id
      WHERE pc.estado != 'Pagada' AND p.estado = 'Activo'
      ORDER BY pc.fecha_pago ASC, pc.id ASC
      LIMIT 8
    `).all(hoyStr, hoyStr);

    // Préstamos recientes
    const recientes = await prestamoService.getAll({ limit: 10 });

    // Recibos recientes
    const recibosRecientes = await reciboService.getAll({ limit: 5 });

    res.json({
      success: true,
      data: {
        totalClientes,
        prestamosActivosCount: prestamosActivos.count,
        carteraActiva: prestamosActivos.cartera,
        totalPrestado,
        totalCobrado,
        totalCobradoHoy: cobradoHoy,
        capitalColocado: totalPrestado,
        recaudacionTotal: totalCobrado,
        cuotasVencidasCount: vencidas.count,
        montoVencido: vencidas.monto,
        enfoqueHoy: {
          cuotasSeguimiento: vencidas.count,
          montoExigible: vencidas.monto
        },
        distribucionCartera: {
          porcentajeAlDia,
          porcentajePorVencer,
          porcentajeVencido,
          base: 'capital_pendiente'
        },
        fechaCorte: hoyStr,
        horaCorte,
        agendaCobros,
        cuotasVencidasRecientes: vencidasRecientes,
        prestamosRecientes: recientes,
        flujoCobros,
        recibosRecientes
      }
    });
  } catch (error) {
    return internalError(res, error);
  }
});

// -------------------------------------------------------------
// CATÁLOGOS BASE
// -------------------------------------------------------------
router.get('/catalogos', requireAuth, async (req, res) => {
  try {
    const data = await prestamoService.getCatalogos();
    res.json({ success: true, data });
  } catch (error) {
    return internalError(res, error);
  }
});

// -------------------------------------------------------------
// MÓDULO 1: CLIENTES Y GARANTES
// -------------------------------------------------------------
router.get('/geocodificacion', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const ubicacion = await geocodificacionService.buscar(req.query.direccion || '');
    if (!ubicacion) {
      return res.status(404).json({ success: false, error: 'No se encontró esa dirección en el mapa.' });
    }
    res.json({ success: true, data: ubicacion });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/geocodificacion/inversa', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const ubicacion = await geocodificacionService.buscarDireccionPorCoordenadas(
      req.query.latitud,
      req.query.longitud
    );
    if (!ubicacion) {
      return res.status(404).json({
        success: false,
        error: 'El punto quedó marcado, pero no se encontró una dirección para esas coordenadas.'
      });
    }
    res.json({ success: true, data: ubicacion });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/clientes', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const { search, estado, limit } = req.query;
    const list = await clienteService.getAll({ search, estado, limit: limit ? Number(limit) : 100 });
    res.json({ success: true, data: list });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/clientes/by-doc/:documento', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const cliente = await clienteService.findByDocumento(req.params.documento);
    res.json({ success: true, data: cliente });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/clientes/:id', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const cliente = await clienteService.getById(req.params.id);
    if (!cliente) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado.' });
    }
    res.json({ success: true, data: cliente });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/clientes', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const cliente = await clienteService.save(req.body, getUsuarioActivo(req));
    res.json({ success: true, data: cliente, message: 'Cliente guardado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.patch('/clientes/:id/estado', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const result = await clienteService.setEstado(req.params.id, req.body.estado);
    res.json({ success: true, data: result, message: `Estado actualizado a ${req.body.estado}.` });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO AUXILIAR: TIPOS DE PRÉSTAMO
// -------------------------------------------------------------
router.get('/tipos-prestamo', requireAuth, async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const list = await tipoPrestamoService.getAll({ includeInactive });
    res.json({ success: true, data: list });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/tipos-prestamo', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const nuevo = await tipoPrestamoService.create(req.body);
    res.json({ success: true, data: nuevo, message: 'Tipo de préstamo creado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/tipos-prestamo/:id', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const actualizado = await tipoPrestamoService.update(req.params.id, req.body);
    res.json({ success: true, data: actualizado, message: 'Tipo de préstamo actualizado.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.patch('/tipos-prestamo/:id/estado', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const result = await tipoPrestamoService.setEstado(req.params.id, req.body.estado);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 2: APERTURA DE PRÉSTAMOS
// -------------------------------------------------------------
router.get('/prestamos', requireAuth, async (req, res) => {
  try {
    const { search, estado, cliente_id, tipo_prestamo_id, fecha_desde, fecha_hasta, limit } = req.query;
    for (const [label, date] of [['fecha_desde', fecha_desde], ['fecha_hasta', fecha_hasta]]) {
      if (date && fieldError(date, 'date')) return res.status(400).json({ success: false, error: `${label} no es válida.` });
    }
    if (fecha_desde && fecha_hasta && fecha_desde > fecha_hasta) {
      return res.status(400).json({ success: false, error: 'La fecha inicial no puede ser posterior a la fecha final.' });
    }
    if (tipo_prestamo_id && (!/^\d+$/.test(tipo_prestamo_id) || Number(tipo_prestamo_id) < 1)) {
      return res.status(400).json({ success: false, error: 'El tipo de préstamo no es válido.' });
    }
    const estadoVisible = req.user.rol === 'Cajero' ? 'Activo' : estado;
    const list = await prestamoService.getAll({ search, estado: estadoVisible, cliente_id, tipo_prestamo_id, fecha_desde, fecha_hasta, limit: limit ? Number(limit) : 100 });
    res.json({ success: true, data: list });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/prestamos/:id', requireAuth, async (req, res) => {
  try {
    const prestamo = await prestamoService.getById(req.params.id);
    if (!prestamo || (req.user.rol === 'Cajero' && prestamo.estado !== 'Activo')) {
      return res.status(404).json({ success: false, error: 'Préstamo no encontrado.' });
    }
    res.json({ success: true, data: prestamo });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/prestamos/calcular', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const proyeccion = await prestamoService.calcularSimulacion(req.body);
    res.json({ success: true, data: proyeccion });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/prestamos', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const nuevo = await prestamoService.crearPrestamo(req.body, getUsuarioActivo(req));
    res.json({ success: true, data: nuevo, message: 'Préstamo aperturado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 3: RECIBO DE INGRESOS
// -------------------------------------------------------------
router.get('/recibos', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const { search, prestamo_id, limit } = req.query;
    const list = await reciboService.getAll({ search, prestamo_id, limit: limit ? Number(limit) : 100 });
    res.json({ success: true, data: list });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/recibos/:id', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const recibo = await reciboService.getReciboById(req.params.id);
    if (!recibo) {
      return res.status(404).json({ success: false, error: 'Recibo no encontrado.' });
    }
    res.json({ success: true, data: recibo });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/recibos', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const idempotencyKey = req.get('Idempotency-Key') || req.body?.idempotency_key || null;
    const datosPago = { ...(req.body || {}) };
    delete datosPago.fecha;
    const recibo = await reciboService.aplicarPago(
      { ...datosPago, idempotency_key: idempotencyKey },
      getUsuarioActivo(req)
    );
    res.json({ success: true, data: recibo, message: 'Pago aplicado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/recibos/:id/email', requireRole('Administrador', 'Cajero'), async (req, res) => {
  try {
    const { correo_destino, formato, pdf_nombre, pdf_base64 } = req.body;
    const recibo = await reciboService.getReciboById(req.params.id);
    if (!recibo) {
      return res.status(404).json({ success: false, error: 'Recibo no encontrado.' });
    }

    const destino = correo_destino || recibo.cliente_correo;
    if (!destino) {
      return res.status(400).json({ success: false, error: 'No se especificó un correo electrónico de destino.' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(destino).trim())) {
      return res.status(400).json({ success: false, error: 'El correo electrónico de destino no es válido.' });
    }

    if (typeof pdf_base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(pdf_base64) || typeof pdf_nombre !== 'string' || !pdf_nombre || !['A4', 'POS80'].includes(formato)) {
      return res.status(400).json({ success: false, error: 'Debe adjuntar el comprobante PDF y especificar un formato válido.' });
    }

    const pdfBuffer = Buffer.from(pdf_base64, 'base64');
    if (pdfBuffer.length === 0 || pdfBuffer.length > 8 * 1024 * 1024 || pdfBuffer.subarray(0, 5).toString() !== '%PDF-') {
      return res.status(400).json({ success: false, error: 'El archivo PDF es inválido o supera el límite de 8 MB.' });
    }

    const resultado = await emailService.enviarRecibo({
      destino,
      recibo,
      pdfBuffer,
      pdfNombre: String(pdf_nombre).replace(/[^a-zA-Z0-9._-]/g, '_'),
      formato
    });

    res.json({
      success: true,
      message: `Recibo #${recibo.numero} enviado exitosamente a ${destino}.`,
      data: {
        recibo_numero: recibo.numero,
        destinatario: destino,
        formato,
        fecha_envio: new Date().toISOString(),
        message_id: resultado.messageId
      }
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 4: RENOVACIÓN DE PRÉSTAMOS
// -------------------------------------------------------------
router.get('/renovaciones', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const { search, limit } = req.query;
    const list = await renovacionService.getAll({ search, limit: limit ? Number(limit) : 50 });
    res.json({ success: true, data: list });
  } catch (error) {
    return internalError(res, error);
  }
});

router.get('/renovaciones/cliente/:clienteId/prestamos', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const list = await renovacionService.getPrestamosParaRenovar(req.params.clienteId);
    res.json({ success: true, data: list });
  } catch (error) {
    return internalError(res, error);
  }
});

router.post('/renovaciones', requireRole('Administrador', 'Oficial'), async (req, res) => {
  try {
    const resultado = await renovacionService.procesarRenovacion(req.body, getUsuarioActivo(req));
    res.json({
      success: true,
      data: resultado,
      message: 'Renovación de préstamo procesada exitosamente en una sola transacción.'
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// REINICIALIZAR / CARGAR SEMILLA
// -------------------------------------------------------------
router.post('/database/seed', requireRole('Administrador'), async (req, res) => {
  try {
    const resetEnabled = process.env.ALLOW_DATABASE_RESET === 'true' && !isProduction;
    if (!resetEnabled) {
      return res.status(404).json({ success: false, error: 'Operación no disponible.' });
    }
    if (req.body?.confirmacion !== 'REINICIAR BASE DE DATOS') {
      return res.status(400).json({
        success: false,
        error: 'Debe confirmar explícitamente el reinicio de la base de datos.'
      });
    }
    await initDatabase(true);
    res.json({ success: true, message: 'Base de datos reiniciada y poblada con datos semilla correctamente.' });
  } catch (error) {
    return internalError(res, error);
  }
});

// Evita exponer detalles internos de Express o PostgreSQL en producción.
router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  return internalError(res, error);
});

export default router;
