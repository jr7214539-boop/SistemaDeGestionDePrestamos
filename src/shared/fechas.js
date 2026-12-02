const ZONA_HORARIA_SISTEMA = 'America/Santo_Domingo';

export function obtenerFechaSantoDomingo(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA_SISTEMA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(fecha);
  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
}

export function calcularSiguienteFecha(fechaBaseStr, codigoPlazo, diasPeriodo, incluyeSabado = false, incluyeDomingo = false) {
  const [year, month, day] = fechaBaseStr.split('-').map(Number);
  const fecha = new Date(Date.UTC(year, month - 1, day, 12));

  if (codigoPlazo === 'diario') {
    let fechaValida = false;
    while (!fechaValida) {
      fecha.setUTCDate(fecha.getUTCDate() + 1);
      const diaSemana = fecha.getUTCDay();
      fechaValida = !(diaSemana === 6 && !incluyeSabado) && !(diaSemana === 0 && !incluyeDomingo);
    }
  } else if (codigoPlazo === 'mensual') {
    const diaOriginal = fecha.getUTCDate();
    fecha.setUTCMonth(fecha.getUTCMonth() + 1);
    if (fecha.getUTCDate() < diaOriginal) fecha.setUTCDate(0);
  } else {
    fecha.setUTCDate(fecha.getUTCDate() + Number(diasPeriodo));
  }

  return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, '0')}-${String(fecha.getUTCDate()).padStart(2, '0')}`;
}

export function calcularFechaPrimerPagoDefecto(fechaAperturaStr, codigoPlazo, diasPeriodo, incluyeSabado = false, incluyeDomingo = false) {
  return calcularSiguienteFecha(fechaAperturaStr, codigoPlazo, diasPeriodo, incluyeSabado, incluyeDomingo);
}
