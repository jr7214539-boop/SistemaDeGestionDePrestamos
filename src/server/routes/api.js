import express from 'express';
import { db, initDatabase } from '../db/database.js';
import { clienteService } from '../services/clienteService.js';
import { tipoPrestamoService } from '../services/tipoPrestamoService.js';
import { prestamoService } from '../services/prestamoService.js';
import { reciboService } from '../services/reciboService.js';
import { renovacionService } from '../services/renovacionService.js';
import { authService } from '../services/authService.js';
import { cajaService } from '../services/cajaService.js';

const router = express.Router();

// Middleware de extracción de token Bearer
router.use((req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const user = authService.verifyToken(token);
    if (user) {
      req.user = user;
    }
  }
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
router.post('/auth/login', (req, res) => {
  try {
    const { usuario, password } = req.body;
    const result = authService.login(usuario, password);
    res.json({ success: true, data: result, message: `Bienvenido(a), ${result.user.nombre}.` });
  } catch (error) {
    res.status(401).json({ success: false, error: error.message });
  }
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});

// Cambiar contraseña del usuario activo
router.put('/auth/cambiar-password', requireAuth, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    authService.cambiarPassword(req.user.id, currentPassword, newPassword);
    res.json({ success: true, message: 'Contraseña actualizada exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Actualizar foto de perfil del usuario activo
router.put('/auth/foto', requireAuth, (req, res) => {
  try {
    const { foto } = req.body;
    const user = authService.actualizarFoto(req.user.id, foto);
    res.json({ success: true, data: user, message: 'Foto de perfil actualizada exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Actualizar datos personales de perfil
router.put('/auth/perfil', requireAuth, (req, res) => {
  try {
    const { nombre, correo } = req.body;
    const user = authService.actualizarPerfil(req.user.id, { nombre, correo });
    res.json({ success: true, data: user, message: 'Perfil actualizado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/auth/logout', requireAuth, (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    authService.logout(authHeader.substring(7));
  }
  res.json({ success: true, message: 'Sesión cerrada exitosamente.' });
});

router.get('/usuarios', requireRole('Administrador'), (req, res) => {
  try {
    const usuarios = authService.getAll();
    res.json({ success: true, data: usuarios });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/usuarios', requireRole('Administrador'), (req, res) => {
  try {
    const usuario = authService.create(req.body);
    res.status(201).json({ success: true, data: usuario, message: 'Usuario creado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/usuarios/:id', requireRole('Administrador'), (req, res) => {
  try {
    const usuario = authService.update(req.params.id, req.body);
    res.json({ success: true, data: usuario, message: 'Usuario actualizado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/usuarios/:id/estado', requireRole('Administrador'), (req, res) => {
  try {
    const usuario = authService.setEstado(req.params.id, req.body.estado);
    res.json({ success: true, data: usuario, message: 'Estado del usuario actualizado.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// ARQUEO Y CIERRE DE CAJA DIARIO
// -------------------------------------------------------------
router.get('/caja/arqueo', requireRole('Administrador', 'Cajero'), (req, res) => {
  try {
    const { fecha, usuario } = req.query;
    const data = cajaService.getArqueo({ fecha, usuario });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// DASHBOARD & RESUMEN
// -------------------------------------------------------------
router.get('/dashboard', requireAuth, (req, res) => {
  try {
    const totalClientes = db.prepare("SELECT count(*) as count FROM clientes WHERE estado = 'Activo'").get().count;
    const prestamosActivos = db.prepare("SELECT count(*) as count, COALESCE(SUM(capital_pendiente), 0) as cartera FROM prestamos WHERE estado = 'Activo'").get();
    const totalPrestado = db.prepare("SELECT COALESCE(SUM(monto), 0) as total FROM prestamos").get().total;
    const totalCobrado = db.prepare("SELECT COALESCE(SUM(monto_recibido), 0) as total FROM recibos_ingreso WHERE estado = 'Activo'").get().total;
    
    // Cuotas vencidas
    const hoyStr = new Date().toISOString().split('T')[0];
    const vencidas = db.prepare(`
      SELECT count(*) as count, COALESCE(SUM(valor_cuota - capital_pagado - interes_pagado), 0) as monto
      FROM prestamos_cuotas 
      WHERE estado != 'Pagada' AND fecha_pago < ?
    `).get(hoyStr);

    const cobradoHoy = db.prepare(`
      SELECT COALESCE(SUM(monto_recibido), 0) as total
      FROM recibos_ingreso
      WHERE estado = 'Activo' AND fecha = ?
    `).get(hoyStr).total;

    const cobrosAgrupados = db.prepare(`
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

    const vencidasRecientes = db.prepare(`
      SELECT MIN(pc.id) as id,
             MIN(pc.fecha_pago) as fecha_pago,
             ROUND(SUM(MAX(0, pc.valor_cuota - pc.capital_pagado - pc.interes_pagado)), 2) as monto_pendiente,
             p.id as prestamo_id, p.numero,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo
      FROM prestamos_cuotas pc
      JOIN prestamos p ON p.id = pc.prestamo_id
      JOIN clientes c ON c.id = p.cliente_id
      WHERE pc.estado != 'Pagada' AND pc.fecha_pago < ?
      GROUP BY p.id, p.numero, c.id, c.nombres, c.apellidos
      ORDER BY MIN(pc.fecha_pago) ASC, MIN(pc.id) ASC
      LIMIT 3
    `).all(hoyStr);

    const agendaCobros = db.prepare(`
      SELECT pc.id, pc.numero_cuota, pc.fecha_pago,
             ROUND(MAX(0, pc.valor_cuota - pc.capital_pagado - pc.interes_pagado), 2) as monto_pendiente,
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
    const recientes = prestamoService.getAll({ limit: 10 });

    // Recibos recientes
    const recibosRecientes = reciboService.getAll({ limit: 5 });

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
          porcentajeAlDia: 76,
          porcentajePorVencer: 15,
          porcentajeVencido: 9
        },
        agendaCobros,
        cuotasVencidasRecientes: vencidasRecientes,
        prestamosRecientes: recientes,
        flujoCobros,
        recibosRecientes
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// CATÁLOGOS BASE
// -------------------------------------------------------------
router.get('/catalogos', requireAuth, (req, res) => {
  try {
    const data = prestamoService.getCatalogos();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 1: CLIENTES Y GARANTES
// -------------------------------------------------------------
router.get('/clientes', requireAuth, (req, res) => {
  try {
    const { search, estado, limit } = req.query;
    const list = clienteService.getAll({ search, estado, limit: limit ? Number(limit) : 100 });
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/clientes/by-doc/:documento', requireAuth, (req, res) => {
  try {
    const cliente = clienteService.findByDocumento(req.params.documento);
    res.json({ success: true, data: cliente });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/clientes/:id', requireAuth, (req, res) => {
  try {
    const cliente = clienteService.getById(req.params.id);
    if (!cliente) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado.' });
    }
    res.json({ success: true, data: cliente });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/clientes', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const cliente = clienteService.save(req.body, getUsuarioActivo(req));
    res.json({ success: true, data: cliente, message: 'Cliente guardado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.patch('/clientes/:id/estado', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const result = clienteService.setEstado(req.params.id, req.body.estado);
    res.json({ success: true, data: result, message: `Estado actualizado a ${req.body.estado}.` });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO AUXILIAR: TIPOS DE PRÉSTAMO
// -------------------------------------------------------------
router.get('/tipos-prestamo', requireAuth, (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const list = tipoPrestamoService.getAll({ includeInactive });
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/tipos-prestamo', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const nuevo = tipoPrestamoService.create(req.body);
    res.json({ success: true, data: nuevo, message: 'Tipo de préstamo creado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/tipos-prestamo/:id', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const actualizado = tipoPrestamoService.update(req.params.id, req.body);
    res.json({ success: true, data: actualizado, message: 'Tipo de préstamo actualizado.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.patch('/tipos-prestamo/:id/estado', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const result = tipoPrestamoService.setEstado(req.params.id, req.body.estado);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 2: APERTURA DE PRÉSTAMOS
// -------------------------------------------------------------
router.get('/prestamos', requireAuth, (req, res) => {
  try {
    const { search, estado, cliente_id, limit } = req.query;
    const list = prestamoService.getAll({ search, estado, cliente_id, limit: limit ? Number(limit) : 100 });
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/prestamos/:id', requireAuth, (req, res) => {
  try {
    const prestamo = prestamoService.getById(req.params.id);
    if (!prestamo) {
      return res.status(404).json({ success: false, error: 'Préstamo no encontrado.' });
    }
    res.json({ success: true, data: prestamo });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/prestamos/calcular', requireAuth, (req, res) => {
  try {
    const proyeccion = prestamoService.calcularSimulacion(req.body);
    res.json({ success: true, data: proyeccion });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/prestamos', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const nuevo = prestamoService.crearPrestamo(req.body, getUsuarioActivo(req));
    res.json({ success: true, data: nuevo, message: 'Préstamo aperturado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 3: RECIBO DE INGRESOS
// -------------------------------------------------------------
router.get('/recibos', requireAuth, (req, res) => {
  try {
    const { search, prestamo_id, limit } = req.query;
    const list = reciboService.getAll({ search, prestamo_id, limit: limit ? Number(limit) : 100 });
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/recibos/:id', requireAuth, (req, res) => {
  try {
    const recibo = reciboService.getReciboById(req.params.id);
    if (!recibo) {
      return res.status(404).json({ success: false, error: 'Recibo no encontrado.' });
    }
    res.json({ success: true, data: recibo });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/recibos', requireRole('Administrador', 'Cajero'), (req, res) => {
  try {
    const recibo = reciboService.aplicarPago(req.body, getUsuarioActivo(req));
    res.json({ success: true, data: recibo, message: 'Pago aplicado exitosamente.' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/recibos/:id/email', requireRole('Administrador', 'Cajero'), (req, res) => {
  try {
    const { correo_destino } = req.body;
    const recibo = reciboService.getReciboById(req.params.id);
    if (!recibo) {
      return res.status(404).json({ success: false, error: 'Recibo no encontrado.' });
    }

    const destino = correo_destino || recibo.cliente_correo;
    if (!destino) {
      return res.status(400).json({ success: false, error: 'No se especificó un correo electrónico de destino.' });
    }

    // Simulación de envío de correo exitoso
    res.json({ 
      success: true, 
      message: `Recibo #${recibo.numero} enviado exitosamente a ${destino}.`,
      data: {
        recibo_numero: recibo.numero,
        destinatario: destino,
        fecha_envio: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// MÓDULO 4: RENOVACIÓN DE PRÉSTAMOS
// -------------------------------------------------------------
router.get('/renovaciones', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const { search, limit } = req.query;
    const list = renovacionService.getAll({ search, limit: limit ? Number(limit) : 50 });
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/renovaciones/cliente/:clienteId/prestamos', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const list = renovacionService.getPrestamosParaRenovar(req.params.clienteId);
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/renovaciones', requireRole('Administrador', 'Oficial'), (req, res) => {
  try {
    const resultado = renovacionService.procesarRenovacion(req.body, getUsuarioActivo(req));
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
router.post('/database/seed', requireRole('Administrador'), (req, res) => {
  try {
    initDatabase(true);
    res.json({ success: true, message: 'Base de datos reiniciada y poblada con datos semilla correctamente.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
