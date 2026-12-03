import { db, runInTransaction } from '../db/database.js';
import {
  generarTablaAmortizacion,
  calcularFechaPrimerPagoDefecto,
  calcularMoraCuota
} from '../utils/calculations.js';
import { obtenerFechaSantoDomingo } from '../../shared/fechas.js';

export const prestamoService = {
  /**
   * Obtiene catálogos para la apertura de préstamos
   */
  async getCatalogos() {
    const tiposPrestamo = await db.prepare("SELECT * FROM tipos_prestamo WHERE estado = 'Activo'").all();
    const tiposPlazo = await db.prepare("SELECT * FROM tipos_plazo WHERE estado = 'Activo'").all();
    const tiposAmortizacion = await db.prepare("SELECT * FROM tipos_amortizacion").all();
    const tiposDocumento = await db.prepare("SELECT * FROM tipos_documento WHERE estado = 'Activo'").all();
    const nacionalidades = await db.prepare("SELECT * FROM nacionalidades").all();

    return {
      tiposPrestamo,
      tiposPlazo,
      tiposAmortizacion,
      tiposDocumento,
      nacionalidades
    };
  },

  /**
   * Genera el siguiente número correlativo de préstamo (ej. PREST-2026-0001)
   */
  async generarSiguienteNumero() {
    // Serializa el correlativo dentro de la transacción para evitar números duplicados.
    await db.prepare('SELECT pg_advisory_xact_lock(?)').get(91826001);
    const anio = new Date().getFullYear();
    const prefijo = `PREST-${anio}-`;
    const ultimo = await db.prepare(`
      SELECT numero FROM prestamos 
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
   * Realiza la simulación / vista previa del cálculo sin persistir en BD
   */
  async calcularSimulacion(params) {
    const {
      cliente_id,
      monto,
      plazo,
      tasa,
      tipo_plazo_id,
      tipo_amortizacion_id,
      incluye_sabado = false,
      incluye_domingo = false,
      seguro_tipo = 'fijo',
      seguro_monto = 0,
      gasto_cierre = 0,
      gasto_cierre_financiado = false,
      fecha_apertura = obtenerFechaSantoDomingo(),
      fecha_primer_pago
    } = params;

    const tipoPlazo = await db.prepare('SELECT * FROM tipos_plazo WHERE id = ?').get(tipo_plazo_id);
    const tipoAmort = await db.prepare('SELECT * FROM tipos_amortizacion WHERE id = ?').get(tipo_amortizacion_id);

    if (!tipoPlazo) throw new Error('Tipo de plazo no válido.');
    if (!tipoAmort) throw new Error('Tipo de amortización no válido.');

    const fPrimerPago = fecha_primer_pago || calcularFechaPrimerPagoDefecto(
      fecha_apertura,
      tipoPlazo.codigo,
      tipoPlazo.dias,
      Boolean(incluye_sabado),
      Boolean(incluye_domingo)
    );

    const proyeccion = generarTablaAmortizacion({
      monto: Number(monto),
      plazo: Number(plazo),
      tasa: Number(tasa),
      codigoPlazo: tipoPlazo.codigo,
      diasPeriodo: tipoPlazo.dias,
      codigoAmortizacion: tipoAmort.codigo,
      incluyeSabado: Boolean(incluye_sabado),
      incluyeDomingo: Boolean(incluye_domingo),
      seguroTipo: seguro_tipo,
      seguroMonto: Number(seguro_monto),
      gastoCierre: Number(gasto_cierre),
      gastoCierreFinanciado: Boolean(gasto_cierre_financiado),
      fechaPrimerPago: fPrimerPago
    });

    // Validar crédito si se proporcionó cliente_id
    let creditoInfo = null;
    if (cliente_id) {
      const cliente = await db.prepare('SELECT id, nombres, apellidos, limite_credito FROM clientes WHERE id = ?').get(cliente_id);
      if (cliente) {
        const deuda = await db.prepare("SELECT COALESCE(SUM(capital_pendiente), 0) as deuda FROM prestamos WHERE cliente_id = ? AND estado = 'Activo'").get(cliente_id);
        const deudaActual = deuda ? deuda.deuda : 0;
        const disponible = Math.max(0, cliente.limite_credito - deudaActual);
        const superaLimite = Number(monto) > disponible;

        creditoInfo = {
          cliente_id: cliente.id,
          nombre_completo: `${cliente.nombres} ${cliente.apellidos}`,
          limite_credito: cliente.limite_credito,
          deuda_actual: deudaActual,
          credito_disponible: disponible,
          superaLimite
        };
      }
    }

    return {
      ...proyeccion,
      tipoPlazo,
      tipoAmortizacion: tipoAmort,
      creditoInfo
    };
  },

  /**
   * Guarda un nuevo préstamo de forma atómica con su tabla de cuotas
   */
  async crearPrestamo(params, usuario = 'admin') {
    return runInTransaction(async () => {
      const {
        cliente_id,
        tipo_prestamo_id,
        monto,
        plazo,
        tasa,
        tipo_plazo_id,
        tipo_amortizacion_id,
        incluye_sabado = false,
        incluye_domingo = false,
        tipo_mora = 'porcentaje',
        valor_mora = 5,
        seguro_tipo = 'fijo',
        seguro_monto = 0,
        gasto_cierre = 0,
        gasto_cierre_financiado = false,
        fecha_apertura = obtenerFechaSantoDomingo(),
        fecha_primer_pago
      } = params;

      // Una sola operación por cliente puede validar/consumir su crédito a la vez.
      await db.prepare('SELECT pg_advisory_xact_lock(?, ?)').get(91827, Number(cliente_id));

      // 1. Validar cliente y mantener su fila bloqueada hasta confirmar la operación.
      const cliente = await db.prepare('SELECT * FROM clientes WHERE id = ? FOR UPDATE').get(cliente_id);
      if (!cliente) throw new Error('Cliente no encontrado.');
      if (cliente.estado !== 'Activo') throw new Error('El cliente no se encuentra en estado Activo.');

      // 2. Validar límite de crédito (excluyendo préstamos que se estén cancelando por renovación)
      const excluirIds = Array.isArray(params.excluirPrestamosIds) ? params.excluirPrestamosIds : [];
      let queryDeuda = "SELECT COALESCE(SUM(capital_pendiente), 0) as deuda FROM prestamos WHERE cliente_id = ? AND estado = 'Activo'";
      const paramsDeuda = [cliente_id];
      if (excluirIds.length > 0) {
        queryDeuda += ` AND id NOT IN (${excluirIds.map(() => '?').join(',')})`;
        paramsDeuda.push(...excluirIds);
      }
      const deuda = await db.prepare(queryDeuda).get(...paramsDeuda);
      const deudaActual = deuda ? deuda.deuda : 0;
      const disponible = Math.max(0, cliente.limite_credito - deudaActual);
      if (Number(monto) > disponible) {
        throw new Error(`El monto ($${Number(monto).toLocaleString()}) excede el límite de crédito disponible del cliente ($${disponible.toLocaleString()}).`);
      }

      // 3. Ejecutar cálculo
      const tipoPlazo = await db.prepare('SELECT * FROM tipos_plazo WHERE id = ?').get(tipo_plazo_id);
      const tipoAmort = await db.prepare('SELECT * FROM tipos_amortizacion WHERE id = ?').get(tipo_amortizacion_id);

      const fPrimerPago = fecha_primer_pago || calcularFechaPrimerPagoDefecto(
        fecha_apertura,
        tipoPlazo.codigo,
        tipoPlazo.dias,
        Boolean(incluye_sabado),
        Boolean(incluye_domingo)
      );

      const proyeccion = generarTablaAmortizacion({
        monto: Number(monto),
        plazo: Number(plazo),
        tasa: Number(tasa),
        codigoPlazo: tipoPlazo.codigo,
        diasPeriodo: tipoPlazo.dias,
        codigoAmortizacion: tipoAmort.codigo,
        incluyeSabado: Boolean(incluye_sabado),
        incluyeDomingo: Boolean(incluye_domingo),
        seguroTipo: seguro_tipo,
        seguroMonto: Number(seguro_monto),
        gastoCierre: Number(gasto_cierre),
        gastoCierreFinanciado: Boolean(gasto_cierre_financiado),
        fechaPrimerPago: fPrimerPago
      });

      const numeroPrestamo = await this.generarSiguienteNumero();

      // 4. Insertar cabecera
      const insertCabecera = await db.prepare(`
        INSERT INTO prestamos (
          numero, cliente_id, tipo_prestamo_id, monto, plazo, tasa,
          tipo_plazo_id, tipo_amortizacion_id, incluye_sabado, incluye_domingo,
          tipo_mora, valor_mora, seguro_tipo, seguro_monto, gasto_cierre,
          gasto_cierre_financiado, desembolso, fecha_apertura, fecha_primer_pago,
          capital_pendiente, balance_total, estado, usuario_creacion
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, 'Activo', ?
        )
      `);

      const res = await insertCabecera.run(
        numeroPrestamo,
        cliente_id,
        tipo_prestamo_id,
        Number(monto),
        Number(plazo),
        Number(tasa),
        tipo_plazo_id,
        tipo_amortizacion_id,
        incluye_sabado ? 1 : 0,
        incluye_domingo ? 1 : 0,
        tipo_mora,
        Number(valor_mora),
        seguro_tipo,
        Number(seguro_monto),
        Number(gasto_cierre),
        gasto_cierre_financiado ? 1 : 0,
        proyeccion.desembolso,
        fecha_apertura,
        fPrimerPago,
        Number(monto),
        proyeccion.totalPagar,
        usuario
      );

      const prestamoId = Number(res.lastInsertRowid);

      // 5. Insertar cuotas
      // En saldo fijo: solo se inserta la primera cuota en apertura
      const cuotasAInsertar = tipoAmort.codigo === 'fijo'
        ? [proyeccion.cuotas[0]]
        : proyeccion.cuotas;

      const insertCuota = db.prepare(`
        INSERT INTO prestamos_cuotas (
          prestamo_id, numero_cuota, fecha_pago, capital, interes,
          seguro, gasto_cierre, mora_acumulada, valor_cuota,
          capital_pagado, interes_pagado, seguro_pagado, gasto_cierre_pagado, mora_pagada,
          balance, estado, usuario_creacion
        ) VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          0, 0, 0, 0, 0,
          ?, 'Pendiente', ?
        )
      `);

      for (const c of cuotasAInsertar) {
        await insertCuota.run(
          prestamoId,
          c.numero_cuota,
          c.fecha_pago,
          c.capital,
          c.interes,
          c.seguro,
          c.gasto_cierre,
          c.mora_acumulada,
          c.valor_cuota,
          c.balance,
          usuario
        );
      }

      return await this.getById(prestamoId);
    });
  },

  /**
   * Obtiene un préstamo por ID con sus cuotas y cliente
   */
  async getById(id) {
    const prestamo = await db.prepare(`
      SELECT p.*,
             c.nombres as cliente_nombres,
             c.apellidos as cliente_apellidos,
             c.numero_documento as cliente_documento,
             c.fecha_nacimiento as cliente_fecha_nacimiento,
             c.estado_civil as cliente_estado_civil,
             nc.nombre as cliente_nacionalidad,
             c.correo as cliente_correo,
             c.direccion as cliente_direccion,
             (SELECT numero FROM clientes_telefonos WHERE cliente_id = c.id AND principal = 1 LIMIT 1) as cliente_telefono,
             g.nombres as garante_nombres,
             g.apellidos as garante_apellidos,
             g.numero_documento as garante_documento,
             g.fecha_nacimiento as garante_fecha_nacimiento,
             g.estado_civil as garante_estado_civil,
             ng.nombre as garante_nacionalidad,
             g.correo as garante_correo,
             g.direccion as garante_direccion,
             (SELECT numero FROM clientes_telefonos WHERE cliente_id = g.id AND principal = 1 LIMIT 1) as garante_telefono,
             tp.nombre as tipo_prestamo_nombre,
             tpl.nombre as tipo_plazo_nombre,
             tpl.codigo as tipo_plazo_codigo,
             tpl.dias as tipo_plazo_dias,
             ta.nombre as tipo_amortizacion_nombre,
             ta.codigo as tipo_amortizacion_codigo
      FROM prestamos p
      JOIN clientes c ON p.cliente_id = c.id
      LEFT JOIN nacionalidades nc ON c.nacionalidad_id = nc.id
      LEFT JOIN clientes g ON c.id_garante = g.id
      LEFT JOIN nacionalidades ng ON g.nacionalidad_id = ng.id
      JOIN tipos_prestamo tp ON p.tipo_prestamo_id = tp.id
      JOIN tipos_plazo tpl ON p.tipo_plazo_id = tpl.id
      JOIN tipos_amortizacion ta ON p.tipo_amortizacion_id = ta.id
      WHERE p.id = ?
    `).get(id);

    if (!prestamo) return null;

    // Actualizar estado de cuotas vencidas y mora dinámica
    const hoyStr = obtenerFechaSantoDomingo();
    const cuotas = await db.prepare(`
      SELECT * FROM prestamos_cuotas 
      WHERE prestamo_id = ? 
      ORDER BY numero_cuota ASC
    `).all(id);

    let moraTotalPendiente = 0;
    const cuotasProcesadas = [];
    for (const c of cuotas) {
      let moraSugerida = c.mora_acumulada;
      let estadoActual = c.estado;

      // Si no está totalmente pagada y la fecha de pago ya pasó (sea Pendiente o Parcial)
      if (c.estado !== 'Pagada' && c.fecha_pago < hoyStr) {
        moraSugerida = calcularMoraCuota(c, prestamo.tipo_mora, prestamo.valor_mora, hoyStr);
        estadoActual = 'Vencida';

        // Persistir estado Vencida y mora acumulada en base de datos
        if (c.estado !== estadoActual || c.mora_acumulada !== moraSugerida) {
          await db.prepare('UPDATE prestamos_cuotas SET estado = ?, mora_acumulada = ? WHERE id = ?')
            .run(estadoActual, moraSugerida, c.id);
        }
      }

      const moraPendienteCuota = Math.max(0, moraSugerida - (c.mora_pagada || 0));
      moraTotalPendiente += moraPendienteCuota;

      cuotasProcesadas.push({
        ...c,
        mora_acumulada: moraSugerida,
        mora_pendiente: moraPendienteCuota,
        estado: estadoActual
      });
    }

    prestamo.cuotas = cuotasProcesadas;
    prestamo.mora_pendiente = Number(moraTotalPendiente.toFixed(2));

    // Recibos aplicados
    prestamo.recibos = await db.prepare(`
      SELECT r.* 
      FROM recibos_ingreso r 
      WHERE r.prestamo_id = ? 
      ORDER BY r.id DESC
    `).all(id);

    return prestamo;
  },

  /**
   * Lista préstamos con filtros para consultas y modales
   */
  async getAll({ search = '', estado = '', cliente_id = null, tipo_prestamo_id = null, fecha_desde = '', fecha_hasta = '', limit = 100 } = {}) {
    let query = `
      SELECT p.*,
             c.nombres || ' ' || c.apellidos as cliente_nombre_completo,
             c.numero_documento as cliente_documento,
             tp.nombre as tipo_prestamo_nombre,
             tpl.nombre as tipo_plazo_nombre,
             ta.nombre as tipo_amortizacion_nombre,
             (
               SELECT MIN(pc.fecha_pago)
               FROM prestamos_cuotas pc
               WHERE pc.prestamo_id = p.id AND pc.estado != 'Pagada'
             ) as proxima_fecha_pago
      FROM prestamos p
      JOIN clientes c ON p.cliente_id = c.id
      JOIN tipos_prestamo tp ON p.tipo_prestamo_id = tp.id
      JOIN tipos_plazo tpl ON p.tipo_plazo_id = tpl.id
      JOIN tipos_amortizacion ta ON p.tipo_amortizacion_id = ta.id
      WHERE 1=1
    `;
    const params = [];

    if (search.trim()) {
      const term = `%${search.trim()}%`;
      query += ` AND (p.numero LIKE ? OR c.numero_documento LIKE ? OR c.nombres LIKE ? OR c.apellidos LIKE ? OR (c.nombres || ' ' || c.apellidos) LIKE ?)`;
      params.push(term, term, term, term, term);
    }

    if (estado) {
      query += ` AND p.estado = ?`;
      params.push(estado);
    }

    if (cliente_id) {
      query += ` AND p.cliente_id = ?`;
      params.push(cliente_id);
    }

    if (tipo_prestamo_id) {
      query += ` AND p.tipo_prestamo_id = ?`;
      params.push(tipo_prestamo_id);
    }

    if (fecha_desde) {
      query += ` AND p.fecha_apertura >= ?`;
      params.push(fecha_desde);
    }

    if (fecha_hasta) {
      query += ` AND p.fecha_apertura <= ?`;
      params.push(fecha_hasta);
    }

    query += ` ORDER BY p.id DESC LIMIT ?`;
    params.push(limit);

    return await db.prepare(query).all(...params);
  },

  /**
   * Sincroniza y persiste el estado de cuotas vencidas y mora acumulada en toda la cartera
   */
  async sincronizarCuotasVencidas(fechaStr = obtenerFechaSantoDomingo()) {
    const prestamosActivos = await db.prepare("SELECT id, tipo_mora, valor_mora FROM prestamos WHERE estado = 'Activo'").all();
    let cuotasActualizadas = 0;

    for (const p of prestamosActivos) {
      const cuotas = await db.prepare("SELECT * FROM prestamos_cuotas WHERE prestamo_id = ? AND estado != 'Pagada' AND fecha_pago < ?").all(p.id, fechaStr);
      for (const c of cuotas) {
        const mora = calcularMoraCuota(c, p.tipo_mora, p.valor_mora, fechaStr);
        const nuevoEstado = 'Vencida';
        if (c.estado !== nuevoEstado || c.mora_acumulada !== mora) {
          await db.prepare('UPDATE prestamos_cuotas SET estado = ?, mora_acumulada = ? WHERE id = ?').run(nuevoEstado, mora, c.id);
          cuotasActualizadas++;
        }
      }
    }

    return { cuotasActualizadas, fechaCorte: fechaStr };
  }
};
