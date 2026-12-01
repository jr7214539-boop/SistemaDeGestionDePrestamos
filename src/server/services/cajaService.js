import { db } from '../db/database.js';
import { todayISO } from '../../shared/fieldValidation.js';

export const cajaService = {
  /**
   * Obtiene el arqueo de caja para una fecha dada (por defecto hoy) y opcionalmente un usuario
   */
  async getArqueo({ fecha = todayISO(), usuario = '' } = {}) {
    let queryRecibos = `
      SELECT r.*,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento,
             p.numero as prestamo_numero
      FROM recibos_ingreso r
      JOIN prestamos p ON r.prestamo_id = p.id
      JOIN clientes c ON p.cliente_id = c.id
      WHERE DATE(r.fecha) = DATE(?) AND r.estado = 'Activo'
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
      recibos
    };
  }
};
