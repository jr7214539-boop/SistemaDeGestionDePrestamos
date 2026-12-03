import EditButton from '../components/EditButton';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Eye, CircleDollarSign, RefreshCw } from 'lucide-react';
import RecordTable from '../components/RecordTable';
import { Modal } from '../components/Modal';
import { api } from '../services/api';

const money = value => 'RD$ ' + Number(value || 0).toLocaleString('es-DO',{minimumFractionDigits:2,maximumFractionDigits:2});
const loanStatusClass = status => status === 'Activo' ? 'badge-al-dia'
  : status === 'Saldado' ? 'badge-saldado'
    : status === 'Renovado' ? 'badge-por-vencer' : 'badge-vencido';
export default function ConsultasView({ currentUser, onNotify, onNavigate, onOpenContrato, title='Consulta de préstamos', refreshKey=0, headerActions = null }) {
  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(true);
  const [detail,setDetail] = useState(null);
  const [query,setQuery] = useState('');
  const listRequest = useRef(0);
  const detailRequest = useRef(0);
  const load = useCallback(async(search=query)=>{
    const id=++listRequest.current;
    setLoading(true);
    try { const res=await api.getPrestamos({limit:500,search});if(id===listRequest.current)setRows(res.data || []); }
    catch(error){onNotify?.(error.message,'error');}
    finally{if(id===listRequest.current)setLoading(false);}
  },[onNotify,query]);
  useEffect(()=>{const timer=setTimeout(()=>load(query),250);return()=>clearTimeout(timer);},[load,query,refreshKey]);
  const open = async row => {
    const id=++detailRequest.current;
    try {const res=await api.getPrestamoById(row.id);if(id===detailRequest.current)setDetail(res.data);}
    catch(error){onNotify?.(error.message,'error');}
  };
  const role=currentUser?.rol || 'Oficial';
  const actions=row=><div className="nc-loan-actions">
    <button type="button" className="nc-loan-icon-action" onClick={()=>open(row)} title="Ver detalle" aria-label={`Ver detalle del préstamo ${row.numero}`}><Eye size={16} aria-hidden="true" /></button>
    {['Administrador','Oficial'].includes(role) && <EditButton onClick={()=>onNavigate('clientes',row.cliente_id)} label={'Editar cliente: '+(row.cliente_nombre_completo || row.cliente_nombres || row.cliente_id)} />}
    {row.estado==='Activo' && ['Administrador','Cajero'].includes(role) && <button type="button" className="nc-loan-icon-action is-primary" onClick={()=>onNavigate('recibos',row.id)} title="Cobrar" aria-label={`Cobrar préstamo ${row.numero}`}><CircleDollarSign size={16} aria-hidden="true" /></button>}
    {row.estado==='Activo' && ['Administrador','Oficial'].includes(role) && <button type="button" className="nc-loan-icon-action" onClick={()=>onNavigate('renovacion',row.cliente_id)} title="Renovar" aria-label={`Renovar préstamo ${row.numero}`}><RefreshCw size={16} aria-hidden="true" /></button>}
  </div>;
  return <div className="space-y-4"><div className="nc-module-header flex flex-col gap-3 bg-white p-5 rounded-2xl border border-slate-200 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold">{title}</h2><p className="text-sm mt-1">Busque por número, cliente o documento y abra la operación que necesita.</p></div>{headerActions}</div>
    <RecordTable rows={rows} loading={loading} onRefresh={()=>load(query)} onOpen={open} onSearchChange={setQuery} placeholder="Buscar préstamo, cliente o documento" tableClassName="nc-loan-record-table" columns={[
      {header:'Préstamo',accessor:'numero',className:'nc-loan-contract font-mono'},
      {header:'Cliente',render:r=><strong className="nc-person-name">{r.cliente_nombre_completo}</strong>,className:'nc-loan-client'},
      {header:'Documento',accessor:'cliente_documento',className:'nc-loan-document font-mono'},
      {header:'Monto',render:r=><strong className="font-mono">{money(r.monto)}</strong>,className:'nc-loan-amount'},
      {header:'Capital pendiente',render:r=><span className="font-mono">{money(r.capital_pendiente)}</span>,className:'nc-loan-balance'},
      {header:'Estado',render:r=><span className={loanStatusClass(r.estado)}>{r.estado}</span>,className:'nc-loan-status'},
      {header:'Acciones',render:actions,className:'nc-loan-actions-cell'}
    ]}/>
    <Modal isOpen={Boolean(detail)} onClose={()=>{detailRequest.current++;setDetail(null);}} title={detail ? 'Préstamo '+detail.numero : 'Préstamo'} maxWidth="max-w-5xl">
      {detail && <div className="nc-loan-detail">
        <div className="nc-loan-detail-summary">
          <div className="nc-loan-detail-person">
            <div>
              <span className="nc-loan-detail-kicker">CLIENTE</span>
              <p>{detail.cliente_nombre_completo || `${detail.cliente_nombres} ${detail.cliente_apellidos}`}</p>
            </div>
            <span className={`nc-loan-detail-status ${detail.estado === 'Activo' ? 'is-active' : 'is-closed'}`}>{detail.estado}</span>
          </div>
          <div className="nc-loan-detail-metrics">
            <div><span>Monto original</span><strong>{money(detail.monto)}</strong></div>
            <div><span>Capital pendiente</span><strong>{money(detail.capital_pendiente)}</strong></div>
            <div><span>Tasa mensual</span><strong>{detail.tasa}%</strong></div>
          </div>
        </div>

        <div className="nc-loan-detail-toolbar" aria-label="Acciones del préstamo">
          {['Administrador','Oficial'].includes(role) && <EditButton onClick={()=>onNavigate('clientes',detail.cliente_id)} label={'Editar cliente: '+(detail.cliente_nombre_completo || detail.cliente_nombres || detail.cliente_id)} />}
          {detail.estado==='Activo' && ['Administrador','Cajero'].includes(role) && <button className="nc-loan-action nc-loan-action--primary" onClick={()=>onNavigate('recibos',detail.id)}>Cobrar</button>}
          {detail.estado==='Activo' && ['Administrador','Oficial'].includes(role) && <button className="nc-loan-action nc-loan-action--secondary" onClick={()=>onNavigate('renovacion',detail.cliente_id)}>Renovar</button>}
          {onOpenContrato && ['Administrador','Oficial'].includes(role) && <button className="nc-loan-action nc-loan-action--detail" onClick={()=>{setDetail(null);onOpenContrato(detail);}}>Ver contrato</button>}
        </div>

        <section className="nc-loan-installments-section" aria-labelledby="nc-loan-installments-title">
          <div className="nc-loan-installments-heading">
            <h4 id="nc-loan-installments-title">Cronograma de cuotas</h4>
            <span>{detail.cuotas?.length || 0} cuotas</span>
          </div>
          <div className="nc-loan-installments-frame">
            <table className="nc-loan-installments-table">
              <thead><tr>{['Cuota','Vencimiento','Valor','Balance','Estado'].map(t=><th key={t}>{t}</th>)}</tr></thead>
              <tbody>{detail.cuotas?.map(c=>{
                const estado = String(c.estado || 'Pendiente');
                const estadoClass = /pagad|saldad/i.test(estado) ? 'is-paid' : /vencid/i.test(estado) ? 'is-overdue' : 'is-pending';
                return <tr key={c.id || c.numero_cuota}>
                  <td>{c.numero_cuota}</td><td>{c.fecha_pago}</td><td>{money(c.valor_cuota)}</td><td>{money(c.balance)}</td>
                  <td><span className={`nc-installment-status ${estadoClass}`}>{estado}</span></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        </section>
      </div>}
    </Modal>
  </div>;
}
