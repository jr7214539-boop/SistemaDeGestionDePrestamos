import { db, runInTransaction } from '../db/database.js';
import { prestamoService } from './prestamoService.js';
import { cajaService } from './cajaService.js';
import { obtenerFechaSantoDomingo } from '../../shared/fechas.js';
import { 
  calcularTasaPeriodo, 
  calcularSiguienteFecha, 
  calcularMoraCuota 
} from '../utils/calculations.js';

export const reciboService = {
  /**
   * Genera el siguiente número correlativo de recibo (ej. REC-2026-0001)
   */
  async generarSiguienteNumero() {
    // Evita que dos cajas asignen el mismo número de recibo simultáneamente.
    await db.prepare('SELECT pg_advisory_xact_lock(?)').get(91826002);
    const anio = new Date().getFullYear();
    const prefijo = `REC-${anio}-`;
    const ultimo = await db.prepare(`
      SELECT numero FROM recibos_ingreso 
      WHERE numero LIKE ? 
      ORDER BY id DESC LIMIT 1
    `).get(`${prefijo}%`);

    let correlativo = 1;
    if (ultimo) {
      const parts = ultimo.numero.split('-');
      correlativo = parseInt(parts[2], 10) + 1;
    }
    return `${prefijo}${String(correlativo).padStart(4, '0')}`;
  },

  /**
   * Aplica un pago a un préstamo de forma atómica
   */
  async aplicarPago(params, usuario = 'admin') {
    return runInTransaction(async () => {
      const {
        prestamo_id,
        tipo_pago, // 'normal', 'abono_capital', 'solo_mora'
        monto_recibido,
        metodo_pago = 'Efectivo',
        detalles_pago = '',
        formato_impreso = 'POS80',
        modalidad_abono = 'reducir_cuota', // 'reducir_cuota' o 'reducir_plazo'
        fecha = null,
        idempotency_key = null
      } = params;

      const idempotencyKey = idempotency_key ? String(idempotency_key).trim() : null;
      if (idempotencyKey && !/^[A-Za-z0-9._:-]{8,100}$/.test(idempotencyKey)) {
        throw new Error('La clave de idempotencia del pago no es válida.');
      }
      if (idempotencyKey) {
        await db.prepare('SELECT pg_advisory_xact_lock(hashtext(?))').get(idempotencyKey);
        const existingReceipt = await db.prepare('SELECT id FROM recibos_ingreso WHERE idempotency_key = ?')
          .get(idempotencyKey);
        if (existingReceipt) return this.getReciboById(existingReceipt.id);
      }

      await cajaService.asegurarCajaAbierta(obtenerFechaSantoDomingo(), usuario);

      const monto = Number(monto_recibido);
      if (!monto || monto <= 0) {
        throw new Error('El monto a pagar debe ser mayor a 0.');
      }

      // Serializa cobros del mismo préstamo y evita aplicar dos pagos sobre el mismo balance.
      await db.prepare('SELECT pg_advisory_xact_lock(?, ?)').get(91828, Number(prestamo_id));
      const prestamoBloqueado = await db.prepare('SELECT id FROM prestamos WHERE id = ? FOR UPDATE').get(prestamo_id);
      if (prestamoBloqueado) {
        await db.prepare('SELECT id FROM prestamos_cuotas WHERE prestamo_id = ? ORDER BY id FOR UPDATE').all(prestamo_id);
      }

      const prestamo = await prestamoService.getById(prestamo_id);
      if (!prestamo) {
        throw new Error('Préstamo no encontrado.');
      }
      if (prestamo.estado !== 'Activo') {
        throw new Error(`El préstamo no está activo (Estado actual: ${prestamo.estado}).`);
      }

      const esFechaCalendario = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha);
      const hoyStr = fecha
        ? (esFechaCalendario ? fecha : obtenerFechaSantoDomingo(new Date(fecha)))
        : obtenerFechaSantoDomingo();
      const numeroRecibo = await this.generarSiguienteNumero();

      let totalMoraAplicada = 0;
      let totalInteresAplicado = 0;
      let totalSeguroAplicado = 0;
      let totalGastoCierreAplicado = 0;
      let totalCapitalAplicado = 0;
      const detallesRecibo = [];

      const balanceAnterior = prestamo.capital_pendiente;

      // -----------------------------------------------------------
      // CASO 1: PAGO NORMAL
      // Orden de cascada estricto: Seguro -> Mora -> Gasto de Cierre -> Interés -> Capital
      // -----------------------------------------------------------
      if (tipo_pago === 'normal') {
        // Cuotas pendientes o parciales ordenadas cronológicamente
        const cuotasPendientes = prestamo.cuotas.filter(c => c.estado !== 'Pagada');

        // Validar que el pago no supere la deuda total pendiente del préstamo
        const deudaTotalPrestamo = cuotasPendientes.reduce((acc, c) => {
          const moraCuota = fecha ? calcularMoraCuota(c, prestamo.tipo_mora, prestamo.valor_mora, hoyStr) : (c.mora_acumulada || calcularMoraCuota(c, prestamo.tipo_mora, prestamo.valor_mora, hoyStr));
          const pendSeguro = Math.max(0, c.seguro - c.seguro_pagado);
          const pendMora = Math.max(0, moraCuota - c.mora_pagada);
          const pendGasto = Math.max(0, c.gasto_cierre - c.gasto_cierre_pagado);
          const pendInteres = Math.max(0, c.interes - c.interes_pagado);
          const pendCapital = Math.max(0, c.capital - c.capital_pagado);
          return acc + pendSeguro + pendMora + pendGasto + pendInteres + pendCapital;
        }, 0);

        if (monto > Number(deudaTotalPrestamo.toFixed(2)) + 0.005) {
          throw new Error(`El monto recibido ($${monto.toLocaleString()}) supera la deuda total pendiente del préstamo ($${Number(deudaTotalPrestamo.toFixed(2)).toLocaleString()}).`);
        }

        let montoRestante = monto;

        for (const cuota of cuotasPendientes) {
          if (montoRestante <= 0) break;

          // Calcular mora de la cuota según la fecha de operación
          const moraCuota = fecha ? calcularMoraCuota(cuota, prestamo.tipo_mora, prestamo.valor_mora, hoyStr) : (cuota.mora_acumulada || calcularMoraCuota(cuota, prestamo.tipo_mora, prestamo.valor_mora, hoyStr));

          // Pendientes en esta cuota
          const pendienteSeguro = Math.max(0, cuota.seguro - cuota.seguro_pagado);
          const pendienteMora = Math.max(0, moraCuota - cuota.mora_pagada);
          const pendienteGasto = Math.max(0, cuota.gasto_cierre - cuota.gasto_cierre_pagado);
          const pendienteInteres = Math.max(0, cuota.interes - cuota.interes_pagado);
          const pendienteCapital = Math.max(0, cuota.capital - cuota.capital_pagado);

          let pagoSeguro = 0;
          let pagoMora = 0;
          let pagoGasto = 0;
          let pagoInteres = 0;
          let pagoCapital = 0;

          // 1. Seguro
          if (pendienteSeguro > 0 && montoRestante > 0) {
            pagoSeguro = Math.min(montoRestante, pendienteSeguro);
            montoRestante -= pagoSeguro;
          }

          // 2. Mora
          if (pendienteMora > 0 && montoRestante > 0) {
            pagoMora = Math.min(montoRestante, pendienteMora);
            montoRestante -= pagoMora;
          }

          // 3. Gasto de cierre financiado (PRELACIÓN REQUERIDA ANTES DE INTERÉS)
          if (pendienteGasto > 0 && montoRestante > 0) {
            pagoGasto = Math.min(montoRestante, pendienteGasto);
            montoRestante -= pagoGasto;
          }

          // 4. Interés
          if (pendienteInteres > 0 && montoRestante > 0) {
            pagoInteres = Math.min(montoRestante, pendienteInteres);
            montoRestante -= pagoInteres;
          }

          // 5. Capital
          if (pendienteCapital > 0 && montoRestante > 0) {
            pagoCapital = Math.min(montoRestante, pendienteCapital);
            montoRestante -= pagoCapital;
          }

          totalSeguroAplicado += pagoSeguro;
          totalMoraAplicada += pagoMora;
          totalGastoCierreAplicado += pagoGasto;
          totalInteresAplicado += pagoInteres;
          totalCapitalAplicado += pagoCapital;

          const nuevoSeguroPagado = cuota.seguro_pagado + pagoSeguro;
          const nuevaMoraPagada = cuota.mora_pagada + pagoMora;
          const nuevoInteresPagado = cuota.interes_pagado + pagoInteres;
          const nuevoGastoPagado = cuota.gasto_cierre_pagado + pagoGasto;
          const nuevoCapitalPagado = cuota.capital_pagado + pagoCapital;

          // Determinar si la cuota queda Pagada, Vencida o Parcial
          const cuotaTotalPendiente = (cuota.seguro - nuevoSeguroPagado) +
                                      (moraCuota - nuevaMoraPagada) +
                                      (cuota.interes - nuevoInteresPagado) +
                                      (cuota.gasto_cierre - nuevoGastoPagado) +
                                      (cuota.capital - nuevoCapitalPagado);

          const nuevoEstado = cuotaTotalPendiente <= 0.01 
            ? 'Pagada' 
            : (cuota.fecha_pago < hoyStr ? 'Vencida' : 'Parcial');

          // Actualizar cuota en BD
          await db.prepare(`
            UPDATE prestamos_cuotas SET
              seguro_pagado = ?,
              mora_acumulada = ?,
              mora_pagada = ?,
              interes_pagado = ?,
              gasto_cierre_pagado = ?,
              capital_pagado = ?,
              estado = ?
            WHERE id = ?
          `).run(
            nuevoSeguroPagado,
            moraCuota,
            nuevaMoraPagada,
            nuevoInteresPagado,
            nuevoGastoPagado,
            nuevoCapitalPagado,
            nuevoEstado,
            cuota.id
          );

          detallesRecibo.push({
            cuota_id: cuota.id,
            numero_cuota: cuota.numero_cuota,
            mora_aplicada: pagoMora,
            interes_aplicado: pagoInteres,
            seguro_aplicado: pagoSeguro,
            gasto_cierre_aplicado: pagoGasto,
            capital_aplicado: pagoCapital
          });

          // Regla Saldo Fijo: Si la cuota quedó Pagada y era la última generada pero no el fin del plazo
          if (prestamo.tipo_amortizacion_codigo === 'fijo' && nuevoEstado === 'Pagada' && cuota.numero_cuota < prestamo.plazo) {
            const capitalTrasPago = Number((prestamo.capital_pendiente - totalCapitalAplicado).toFixed(2));
            await this._generarSiguienteCuotaSaldoFijo(prestamo, cuota, usuario, capitalTrasPago);
          }
        }
      }

      // -----------------------------------------------------------
      // CASO 2: GESTIÓN DE MORA (Solo afecta mora acumulada)
      // -----------------------------------------------------------
      else if (tipo_pago === 'solo_mora') {
        const cuotasConMora = prestamo.cuotas.filter(c => c.mora_pendiente > 0 || c.fecha_pago < hoyStr);
        const moraTotalPendiente = Number(cuotasConMora.reduce((total, cuota) => {
          const moraCuota = fecha
            ? calcularMoraCuota(cuota, prestamo.tipo_mora, prestamo.valor_mora, hoyStr)
            : (cuota.mora_acumulada || calcularMoraCuota(cuota, prestamo.tipo_mora, prestamo.valor_mora, hoyStr));
          return total + Math.max(0, moraCuota - (cuota.mora_pagada || 0));
        }, 0).toFixed(2));

        if (monto > moraTotalPendiente + 0.005) {
          throw new Error(`El monto supera la mora pendiente (${moraTotalPendiente.toLocaleString('es-DO', { minimumFractionDigits: 2 })}).`);
        }

        let montoRestante = monto;

        for (const cuota of cuotasConMora) {
          if (montoRestante <= 0) break;
          const moraCuota = fecha ? calcularMoraCuota(cuota, prestamo.tipo_mora, prestamo.valor_mora, hoyStr) : (cuota.mora_acumulada || calcularMoraCuota(cuota, prestamo.tipo_mora, prestamo.valor_mora, hoyStr));
          const pendienteMora = Math.max(0, moraCuota - cuota.mora_pagada);

          if (pendienteMora > 0) {
            const pagoMora = Math.min(montoRestante, pendienteMora);
            montoRestante -= pagoMora;
            totalMoraAplicada += pagoMora;

            const nuevaMoraPagada = cuota.mora_pagada + pagoMora;
            await db.prepare(`
              UPDATE prestamos_cuotas SET
                mora_acumulada = ?,
                mora_pagada = ?
              WHERE id = ?
            `).run(moraCuota, nuevaMoraPagada, cuota.id);

            detallesRecibo.push({
              cuota_id: cuota.id,
              numero_cuota: cuota.numero_cuota,
              mora_aplicada: pagoMora,
              interes_aplicado: 0,
              seguro_aplicado: 0,
              gasto_cierre_aplicado: 0,
              capital_aplicado: 0
            });
          }
        }

        if (totalMoraAplicada === 0) {
          throw new Error('Este préstamo no tiene mora pendiente para aplicar el cobro.');
        }
      }

      // -----------------------------------------------------------
      // CASO 3: ABONO A CAPITAL
      // -----------------------------------------------------------
      else if (tipo_pago === 'abono_capital') {
        // Validaciones obligatorias:
        // 1. No puede ser mayor al capital pendiente
        if (monto > prestamo.capital_pendiente) {
          throw new Error(`El abono ($${monto.toLocaleString()}) no puede ser mayor al capital pendiente ($${prestamo.capital_pendiente.toLocaleString()}).`);
        }

        // 2. No puede aplicarse si existe mora pendiente sin saldar
        if (prestamo.mora_pendiente > 0) {
          throw new Error(`No se puede aplicar abono a capital porque el préstamo tiene RD$ ${prestamo.mora_pendiente.toLocaleString()} de mora pendiente.`);
        }

        totalCapitalAplicado = monto;
        const nuevoCapital = Number((prestamo.capital_pendiente - monto).toFixed(2));

        // Cuotas futuras no vencidas y no pagadas
        const cuotasFuturas = prestamo.cuotas.filter(c => c.estado !== 'Pagada' && c.fecha_pago >= hoyStr);
        if (cuotasFuturas.length === 0 && nuevoCapital > 0) {
          throw new Error('No hay cuotas futuras no vencidas disponibles para recalcular el abono.');
        }

        const primerCuotaFutura = cuotasFuturas[0];
        detallesRecibo.push({
          cuota_id: primerCuotaFutura ? primerCuotaFutura.id : prestamo.cuotas[0].id,
          numero_cuota: primerCuotaFutura ? primerCuotaFutura.numero_cuota : 1,
          mora_aplicada: 0,
          interes_aplicado: 0,
          seguro_aplicado: 0,
          gasto_cierre_aplicado: 0,
          capital_aplicado: monto
        });

        // Recalcular cuotas futuras según modalidad
        await this._recalcularCuotasPorAbono(prestamo, cuotasFuturas, nuevoCapital, modalidad_abono);
      }

      // -----------------------------------------------------------
      // ACTUALIZAR ESTADO DEL PRÉSTAMO Y REGISTRAR RECIBO
      // -----------------------------------------------------------
      const nuevoCapitalPendiente = Math.max(0, Number((prestamo.capital_pendiente - totalCapitalAplicado).toFixed(2)));
      
      // Consultar balance total pendiente actualizado
      const cuotasActualizadas = await db.prepare('SELECT * FROM prestamos_cuotas WHERE prestamo_id = ?').all(prestamo.id);
      const cuotasIncompletas = cuotasActualizadas.filter(c => c.estado !== 'Pagada');
      const nuevoEstadoPrestamo = (nuevoCapitalPendiente <= 0.01 && cuotasIncompletas.length === 0) 
        ? 'Saldado' 
        : 'Activo';

      await db.prepare(`
        UPDATE prestamos SET
          capital_pendiente = ?,
          estado = ?
        WHERE id = ?
      `).run(nuevoCapitalPendiente, nuevoEstadoPrestamo, prestamo.id);

      // Insertar Cabecera Recibo
      const insertRecibo = await db.prepare(`
        INSERT INTO recibos_ingreso (
          numero, prestamo_id, fecha, tipo_pago, monto_recibido,
          total_mora, total_interes, total_seguro, total_gasto_cierre, total_capital,
          balance_anterior, balance_posterior, formato_impreso, metodo_pago, detalles_pago,
          estado, usuario_creacion, idempotency_key
        ) VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          'Activo', ?, ?
        )
      `);

      const montoRealCobrado = Number((totalMoraAplicada + totalInteresAplicado + totalSeguroAplicado + totalGastoCierreAplicado + totalCapitalAplicado).toFixed(2));

      const resRecibo = await insertRecibo.run(
        numeroRecibo,
        prestamo.id,
        hoyStr,
        tipo_pago,
        montoRealCobrado,
        totalMoraAplicada,
        totalInteresAplicado,
        totalSeguroAplicado,
        totalGastoCierreAplicado,
        totalCapitalAplicado,
        balanceAnterior,
        nuevoCapitalPendiente,
        formato_impreso,
        metodo_pago,
        detalles_pago,
        usuario,
        idempotencyKey
      );

      const reciboId = Number(resRecibo.lastInsertRowid);

      // Insertar Detalles Recibo
      const insertDetalle = db.prepare(`
        INSERT INTO recibos_ingreso_detalle (
          recibo_id, cuota_id, mora_aplicada, interes_aplicado,
          seguro_aplicado, gasto_cierre_aplicado, capital_aplicado, usuario_creacion
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const d of detallesRecibo) {
        await insertDetalle.run(
          reciboId,
          d.cuota_id,
          d.mora_aplicada,
          d.interes_aplicado,
          d.seguro_aplicado,
          d.gasto_cierre_aplicado,
          d.capital_aplicado,
          usuario
        );
      }

      return this.getReciboById(reciboId);
    });
  },

  /**
   * Genera la siguiente cuota para saldo fijo
   */
  async _generarSiguienteCuotaSaldoFijo(prestamo, cuotaAnterior, usuario = 'admin', capitalPendiente = prestamo.capital_pendiente) {
    const siguienteNum = cuotaAnterior.numero_cuota + 1;
    if (siguienteNum > prestamo.plazo) return;

    // Verificar si ya existe
    const yaExiste = await db.prepare('SELECT id FROM prestamos_cuotas WHERE prestamo_id = ? AND numero_cuota = ?').get(prestamo.id, siguienteNum);
    if (yaExiste) return;

    const dias = prestamo.tipo_plazo_dias;
    const proxFecha = calcularSiguienteFecha(
      cuotaAnterior.fecha_pago,
      prestamo.tipo_plazo_codigo,
      dias,
      Boolean(prestamo.incluye_sabado),
      Boolean(prestamo.incluye_domingo)
    );

    const i = calcularTasaPeriodo(prestamo.tasa, dias);
    const capitalPendienteActual = Math.max(0, Number(Number(capitalPendiente).toFixed(2)));
    const capitalRegular = Number((prestamo.monto / prestamo.plazo).toFixed(2));
    const capitalPorCuota = siguienteNum === prestamo.plazo
      ? capitalPendienteActual
      : Math.min(capitalRegular, capitalPendienteActual);
    const interes = Number((capitalPendienteActual * i).toFixed(2));
    const seguroBase = prestamo.seguro_tipo === 'repartido'
      ? Number((prestamo.seguro_monto / prestamo.plazo).toFixed(2))
      : prestamo.seguro_monto;
    const seguro = prestamo.seguro_tipo === 'repartido' && siguienteNum === prestamo.plazo
      ? Number((prestamo.seguro_monto - seguroBase * (prestamo.plazo - 1)).toFixed(2))
      : seguroBase;
    const gastoBase = prestamo.gasto_cierre_financiado
      ? Number((prestamo.gasto_cierre / prestamo.plazo).toFixed(2))
      : 0;
    const gasto = prestamo.gasto_cierre_financiado && siguienteNum === prestamo.plazo
      ? Number((prestamo.gasto_cierre - gastoBase * (prestamo.plazo - 1)).toFixed(2))
      : gastoBase;
    const valorCuota = Number((capitalPorCuota + interes + seguro + gasto).toFixed(2));
    const balance = Math.max(0, Number((capitalPendienteActual - capitalPorCuota).toFixed(2)));

    await db.prepare(`
      INSERT INTO prestamos_cuotas (
        prestamo_id, numero_cuota, fecha_pago, capital, interes,
        seguro, gasto_cierre, mora_acumulada, valor_cuota, balance, estado, usuario_creacion
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'Pendiente', ?)
    `).run(
      prestamo.id,
      siguienteNum,
      proxFecha,
      capitalPorCuota,
      interes,
      seguro,
      gasto,
      valorCuota,
      balance,
      usuario
    );
  },

  /**
   * Recalcula las cuotas futuras tras un abono a capital
   */
  async _recalcularCuotasPorAbono(prestamo, cuotasFuturas, nuevoCapitalTotal, modalidad) {
    if (nuevoCapitalTotal <= 0) {
      // Deuda saldada por completo
      for (const c of cuotasFuturas) {
        await db.prepare("UPDATE prestamos_cuotas SET capital = 0, interes = 0, valor_cuota = 0, balance = 0, estado = 'Pagada' WHERE id = ?").run(c.id);
      }
      return;
    }

    const nFuturas = cuotasFuturas.length;
    if (nFuturas === 0) return;

    const i = calcularTasaPeriodo(prestamo.tasa, prestamo.tipo_plazo_dias);

    if (modalidad === 'reducir_cuota' || prestamo.tipo_amortizacion_codigo === 'absoluto' || prestamo.tipo_amortizacion_codigo === 'fijo') {
      // Mantiene n', reduce la cuota
      if (prestamo.tipo_amortizacion_codigo === 'insoluto') {
        const nuevaCuotaPura = (nuevoCapitalTotal * i) / (1 - Math.pow(1 + i, -nFuturas));
        let bal = nuevoCapitalTotal;

        for (let k = 0; k < nFuturas; k++) {
          const c = cuotasFuturas[k];
          const interesK = Number((bal * i).toFixed(2));
          let capK = Number((nuevaCuotaPura - interesK).toFixed(2));
          bal = Number((bal - capK).toFixed(2));

          if (k === nFuturas - 1) {
            capK = Number((bal + capK).toFixed(2));
            bal = 0.00;
          }

          const valorCuota = Number((capK + interesK + c.seguro + c.gasto_cierre).toFixed(2));
          await db.prepare(`
            UPDATE prestamos_cuotas SET
              capital = ?,
              interes = ?,
              valor_cuota = ?,
              balance = ?
            WHERE id = ?
          `).run(capK, interesK, valorCuota, Math.max(0, bal), c.id);
        }
      } else {
        // Absoluto o Fijo: capital por cuota = C' / n', interés = C' * i
        const nuevoCapPorCuota = Number((nuevoCapitalTotal / nFuturas).toFixed(2));
        let bal = nuevoCapitalTotal;

        for (let k = 0; k < nFuturas; k++) {
          const c = cuotasFuturas[k];
          const interesK = Number((nuevoCapitalTotal * i).toFixed(2));
          let capK = nuevoCapPorCuota;
          bal = Number((bal - capK).toFixed(2));

          if (k === nFuturas - 1) {
            capK = Number((bal + capK).toFixed(2));
            bal = 0.00;
          }

          const valorCuota = Number((capK + interesK + c.seguro + c.gasto_cierre).toFixed(2));
          await db.prepare(`
            UPDATE prestamos_cuotas SET
              capital = ?,
              interes = ?,
              valor_cuota = ?,
              balance = ?
            WHERE id = ?
          `).run(capK, interesK, valorCuota, Math.max(0, bal), c.id);
        }
      }
    } else {
      // Reducir plazo (mantiene valor de cuota, disminuye cuotas necesarias)
      const cuotaOriginalPura = cuotasFuturas[0].capital + cuotasFuturas[0].interes;
      let bal = nuevoCapitalTotal;

      for (let k = 0; k < nFuturas; k++) {
        const c = cuotasFuturas[k];
        if (bal <= 0) {
          // Esta cuota ya no es necesaria
          await db.prepare("UPDATE prestamos_cuotas SET capital = 0, interes = 0, valor_cuota = 0, balance = 0, estado = 'Pagada' WHERE id = ?").run(c.id);
          continue;
        }

        const interesK = Number((bal * i).toFixed(2));
        let capK = Number((cuotaOriginalPura - interesK).toFixed(2));

        if (capK >= bal) {
          capK = bal;
          bal = 0.00;
        } else {
          bal = Number((bal - capK).toFixed(2));
        }

        const valorCuota = Number((capK + interesK + c.seguro + c.gasto_cierre).toFixed(2));
        await db.prepare(`
          UPDATE prestamos_cuotas SET
            capital = ?,
            interes = ?,
            valor_cuota = ?,
            balance = ?
          WHERE id = ?
        `).run(capK, interesK, valorCuota, Math.max(0, bal), c.id);
      }
    }
  },

  /**
   * Obtiene un recibo con toda la información requerida para visualización e impresión (POS/A4)
   */
  async getReciboById(id) {
    const recibo = await db.prepare(`
      SELECT r.*,
             p.numero as prestamo_numero,
             p.monto as prestamo_monto,
             p.tasa as prestamo_tasa,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento,
             c.correo as cliente_correo,
             c.direccion as cliente_direccion,
             (SELECT numero FROM clientes_telefonos WHERE cliente_id = c.id AND principal = 1 LIMIT 1) as cliente_telefono
      FROM recibos_ingreso r
      JOIN prestamos p ON r.prestamo_id = p.id
      JOIN clientes c ON p.cliente_id = c.id
      WHERE r.id = ?
    `).get(id);

    if (!recibo) return null;

    recibo.detalles = await db.prepare(`
      SELECT rd.*, pc.numero_cuota, pc.fecha_pago, pc.balance as cuota_balance
      FROM recibos_ingreso_detalle rd
      JOIN prestamos_cuotas pc ON rd.cuota_id = pc.id
      WHERE rd.recibo_id = ?
    `).all(id);

    return recibo;
  },

  /**
   * Lista recibos para auditoría y reportes
   */
  async getAll({ search = '', prestamo_id = null, limit = 100 } = {}) {
    let sql = `
      SELECT r.*,
             p.numero as prestamo_numero,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento
      FROM recibos_ingreso r
      JOIN prestamos p ON r.prestamo_id = p.id
      JOIN clientes c ON p.cliente_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ` AND (r.numero LIKE ? OR p.numero LIKE ? OR c.nombres LIKE ? OR c.apellidos LIKE ?)`;
      params.push(term, term, term, term);
    }

    if (prestamo_id) {
      sql += ` AND r.prestamo_id = ?`;
      params.push(prestamo_id);
    }

    sql += ' ORDER BY r.id DESC LIMIT ?';
    params.push(limit);

    return await db.prepare(sql).all(...params);
  }
};
