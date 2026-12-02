import { db, runInTransaction } from '../db/database.js';
import { prestamoService } from './prestamoService.js';
import { reciboService } from './reciboService.js';
import { calcularMoraCuota } from '../utils/calculations.js';
import { obtenerFechaSantoDomingo } from '../../shared/fechas.js';

export const renovacionService = {
  /**
   * Consulta los préstamos activos del cliente con sus 3 bases de saldo calculadas
   */
  async getPrestamosParaRenovar(clienteId) {
    const prestamos = await db.prepare(`
      SELECT p.*,
             c.nombres as cliente_nombres,
             c.apellidos as cliente_apellidos,
             c.numero_documento as cliente_documento,
             tp.nombre as tipo_prestamo_nombre,
             ta.nombre as tipo_amortizacion_nombre,
             tpl.nombre as tipo_plazo_nombre
      FROM prestamos p
      JOIN clientes c ON p.cliente_id = c.id
      JOIN tipos_prestamo tp ON p.tipo_prestamo_id = tp.id
      JOIN tipos_amortizacion ta ON p.tipo_amortizacion_id = ta.id
      JOIN tipos_plazo tpl ON p.tipo_plazo_id = tpl.id
      WHERE p.cliente_id = ? AND p.estado = 'Activo'
      ORDER BY p.id ASC
    `).all(clienteId);

    const hoyStr = obtenerFechaSantoDomingo();

    const prestamosCalculados = [];
    for (const p of prestamos) {
      const cuotas = await db.prepare(`
        SELECT * FROM prestamos_cuotas WHERE prestamo_id = ? ORDER BY numero_cuota ASC
      `).all(p.id);

      // 1. Base 1: Solo capital pendiente
      const capitalPendiente = Number(p.capital_pendiente.toFixed(2));

      // 2. Base 2: Balance a la fecha (exigible hasta hoy: cuotas vencidas o con vencimiento <= hoy + capital futuro)
      let balanceALaFecha = 0;
      let interesFuturo = 0;
      let totalPendienteGeneral = 0;

      cuotas.forEach(c => {
        if (c.estado !== 'Pagada') {
          const capPend = Math.max(0, c.capital - (c.capital_pagado || 0));
          const intPend = Math.max(0, c.interes - (c.interes_pagado || 0));
          const segPend = Math.max(0, c.seguro - (c.seguro_pagado || 0));
          const gasPend = Math.max(0, c.gasto_cierre - (c.gasto_cierre_pagado || 0));
          const moraActual = c.estado !== 'Pagada' && c.fecha_pago < hoyStr
            ? calcularMoraCuota(c, p.tipo_mora, p.valor_mora, hoyStr)
            : c.mora_acumulada;
          const morPend = Math.max(0, moraActual - (c.mora_pagada || 0));

          const cuotaPend = capPend + intPend + segPend + gasPend + morPend;
          totalPendienteGeneral += cuotaPend;

          if (c.fecha_pago <= hoyStr) {
            balanceALaFecha += cuotaPend;
          } else {
            balanceALaFecha += capPend;
            interesFuturo += intPend;
          }
        }
      });

      // 3. Base 3: Balance general (todo lo pendiente)
      const balanceGeneral = Number(totalPendienteGeneral.toFixed(2));
      balanceALaFecha = Number(Math.min(balanceGeneral, balanceALaFecha).toFixed(2));

      prestamosCalculados.push({
        ...p,
        bases_saldo: {
          capital_pendiente: capitalPendiente,
          balance_fecha: balanceALaFecha,
          balance_general: balanceGeneral,
          interes_futuro_condonable: Number(interesFuturo.toFixed(2))
        }
      });
    }
    return prestamosCalculados;
  },

  /**
   * Procesa la renovación de forma completamente atómica en una única transacción
   */
  async procesarRenovacion(params, usuario = 'admin') {
    return runInTransaction(async () => {
      const {
        cliente_id,
        prestamos_a_renovar, // Array de { prestamo_id, base_saldo } (Máximo 3)
        nuevo_prestamo_params
      } = params;

      if (!Array.isArray(prestamos_a_renovar) || prestamos_a_renovar.length === 0) {
        throw new Error('Debe seleccionar al menos un préstamo para renovar.');
      }
      if (prestamos_a_renovar.length > 3) {
        throw new Error('Solo se pueden renovar hasta un máximo de tres (3) préstamos a la vez.');
      }

      const prestamoIds = prestamos_a_renovar.map((item) => Number(item.prestamo_id));
      if (prestamoIds.some((id) => !Number.isInteger(id) || id <= 0)) {
        throw new Error('La selección contiene un préstamo inválido.');
      }
      if (new Set(prestamoIds).size !== prestamoIds.length) {
        throw new Error('No puede seleccionar el mismo préstamo más de una vez.');
      }

      // Bloqueo determinista: impide renovar o cobrar los mismos préstamos en paralelo.
      await db.prepare('SELECT pg_advisory_xact_lock(?, ?)').get(91827, Number(cliente_id));
      await db.prepare(`
        SELECT id FROM prestamos
        WHERE id IN (${prestamoIds.map(() => '?').join(',')})
        ORDER BY id
        FOR UPDATE
      `).all(...prestamoIds);
      await db.prepare(`
        SELECT id FROM prestamos_cuotas
        WHERE prestamo_id IN (${prestamoIds.map(() => '?').join(',')})
        ORDER BY prestamo_id, id
        FOR UPDATE
      `).all(...prestamoIds);

      // Validar montos de cancelación
      let totalSaldoCancelado = 0;
      const detallesProcesamiento = [];
      const basesDisponibles = await this.getPrestamosParaRenovar(cliente_id);

      for (const item of prestamos_a_renovar) {
        const p = await prestamoService.getById(item.prestamo_id);
        if (!p || p.estado !== 'Activo') {
          throw new Error(`El préstamo ${item.prestamo_id} no está activo.`);
        }
        if (p.cliente_id !== Number(cliente_id)) {
          throw new Error(`El préstamo ${p.numero} no pertenece al cliente seleccionado.`);
        }

        const infoBases = basesDisponibles.find((x) => x.id === p.id);
        if (!infoBases) {
          throw new Error(`No fue posible calcular las bases de saldo del préstamo ${p.numero}.`);
        }
        const montosPorBase = {
          capital_pendiente: infoBases.bases_saldo.capital_pendiente,
          balance_fecha: infoBases.bases_saldo.balance_fecha,
          balance_general: infoBases.bases_saldo.balance_general
        };
        if (!(item.base_saldo in montosPorBase)) {
          throw new Error(`Base de saldo no válida: ${item.base_saldo}`);
        }

        const montoACancelar = Number(Number(montosPorBase[item.base_saldo]).toFixed(2));
        const descuento = Number(Math.max(
          0,
          infoBases.bases_saldo.balance_general - montoACancelar
        ).toFixed(2));
        totalSaldoCancelado += montoACancelar;

        detallesProcesamiento.push({
          prestamo: p,
          base_saldo: item.base_saldo,
          monto_cancelado: montoACancelar,
          descuento
        });
      }

      totalSaldoCancelado = Number(totalSaldoCancelado.toFixed(2));

      // Validación del Documento: "El monto del nuevo préstamo no puede ser menor a la suma de los saldos seleccionados."
      const nuevoMonto = Number(nuevo_prestamo_params.monto);
      if (nuevoMonto < totalSaldoCancelado) {
        throw new Error(`El monto del nuevo préstamo ($${nuevoMonto.toLocaleString()}) no puede ser menor a la suma de los saldos a cancelar ($${totalSaldoCancelado.toLocaleString()}).`);
      }

      // 1. Aperturar el nuevo préstamo
      const prestamoNuevo = await prestamoService.crearPrestamo({
        ...nuevo_prestamo_params,
        cliente_id
      }, usuario);

      // Desembolso final neto
      const desembolsoFinal = Number((prestamoNuevo.desembolso - totalSaldoCancelado).toFixed(2));

      // 2. Insertar cabecera de renovación
      const insertRenovacion = await db.prepare(`
        INSERT INTO renovaciones (
          cliente_id, prestamo_nuevo_id, fecha, total_saldo_cancelado, desembolso_final, usuario_creacion
        ) VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?, ?)
      `);
      const resRen = await insertRenovacion.run(
        cliente_id,
        prestamoNuevo.id,
        totalSaldoCancelado,
        desembolsoFinal,
        usuario
      );
      const renovacionId = Number(resRen.lastInsertRowid);

      // 3. Procesar contablemente la cancelación de cada préstamo anterior
      const insertRenovacionDetalle = db.prepare(`
        INSERT INTO renovaciones_detalle (
          renovacion_id, prestamo_anterior_id, base_saldo, monto_cancelado, descuento, recibo_id,
          usuario_creacion
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const hoyStr = obtenerFechaSantoDomingo();

      for (const item of detallesProcesamiento) {
        const pAnt = item.prestamo;
        const cuotasAnt = await db.prepare('SELECT * FROM prestamos_cuotas WHERE prestamo_id = ? ORDER BY numero_cuota ASC').all(pAnt.id);

        let recCap = 0;
        let recInt = 0;
        let recSeg = 0;
        let recGas = 0;
        let recMor = 0;
        const detallesRecibo = [];

        for (const c of cuotasAnt) {
          if (c.estado === 'Pagada') continue;

          const capPend = Math.max(0, c.capital - (c.capital_pagado || 0));
          const intPend = Math.max(0, c.interes - (c.interes_pagado || 0));
          const segPend = Math.max(0, c.seguro - (c.seguro_pagado || 0));
          const gasPend = Math.max(0, c.gasto_cierre - (c.gasto_cierre_pagado || 0));
          const morPend = Math.max(0, c.mora_acumulada - (c.mora_pagada || 0));

          const capCobrado = capPend;
          let intCobrado = 0;
          let segCobrado = 0;
          let gasCobrado = 0;
          let morCobrado = 0;

          if (item.base_saldo === 'capital_pendiente') {
            // Solo paga capital. Intereses y seguros futuros son condonados.
          } else if (item.base_saldo === 'balance_fecha') {
            // A la fecha: cuotas <= hoy pagan todo; cuotas futuras pagan solo capital (interés condonado)
            if (c.fecha_pago <= hoyStr) {
              intCobrado = intPend;
              segCobrado = segPend;
              gasCobrado = gasPend;
              morCobrado = morPend;
            }
          } else {
            // Balance general: se liquida el 100%
            intCobrado = intPend;
            segCobrado = segPend;
            gasCobrado = gasPend;
            morCobrado = morPend;
          }

          recCap += capCobrado;
          recInt += intCobrado;
          recSeg += segCobrado;
          recGas += gasCobrado;
          recMor += morCobrado;

          detallesRecibo.push({
            cuota_id: c.id,
            mora_aplicada: morCobrado,
            interes_aplicado: intCobrado,
            seguro_aplicado: segCobrado,
            gasto_cierre_aplicado: gasCobrado,
            capital_aplicado: capCobrado
          });

          // Actualizar cuota anterior: se marca Pagada, registrando lo efectivamente cobrado
          await db.prepare(`
            UPDATE prestamos_cuotas SET
              capital_pagado = capital_pagado + ?,
              interes_pagado = interes_pagado + ?,
              seguro_pagado = seguro_pagado + ?,
              gasto_cierre_pagado = gasto_cierre_pagado + ?,
              mora_pagada = mora_pagada + ?,
              balance = 0,
              estado = 'Pagada'
            WHERE id = ?
          `).run(capCobrado, intCobrado, segCobrado, gasCobrado, morCobrado, c.id);
        }

        recCap = Number(recCap.toFixed(2));
        recInt = Number(recInt.toFixed(2));
        recSeg = Number(recSeg.toFixed(2));
        recGas = Number(recGas.toFixed(2));
        recMor = Number(recMor.toFixed(2));
        const montoReciboReal = Number((recCap + recInt + recSeg + recGas + recMor).toFixed(2));

        // Generar recibo de cancelación consistente
        const numRecibo = await reciboService.generarSiguienteNumero();
        const resRecibo = await db.prepare(`
          INSERT INTO recibos_ingreso (
            numero, prestamo_id, fecha, tipo_pago, monto_recibido,
            total_mora, total_interes, total_seguro, total_gasto_cierre, total_capital,
            balance_anterior, balance_posterior, formato_impreso, metodo_pago, detalles_pago,
            estado, usuario_creacion
          ) VALUES (
            ?, ?, CURRENT_TIMESTAMP, 'normal', ?,
            ?, ?, ?, ?, ?,
            ?, 0, 'POS80', 'Renovación', ?,
            'Activo', ?
          )
        `).run(
          numRecibo,
          pAnt.id,
          montoReciboReal,
          recMor,
          recInt,
          recSeg,
          recGas,
          recCap,
          pAnt.capital_pendiente,
          `Cancelación por Renovación (${item.base_saldo.replace('_', ' ')}) con descuento de RD$ ${item.descuento.toLocaleString()}`,
          usuario
        );
        const reciboId = Number(resRecibo.lastInsertRowid);

        // Insertar detalles del recibo
        const insertDet = await db.prepare(`
          INSERT INTO recibos_ingreso_detalle (
            recibo_id, cuota_id, mora_aplicada, interes_aplicado, seguro_aplicado, gasto_cierre_aplicado, capital_aplicado
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (const det of detallesRecibo) {
          await insertDet.run(
            reciboId,
            det.cuota_id,
            det.mora_aplicada,
            det.interes_aplicado,
            det.seguro_aplicado,
            det.gasto_cierre_aplicado,
            det.capital_aplicado
          );
        }

        // Marcar préstamo anterior como 'Renovado' con balance 0
        await db.prepare(`
          UPDATE prestamos SET
            capital_pendiente = 0,
            estado = 'Renovado'
          WHERE id = ?
        `).run(pAnt.id);

        // Guardar detalle de renovación
        await insertRenovacionDetalle.run(
          renovacionId,
          pAnt.id,
          item.base_saldo,
          item.monto_cancelado,
          item.descuento,
          reciboId,
          usuario
        );
      }

      return {
        renovacion_id: renovacionId,
        prestamo_nuevo: prestamoNuevo,
        total_saldo_cancelado: totalSaldoCancelado,
        desembolso_final: desembolsoFinal,
        detalles: detallesProcesamiento
      };
    });
  },

  /**
   * Obtiene el historial de renovaciones
   */
  async getAll({ search = '', limit = 50 } = {}) {
    let sql = `
      SELECT r.*,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento,
             pn.numero as prestamo_nuevo_numero,
             pn.monto as prestamo_nuevo_monto
      FROM renovaciones r
      JOIN clientes c ON r.cliente_id = c.id
      JOIN prestamos pn ON r.prestamo_nuevo_id = pn.id
      WHERE 1=1
    `;
    const params = [];

    if (search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ` AND (c.nombres LIKE ? OR c.apellidos LIKE ? OR c.numero_documento LIKE ? OR pn.numero LIKE ?)`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY r.id DESC LIMIT ?';
    params.push(limit);

    return await db.prepare(sql).all(...params);
  }
};
