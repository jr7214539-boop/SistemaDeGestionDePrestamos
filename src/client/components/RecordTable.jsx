import { useState } from 'react';

export default function RecordTable({ rows, columns, loading, onRefresh, onOpen, onSearchChange, placeholder = 'Buscar', tableClassName = '' }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const filtered = rows.filter(row => (!status || row.estado === status) && normalize(JSON.stringify(row)).includes(normalize(query)));
  const pages = Math.max(1, Math.ceil(filtered.length / 15));
  const current = Math.min(page, pages - 1);
  return <section className="nc-records bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
    <div className="flex flex-wrap gap-3 items-center">
      <input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);onSearchChange?.(e.target.value);}} className="border border-slate-300 rounded-xl px-3 py-2 flex-1 min-w-48 bg-white text-sm" />
      <select aria-label="Filtrar por estado" value={status} onChange={e=>{setStatus(e.target.value);setPage(0);}} className="border border-slate-300 rounded-xl p-2 bg-white text-sm"><option value="">Todos los estados</option>{[...new Set(rows.map(r=>r.estado).filter(Boolean))].map(state=><option key={state}>{state}</option>)}</select>
      <button className="nc-record-button" disabled={loading} onClick={onRefresh}>Actualizar</button>
    </div>
    <div className="nc-records-table-frame"><table className={`nc-records-table w-full text-left text-sm ${tableClassName}`} aria-label="Listado de registros" aria-busy={loading}>
      <thead><tr>{columns.map(c=><th key={c.header} className={`border-b border-slate-200 p-3 whitespace-nowrap ${c.className || ''}`}>{c.header}</th>)}</tr></thead>
      <tbody>{loading ? <tr><td colSpan={columns.length} className="p-6 text-center">Cargando…</td></tr> : filtered.slice(current*15,current*15+15).map(row=><tr key={row.id} onDoubleClick={()=>onOpen?.(row)} className="border-b border-slate-100">{columns.map(c=><td key={c.header} className={`p-3 ${c.className || ''}`}>{c.render ? c.render(row) : row[c.accessor]}</td>)}</tr>)}
      {!loading && !filtered.length && <tr><td colSpan={columns.length} className="p-8 text-center">{rows.length ? 'No hay resultados para esta búsqueda.' : 'Todavía no hay registros.'}</td></tr>}</tbody>
    </table></div>
    <div className="flex flex-wrap justify-between items-center gap-3 text-sm"><span>{filtered.length} registros{rows.length === 500 && !onSearchChange ? ' · últimos 500 cargados' : ''}</span><div className="flex gap-3 items-center"><button disabled={current===0} onClick={()=>setPage(current-1)} className="nc-record-button">Anterior</button><span>{current+1} / {pages}</span><button disabled={current+1>=pages} onClick={()=>setPage(current+1)} className="nc-record-button">Siguiente</button></div></div>
  </section>;
}
