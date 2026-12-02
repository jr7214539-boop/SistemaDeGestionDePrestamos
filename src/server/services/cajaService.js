import { db, runInTransaction } from '../db/database.js';
import { obtenerFechaSantoDomingo } from '../../shared/fechas.js';

const DENOMINACIONES = [2000, 1000, 500, 200, 100, 50, 25, 10, 5, 1];
const validarFechaCaja = (fecha) => {
  const parsedDate = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ? new Date(`${fecha}T00:00:00Z`)
    : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== fecha) {
    throw new Error('La fecha del cierre no es válida.');
  }
  if (fecha > obtenerFechaSantoDomingo()) {
    throw new Error('No se puede cerrar una fecha futura.');
  }
  return fecha;
};
const bloquearCaja = async (fecha, usuario) => {
  await db.prepare('SELECT pg_advisory_xact_lock(hashtext(?))').get(`caja:${fecha}:${usuario}`);
};

export const cajaService = {
  /**
   * Obtiene el arqueo de caja para una fecha dada (por defecto hoy) y opcionalmente un usuario
   */
  async getArqueo({ fecha = obtenerFechaSantoDomingo(), usuario = '', usuarioActivo = '' } = {}) {
    validarFechaCaja(fecha);
    let queryRecibos = `
      SELECT r.*,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento,
             p.numero as prestamo_numero
      FROM recibos_ingreso r
      JOIN prestamos p ON r.prestamo_id = p.id
      JOIN clientes c ON p.cliente_id = c.id
      WHERE (r.fecha::date) = ?::date
        AND r.estado = 'Activo'
    `;
    const params = [fecha];

    if (usuario) {
      queryRecibos += ' AND r.usuario_creacion = ?';
      params.push(usuario);
    }

    queryRecibos += ' ORDER BY r.id DESC';
    const recibos = await db.prepare(queryRecibos).all(...params);

    // Totales Generales
    let totalRecaudado = 0;
    let totalCapital = 0;
    let totalInteres = 0;
    let totalSeguro = 0;
    let totalMora = 0;
    let totalGastoCierre = 0;

    // Totales por Método de Pago
    const porMetodo = {
      Efectivo: 0,
      Transferencia: 0,
      Cheque: 0,
      Tarjeta: 0,
      Otro: 0
    };

    // Totales por Usuario Cobrador
    const porUsuario = {};

    for (const r of recibos) {
      totalRecaudado += r.monto_recibido;
      totalCapital += r.total_capital || 0;
      totalInteres += r.total_interes || 0;
      totalSeguro += r.total_seguro || 0;
      totalMora += r.total_mora || 0;
      totalGastoCierre += r.total_gasto_cierre || 0;

      const aliases = { 'Transferencia Bancaria': 'Transferencia', 'Tarjeta de Débito / Crédito': 'Tarjeta' };
      const metodoNormalizado = aliases[r.metodo_pago] || r.metodo_pago;
      const metodo = porMetodo[metodoNormalizado] !== undefined ? metodoNormalizado : 'Otro';
      porMetodo[metodo] += r.monto_recibido;

      const user = r.usuario_creacion || 'admin';
      if (!porUsuario[user]) {
        porUsuario[user] = { cantidad: 0, total: 0 };
      }
      porUsuario[user].cantidad++;
      porUsuario[user].total += r.monto_recibido;
    }

    const cierreUsuario = usuarioActivo
      ? await this.getCierre({ fecha, usuario: usuarioActivo })
      : null;

    return {
      fecha,
      usuarioFiltro: usuario || 'Todos',
      cantidadRecibos: recibos.length,
      totalRecaudado: Number(totalRecaudado.toFixed(2)),
      desgloseContable: {
        totalCapital: Number(totalCapital.toFixed(2)),
        totalInteres: Number(totalInteres.toFixed(2)),
        totalSeguro: Number(totalSeguro.toFixed(2)),
        totalMora: Number(totalMora.toFixed(2)),
        totalGastoCierre: Number(totalGastoCierre.toFixed(2))
      },
      porMetodoPago: {
        Efectivo: Number(porMetodo.Efectivo.toFixed(2)),
        Transferencia: Number(porMetodo.Transferencia.toFixed(2)),
        Cheque: Number(porMetodo.Cheque.toFixed(2)),
        Tarjeta: Number(porMetodo.Tarjeta.toFixed(2)),
        Otro: Number(porMetodo.Otro.toFixed(2))
      },
      porUsuario,
      cierreUsuario,
      recibos
    };
  },

  async getCierre({ fecha = obtenerFechaSantoDomingo(), usuario } = {}) {
    validarFechaCaja(fecha);
    if (!usuario) return null;
    const cierre = await db.prepare(`
      SELECT * FROM cierres_caja WHERE fecha_caja = ?::date AND usuario_cajero = ?
    `).get(fecha, usuario);
    if (!cierre) return null;
    cierre.denominaciones = await db.prepare(`
      SELECT denominacion, cantidad, subtotal
      FROM cierres_caja_denominaciones WHERE cierre_id = ? ORDER BY denominacion DESC
    `).all(cierre.id);
    return cierre;
  },

  async asegurarCajaAbierta(fecha, usuario) {
    const fechaValidada = validarFechaCaja(fecha);
    await bloquearCaja(fechaValidada, usuario);
    const cierre = await db.prepare(`
      SELECT id FROM cierres_caja WHERE fecha_caja = ?::date AND usuario_cajero = ?
    `).get(fechaValidada, usuario);
    if (cierre) {
      throw new Error(`La caja de ${usuario} ya fue cerrada para el ${fechaValidada}; no se permiten nuevos recibos.`);
    }
  },

  async cerrarCaja({ fecha = obtenerFechaSantoDomingo(), denominaciones = {}, observaciones = '' } = {}, usuario) {
    return runInTransaction(async () => {
      const fechaValidada = validarFechaCaja(fecha);
      if (fechaValidada !== obtenerFechaSantoDomingo()) {
        throw new Error('El cierre formal solo se puede registrar para la fecha de hoy.');
      }
      if (!usuario || typeof usuario !== 'string') throw new Error('No fue posible identificar al cajero.');
      if (!denominaciones || typeof denominaciones !== 'object' || Array.isArray(denominaciones)) {
        throw new Error('El conteo de efectivo no tiene un formato válido.');
      }
      const claves = Object.keys(denominaciones);
      if (claves.some((key) => !DENOMINACIONES.includes(Number(key)))) {
        throw new Error('El conteo incluye una denominación no permitida.');
      }
      const conteo = DENOMINACIONES.map((denominacion) => {
        const raw = denominaciones[denominacion] ?? 0;
        const cantidad = Number(raw);
        if (!Number.isSafeInteger(cantidad) || cantidad < 0) {
          throw new Error(`La cantidad de billetes o monedas de RD$${denominacion} no es válida.`);
        }
        return { denominacion, cantidad, subtotal: Number((denominacion * cantidad).toFixed(2)) };
      });
      const efectivoContado = Number(conteo.reduce((total, item) => total + item.subtotal, 0).toFixed(2));
      const nota = typeof observaciones === 'string' ? observaciones.trim() : '';
      if (nota.length > 500) throw new Error('Las observaciones no pueden superar 500 caracteres.');

      await bloquearCaja(fechaValidada, usuario);
      if (await this.getCierre({ fecha: fechaValidada, usuario })) {
        throw new Error(`La caja de ${usuario} ya fue cerrada para el ${fechaValidada}.`);
      }

      const arqueo = await this.getArqueo({ fecha: fechaValidada, usuario });
      const efectivoEsperado = Number(arqueo.porMetodoPago.Efectivo.toFixed(2));
      const diferenciaEfectivo = Number((efectivoContado - efectivoEsperado).toFixed(2));
      if (Math.abs(diferenciaEfectivo) >= 0.01 && !nota) {
        throw new Error('Explique la diferencia de efectivo antes de cerrar la caja.');
      }
      const porMetodo = arqueo.porMetodoPago;
      const desglose = arqueo.desgloseContable;
      const result = await db.prepare(`
        INSERT INTO cierres_caja (
          fecha_caja, usuario_cajero, estado, cantidad_recibos, total_recaudado,
          total_capital, total_interes, total_seguro, total_mora, total_gasto_cierre,
          efectivo_esperado, transferencia_esperada, cheque_esperado, tarjeta_esperada,
          otro_esperado, efectivo_contado, diferencia_efectivo, observaciones, cerrado_por
        ) VALUES (
          ?::date, ?, 'Cerrado', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `).run(
        fechaValidada, usuario, arqueo.cantidadRecibos, arqueo.totalRecaudado,
        desglose.totalCapital, desglose.totalInteres, desglose.totalSeguro,
        desglose.totalMora, desglose.totalGastoCierre, efectivoEsperado,
        porMetodo.Transferencia, porMetodo.Cheque, porMetodo.Tarjeta, porMetodo.Otro,
        efectivoContado, diferenciaEfectivo, nota || null, usuario
      );
      const cierreId = Number(result.lastInsertRowid);
      for (const item of conteo) {
        if (item.cantidad > 0) {
          await db.prepare(`
            INSERT INTO cierres_caja_denominaciones (cierre_id, denominacion, cantidad, subtotal)
            VALUES (?, ?, ?, ?)
          `).run(cierreId, item.denominacion, item.cantidad, item.subtotal);
        }
      }
      return this.getCierre({ fecha: fechaValidada, usuario });
    });
  }
};
