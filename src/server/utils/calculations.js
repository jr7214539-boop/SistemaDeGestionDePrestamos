/**
 * Lógica matemática y financiera para amortizaciones, cuotas y fechas
 */

/**
 * Convierte tasa mensual nominal a tasa efectiva del período
 * @param {number} tasaMensualPorc - Tasa mensual nominal (ej. 3.5 para 3.5%)
 * @param {number} diasPeriodo - Días del período (ej. 30 para mensual, 15 para quincenal)
 * @returns {number} Tasa decimal del período i
 */
export function calcularTasaPeriodo(tasaMensualPorc, diasPeriodo) {
  const tasaMensualDecimal = tasaMensualPorc / 100;
  return tasaMensualDecimal * (diasPeriodo / 30);
}

/**
 * Calcula la siguiente fecha de pago respetando exclusión de fines de semana para préstamos diarios
 */
export function calcularSiguienteFecha(fechaBaseStr, codigoPlazo, diasPeriodo, incluyeSabado = false, incluyeDomingo = false) {
  const fecha = new Date(fechaBaseStr + 'T12:00:00'); // Mediodía para evitar desfaces de zona horaria

  if (codigoPlazo === 'diario') {
    let fechaValida = false;
    while (!fechaValida) {
      fecha.setDate(fecha.getDate() + 1);
      const diaSemana = fecha.getDay(); // 0: Domingo, 6: Sábado
      const esSabadoExcluido = diaSemana === 6 && !incluyeSabado;
      const esDomingoExcluido = diaSemana === 0 && !incluyeDomingo;
      fechaValida = !esSabadoExcluido && !esDomingoExcluido;
    }
  } else if (codigoPlazo === 'mensual') {
    // Incremento de mes manteniendo día aproximado
    const diaOriginal = fecha.getDate();
    fecha.setMonth(fecha.getMonth() + 1);
    // Ajuste de fin de mes si pasa de 31 a 28/30
    if (fecha.getDate() < diaOriginal) {
      fecha.setDate(0);
    }
  } else {
    fecha.setDate(fecha.getDate() + diasPeriodo);
  }

  return fecha.toISOString().split('T')[0];
}

/**
 * Calcula la fecha por defecto del primer pago a partir de la fecha de apertura
 */
export function calcularFechaPrimerPagoDefecto(fechaAperturaStr, codigoPlazo, diasPeriodo, incluyeSabado = false, incluyeDomingo = false) {
  return calcularSiguienteFecha(fechaAperturaStr, codigoPlazo, diasPeriodo, incluyeSabado, incluyeDomingo);
}

/**
 * Genera la tabla de amortización completa o la primera cuota (saldo fijo)
 */
export function generarTablaAmortizacion({
  monto,
  plazo,
  tasa,
  codigoPlazo,
  diasPeriodo,
  codigoAmortizacion,
  incluyeSabado = false,
  incluyeDomingo = false,
  seguroTipo = 'fijo',
  seguroMonto = 0,
  gastoCierre = 0,
  gastoCierreFinanciado = false,
  fechaPrimerPago
}) {
  const M = Number(monto);
  const n = Number(plazo);
  if (!Number.isFinite(M) || M <= 0) throw new Error('El monto debe ser finito y mayor a cero.');
  if (!Number.isInteger(n) || n < 1 || n > 120) throw new Error('El plazo debe ser un entero entre 1 y 120 cuotas.');
  if (!Number.isFinite(Number(tasa)) || Number(tasa) < 0 || Number(tasa) > 100) throw new Error('La tasa debe estar entre 0 y 100.');
  if (![Number(seguroMonto), Number(gastoCierre)].every(value => Number.isFinite(value) && value >= 0)) throw new Error('Seguro y gastos deben ser importes válidos no negativos.');
  if (!Number.isFinite(Number(diasPeriodo)) || Number(diasPeriodo) <= 0) throw new Error('El período del préstamo no es válido.');
  if (!['absoluto', 'insoluto', 'fijo'].includes(codigoAmortizacion)) throw new Error('Tipo de amortización no válido.');
  const firstDate = new Date(fechaPrimerPago + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fechaPrimerPago)) || Number.isNaN(firstDate.getTime()) || firstDate.toISOString().slice(0, 10) !== fechaPrimerPago) throw new Error('La fecha del primer pago no es válida.');
  const i = calcularTasaPeriodo(Number(tasa), Number(diasPeriodo));
  const financiado = Boolean(gastoCierreFinanciado);
  const gastoTotal = Number(gastoCierre);
  const seguroTotal = Number(seguroMonto);

  const desembolso = financiado ? M : Math.max(0, M - gastoTotal);
  const gastoPorCuotaBase = financiado && n > 0 ? Number((gastoTotal / n).toFixed(2)) : 0;
  const seguroPorCuotaBase = seguroTipo === 'repartido' && n > 0 
    ? Number((seguroTotal / n).toFixed(2)) 
    : seguroTotal;

  const cuotas = [];
  let balancePendiente = M;
  let fechaActual = fechaPrimerPago;

  if (codigoAmortizacion === 'absoluto') {
    // Saldo absoluto: Capital constante (M/n) e Interés constante (M*i)
    const capitalPorCuota = Number((M / n).toFixed(2));
    const interesPorCuota = Number((M * i).toFixed(2));

    for (let k = 1; k <= n; k++) {
      let cap = capitalPorCuota;
      let bal = Number((balancePendiente - cap).toFixed(2));
      let gastoK = gastoPorCuotaBase;
      let seguroK = seguroPorCuotaBase;

      // Ajuste de céntimos en la última cuota para balance, seguro y gasto
      if (k === n) {
        cap = Number(balancePendiente.toFixed(2));
        bal = 0.00;
        if (financiado && n > 0) {
          gastoK = Number((gastoTotal - (gastoPorCuotaBase * (n - 1))).toFixed(2));
        }
        if (seguroTipo === 'repartido' && n > 0) {
          seguroK = Number((seguroTotal - (seguroPorCuotaBase * (n - 1))).toFixed(2));
        }
      }

      const valorCuota = Number((cap + interesPorCuota + seguroK + gastoK).toFixed(2));

      cuotas.push({
        numero_cuota: k,
        fecha_pago: fechaActual,
        capital: cap,
        interes: interesPorCuota,
        seguro: seguroK,
        gasto_cierre: gastoK,
        mora_acumulada: 0,
        valor_cuota: valorCuota,
        balance: Math.max(0, bal),
        cuotas_restantes: n - k,
        estado: 'Pendiente'
      });

      balancePendiente = bal;
      if (k < n) {
        fechaActual = calcularSiguienteFecha(fechaActual, codigoPlazo, diasPeriodo, incluyeSabado, incluyeDomingo);
      }
    }
  } else if (codigoAmortizacion === 'insoluto') {
    // Saldo insoluto (Francés): Cuota constante = M * i / (1 - (1+i)^-n)
    const cuotaFijaCalculada = i === 0
      ? M / n
      : (M * i) / (1 - Math.pow(1 + i, -n));
    const cuotaFijaPura = Number(cuotaFijaCalculada.toFixed(2));

    for (let k = 1; k <= n; k++) {
      const interesK = Number((balancePendiente * i).toFixed(2));
      let capK = Number((cuotaFijaPura - interesK).toFixed(2));
      let bal = Number((balancePendiente - capK).toFixed(2));
      let gastoK = gastoPorCuotaBase;
      let seguroK = seguroPorCuotaBase;

      // Ajuste en la última cuota
      if (k === n) {
        capK = Number(balancePendiente.toFixed(2));
        bal = 0.00;
        if (financiado && n > 0) {
          gastoK = Number((gastoTotal - (gastoPorCuotaBase * (n - 1))).toFixed(2));
        }
        if (seguroTipo === 'repartido' && n > 0) {
          seguroK = Number((seguroTotal - (seguroPorCuotaBase * (n - 1))).toFixed(2));
        }
      }

      const valorCuota = Number((capK + interesK + seguroK + gastoK).toFixed(2));

      cuotas.push({
        numero_cuota: k,
        fecha_pago: fechaActual,
        capital: capK,
        interes: interesK,
        seguro: seguroK,
        gasto_cierre: gastoK,
        mora_acumulada: 0,
        valor_cuota: valorCuota,
        balance: Math.max(0, bal),
        cuotas_restantes: n - k,
        estado: 'Pendiente'
      });

      balancePendiente = bal;
      if (k < n) {
        fechaActual = calcularSiguienteFecha(fechaActual, codigoPlazo, diasPeriodo, incluyeSabado, incluyeDomingo);
      }
    }
  } else if (codigoAmortizacion === 'fijo') {
    // Saldo fijo: capital constante M/n, interés sobre saldo
    const capitalPorCuota = Number((M / n).toFixed(2));

    for (let k = 1; k <= n; k++) {
      const interesK = Number((balancePendiente * i).toFixed(2));
      let cap = capitalPorCuota;
      let bal = Number((balancePendiente - cap).toFixed(2));
      let gastoK = gastoPorCuotaBase;
      let seguroK = seguroPorCuotaBase;

      if (k === n) {
        cap = Number(balancePendiente.toFixed(2));
        bal = 0.00;
        if (financiado && n > 0) {
          gastoK = Number((gastoTotal - (gastoPorCuotaBase * (n - 1))).toFixed(2));
        }
        if (seguroTipo === 'repartido' && n > 0) {
          seguroK = Number((seguroTotal - (seguroPorCuotaBase * (n - 1))).toFixed(2));
        }
      }

      const valorCuota = Number((cap + interesK + seguroK + gastoK).toFixed(2));

      cuotas.push({
        numero_cuota: k,
        fecha_pago: fechaActual,
        capital: cap,
        interes: interesK,
        seguro: seguroK,
        gasto_cierre: gastoK,
        mora_acumulada: 0,
        valor_cuota: valorCuota,
        balance: Math.max(0, bal),
        cuotas_restantes: n - k,
        estado: 'Pendiente'
      });

      balancePendiente = bal;
      if (k < n) {
        fechaActual = calcularSiguienteFecha(fechaActual, codigoPlazo, diasPeriodo, incluyeSabado, incluyeDomingo);
      }
    }
  }

  // Resumen
  const totalCapital = cuotas.reduce((acc, c) => acc + c.capital, 0);
  const totalInteres = cuotas.reduce((acc, c) => acc + c.interes, 0);
  const totalSeguro = cuotas.reduce((acc, c) => acc + c.seguro, 0);
  const totalGasto = cuotas.reduce((acc, c) => acc + c.gasto_cierre, 0);
  const totalPagar = cuotas.reduce((acc, c) => acc + c.valor_cuota, 0);

  return {
    desembolso: Number(desembolso.toFixed(2)),
    fechaPrimerPago,
    totalCapital: Number(totalCapital.toFixed(2)),
    totalInteres: Number(totalInteres.toFixed(2)),
    totalSeguro: Number(totalSeguro.toFixed(2)),
    totalGasto: Number(totalGasto.toFixed(2)),
    totalPagar: Number(totalPagar.toFixed(2)),
    cuotas
  };
}

/**
 * Calcula la mora para una cuota vencida según la regla configurada
 */
export function calcularMoraCuota(cuota, tipoMora, valorMora, fechaActualStr) {
  const fechaVencimiento = new Date(cuota.fecha_pago + 'T23:59:59');
  const hoy = new Date(fechaActualStr ? fechaActualStr + 'T23:59:59' : new Date());

  if (hoy <= fechaVencimiento) {
    return 0;
  }

  // Está vencida: Base es el saldo pendiente de la cuota considerando todos los conceptos ya pagados
  const montoBase = cuota.valor_cuota - (
    (cuota.capital_pagado || 0) + 
    (cuota.interes_pagado || 0) + 
    (cuota.seguro_pagado || 0) + 
    (cuota.gasto_cierre_pagado || 0)
  );
  if (montoBase <= 0) return 0;

  if (tipoMora === 'porcentaje') {
    return Number((montoBase * (valorMora / 100)).toFixed(2));
  } else {
    // Monto fijo
    return Number(valorMora.toFixed(2));
  }
}
