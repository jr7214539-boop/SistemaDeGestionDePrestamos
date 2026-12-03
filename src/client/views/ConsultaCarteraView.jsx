import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, Eye, FileSearch, FilterX, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { notifyQueryResult } from '../utils/feedback';

const EMPTY_FILTERS = { search: '', estado: '', tipo_prestamo_id: '', fecha_desde: '', fecha_hasta: '' };
const money = value => 'RD$ ' + Number(value || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const loanStatusClass = status => status === 'Activo' ? 'badge-al-dia'
  : status === 'Saldado' ? 'badge-saldado'
    : status === 'Renovado' ? 'badge-por-vencer' : 'badge-vencido';
const dateLabel = value => {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
};

export default function ConsultaCarteraView({ currentUser, onNotify }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [rows, setRows] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const listRequest = useRef(0);
  const detailRequest = useRef(0);
  const searchDebounce = useRef(null);
  const autoQueryFilters = useRef(filters);
  const isCashier = currentUser?.rol === 'Cajero';

  const loadTypes = useCallback(async () => {
    try {
      const response = await api.getTiposPrestamo();
      setTypes(response.data || []);
    } catch (error) {
      onNotify?.(error.message, 'error');
    }
  }, [onNotify]);

  const loadRows = useCallback(async (criteria = EMPTY_FILTERS, notifyResult = false) => {
    const requestId = ++listRequest.current;
    setLoading(true);
    const params = Object.fromEntries(Object.entries({ ...criteria, limit: 500 }).filter(([, value]) => value !== ''));
    try {
      const response = await api.getPrestamos(params);
      const results = response.data || [];
      if (requestId === listRequest.current) {
        setRows(results);
        if (notifyResult) notifyQueryResult(onNotify, 'préstamos', results.length);
        return results;
      }
    } catch (error) {
      if (requestId === listRequest.current) onNotify?.(error.message, 'error');
    } finally {
      if (requestId === listRequest.current) setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTypes();
      loadRows();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRows, loadTypes]);

  useEffect(() => {
    if (autoQueryFilters.current === filters) return undefined;
    autoQueryFilters.current = filters;
    searchDebounce.current = window.setTimeout(() => {
      if (filters.fecha_desde && filters.fecha_hasta && filters.fecha_desde > filters.fecha_hasta) return;
      loadRows(filters);
    }, 300);
    return () => window.clearTimeout(searchDebounce.current);
  }, [filters, loadRows]);

  const updateFilter = event => {
    const { name, value } = event.target;
    setFilters(previous => ({ ...previous, [name]: value }));
  };
  const submit = event => {
    event.preventDefault();
    window.clearTimeout(searchDebounce.current);
    if (filters.fecha_desde && filters.fecha_hasta && filters.fecha_desde > filters.fecha_hasta) {
      onNotify?.('La fecha inicial no puede ser posterior a la fecha final.', 'error');
      return;
    }
    loadRows(filters, true);
  };
  const clear = () => {
    setFilters(EMPTY_FILTERS);
  };
  const openDetail = async row => {
    const requestId = ++detailRequest.current;
    try {
      const response = await api.getPrestamoById(row.id);
      if (requestId === detailRequest.current) setDetail(response.data);
    } catch (error) {
      onNotify?.(error.message, 'error');
    }
  };

  const activeCount = rows.filter(row => row.estado === 'Activo').length;
  const appliedFilterCount = [filters.estado, filters.tipo_prestamo_id, filters.fecha_desde, filters.fecha_hasta].filter(Boolean).length;
  const principalTotal = rows.reduce((total, row) => total + Number(row.monto || 0), 0);
  const balanceTotal = rows.reduce((total, row) => total + Number(row.capital_pendiente || 0), 0);

  return <div className="nc-portfolio-query space-y-5">
    <header className="nc-portfolio-query-header">
      <div className="nc-portfolio-query-heading">
        <span className="nc-portfolio-query-icon"><FileSearch size={20} aria-hidden="true" /></span>
        <div>
          <p className="nc-portfolio-query-eyebrow">INFORMES Y BÚSQUEDAS</p>
          <h2>Consultas de préstamos</h2>
          <p>Busca por cliente, documento o contrato; la tabla se actualiza al escribir.</p>
        </div>
      </div>
      <span className="nc-portfolio-query-role">{currentUser?.rol || 'Usuario'} · Solo consulta</span>
    </header>

    <form className="nc-portfolio-query-filters" onSubmit={submit}>
      <div className="nc-portfolio-query-filterbar">
        <div className="nc-portfolio-query-search">
          <label className="nc-portfolio-query-search-label" htmlFor="portfolio-query-search">Cliente o contrato</label>
          <span className="nc-portfolio-query-input"><Search size={16} aria-hidden="true" /><input id="portfolio-query-search" name="search" type="text" value={filters.search} onChange={updateFilter} placeholder="Nombre, documento o número de préstamo" /></span>
        </div>
        <div className="nc-portfolio-query-buttons">
          <button type="submit" className="nc-portfolio-query-submit" disabled={loading}><Search size={15} aria-hidden="true" /> Consultar</button>
          <button type="button" className={`nc-portfolio-query-filter-toggle${showFilters ? ' is-open' : ''}`} onClick={() => setShowFilters(open => !open)} aria-expanded={showFilters}>
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>Filtros{appliedFilterCount ? ` (${appliedFilterCount})` : ''}</span>
          </button>
          <button type="button" className="nc-portfolio-query-clear" onClick={clear} title="Limpiar filtros"><FilterX size={16} aria-hidden="true" /><span>Limpiar</span></button>
        </div>
      </div>
      {showFilters && <div className="nc-portfolio-query-advanced">
        <label>
          <span>Estado</span>
          <select name="estado" value={filters.estado} onChange={updateFilter}>
            {(!isCashier) && <option value="">Todos</option>}
            <option value="Activo">Activo</option>
            {!isCashier && <><option value="Saldado">Saldado</option><option value="Renovado">Renovado</option></>}
          </select>
        </label>
        <label>
          <span>Producto</span>
          <select name="tipo_prestamo_id" value={filters.tipo_prestamo_id} onChange={updateFilter}>
            <option value="">Todos</option>
            {types.map(type => <option key={type.id} value={type.id}>{type.nombre}</option>)}
          </select>
        </label>
        <label>
          <span>Desde</span>
          <input type="date" name="fecha_desde" value={filters.fecha_desde} onChange={updateFilter} />
        </label>
        <label>
          <span>Hasta</span>
          <input type="date" name="fecha_hasta" value={filters.fecha_hasta} onChange={updateFilter} />
        </label>
      </div>}
    </form>

    <section className="nc-portfolio-query-summary" aria-label="Resumen de resultados">
      <article><span>Préstamos encontrados</span><strong>{loading ? '…' : rows.length}</strong><small>Coinciden con los filtros aplicados</small></article>
      <article><span>Contratos activos</span><strong>{loading ? '…' : activeCount}</strong><small>Dentro de los resultados</small></article>
      <article><span>Monto original</span><strong>{loading ? '…' : money(principalTotal)}</strong><small>Suma del principal contratado</small></article>
      <article><span>Capital pendiente</span><strong>{loading ? '…' : money(balanceTotal)}</strong><small>Saldo actual de la selección</small></article>
    </section>

    <section className="nc-portfolio-query-results">
      <div className="nc-portfolio-query-results-heading">
        <div><h3>Resultado de la consulta</h3><p>Selecciona un préstamo para ver su cronograma y condiciones.</p></div>
        <span><CalendarDays size={15} aria-hidden="true" /> {rows.length === 500 ? 'Máximo de 500 resultados' : `${rows.length} resultados`}</span>
      </div>
      <div className="nc-portfolio-query-table-frame">
        <table className="nc-portfolio-query-table">
          <thead><tr><th>Contrato</th><th>Cliente</th><th>Producto</th><th>Apertura</th><th>Monto</th><th>Capital pendiente</th><th>Estado</th><th><span className="sr-only">Detalle</span></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="8" className="nc-portfolio-query-empty">Cargando consulta…</td></tr>
              : rows.length ? rows.map(row => <tr key={row.id} onClick={() => openDetail(row)}>
                <td className="nc-portfolio-query-contract font-mono">{row.numero}</td>
                <td><strong className="nc-person-name">{row.cliente_nombre_completo || `${row.cliente_nombres || ''} ${row.cliente_apellidos || ''}`}</strong><small className="font-mono">{row.cliente_documento}</small></td>
                <td>{row.tipo_prestamo_nombre}<small>{row.tipo_amortizacion_nombre}</small></td>
                <td>{dateLabel(row.fecha_apertura)}</td>
                <td className="nc-portfolio-query-money font-mono">{money(row.monto)}</td>
                <td className="nc-portfolio-query-money font-mono">{money(row.capital_pendiente)}</td>
                <td><span className={loanStatusClass(row.estado)}>{row.estado}</span></td>
                <td><button type="button" className="nc-portfolio-query-eye" onClick={event => { event.stopPropagation(); openDetail(row); }} aria-label={`Consultar ${row.numero}`} title="Ver detalle"><Eye size={16} aria-hidden="true" /></button></td>
              </tr>)
                : <tr><td colSpan="8" className="nc-portfolio-query-empty">No hay préstamos que coincidan con esos filtros.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>

    <Modal isOpen={Boolean(detail)} onClose={() => { detailRequest.current++; setDetail(null); }} title={detail ? `Consulta · ${detail.numero}` : 'Consulta de préstamo'} maxWidth="max-w-5xl">
      {detail && <div className="nc-loan-detail">
        <div className="nc-loan-detail-summary">
          <div className="nc-loan-detail-person"><div><span className="nc-loan-detail-kicker">CLIENTE</span><p>{detail.cliente_nombre_completo || `${detail.cliente_nombres} ${detail.cliente_apellidos}`}</p></div><span className={`nc-loan-detail-status ${detail.estado === 'Activo' ? 'is-active' : 'is-closed'}`}>{detail.estado}</span></div>
          <div className="nc-loan-detail-metrics"><div><span>Monto original</span><strong>{money(detail.monto)}</strong></div><div><span>Capital pendiente</span><strong>{money(detail.capital_pendiente)}</strong></div><div><span>Tasa mensual</span><strong>{detail.tasa}%</strong></div></div>
        </div>
        <section className="nc-loan-installments-section" aria-labelledby="nc-query-installments-title">
          <div className="nc-loan-installments-heading"><h4 id="nc-query-installments-title">Cronograma de cuotas</h4><span>{detail.cuotas?.length || 0} cuotas</span></div>
          <div className="nc-loan-installments-frame"><table className="nc-loan-installments-table"><thead><tr>{['Cuota', 'Vencimiento', 'Valor', 'Balance', 'Estado'].map(value => <th key={value}>{value}</th>)}</tr></thead><tbody>{detail.cuotas?.map(row => <tr key={row.id || row.numero_cuota}><td>{row.numero_cuota}</td><td>{dateLabel(row.fecha_pago)}</td><td>{money(row.valor_cuota)}</td><td>{money(row.balance)}</td><td>{row.estado}</td></tr>)}</tbody></table></div>
        </section>
      </div>}
    </Modal>
  </div>;
}
