/** Una fecha DATE no es medianoche UTC: debe conservar su día de calendario. */
export function displayDate(value) {
  if (!value) return 'Fecha no disponible';
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(value));
  const date = new Date(dateOnly ? value + 'T12:00:00Z' : value);
  if (!Number.isFinite(date.getTime())) return 'Fecha no válida';
  return new Intl.DateTimeFormat('es-DO', {
    timeZone: 'America/Santo_Domingo', dateStyle: 'medium', ...(dateOnly ? {} : {timeStyle:'short'})
  }).format(date);
}
