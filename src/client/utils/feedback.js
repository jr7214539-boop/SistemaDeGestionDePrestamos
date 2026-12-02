export function notifyQueryResult(onNotify, label, count) {
  if (!onNotify) return;
  const total = Number(count) || 0;
  if (total === 0) {
    onNotify(`Consulta completada: no se encontraron ${label}.`, 'info');
    return;
  }
  onNotify(`Se encontraron ${total} ${label}.`, 'query');
}
