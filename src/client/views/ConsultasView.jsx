import EditButton from '../components/EditButton';
import { useEffect, useState, useCallback, useRef } from 'react';
import RecordTable from '../components/RecordTable';
import { Modal } from '../components/Modal';
import { api } from '../services/api';

const money = value => 'RD$ ' + Number(value || 0).toLocaleString('es-DO',{minimumFractionDigits:2,maximumFractionDigits:2});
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
    <button className="nc-record-button" onClick={()=>open(row)} aria-label={`Ver detalle del préstamo ${row.numero}`}>Detalle</button>
    {['Administrador','Oficial'].includes(role) && <EditButton onClick={()=>onNavigate('clientes',row.cliente_id)} label={'Editar cliente: '+(row.cliente_nombre_completo || row.cliente_nombres || row.cliente_id)} />}
    {row.estado==='Activo' && ['Administrador','Cajero'].includes(role) && <button className="nc-record-button" onClick={()=>onNavigate('recibos',row.id)}>Cobrar</button>}
    {row.estado==='Activo' && ['Administrador','Oficial'].includes(role) && <button className="nc-record-button" onClick={()=>onNavigate('renovacion',row.cliente_id)}>Renovar</button>}
  </div>;
  return <div className="space-y-4"><div className="nc-module-header flex flex-col gap-3 bg-white p-5 rounded-2xl border border-slate-200 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold">{title}</h2><p className="text-sm mt-1">Busque por número, cliente o documento y abra la operación que necesita.</p></div>{headerActions}</div>
    <RecordTable rows={rows} loading={loading} onRefresh={()=>load(query)} onOpen={open} onSearchChange={setQuery} placeholder="Buscar préstamo, cliente o documento" tableClassName="nc-loan-record-table" columns={[
      {header:'Préstamo',accessor:'numero',className:'nc-loan-contract'}, {header:'Cliente',accessor:'cliente_nombre_completo',className:'nc-loan-client'},
      {header:'Documento',accessor:'cliente_documento',className:'nc-loan-document'}, {header:'Monto',render:r=>money(r.monto),className:'nc-loan-amount'},
      {header:'Capital pendiente',render:r=>money(r.capital_pendiente),className:'nc-loan-balance'}, {header:'Estado',accessor:'estado',className:'nc-loan-status'}, {header:'Acciones',render:actions,className:'nc-loan-actions-cell'}
    ]}/>
    <Modal isOpen={Boolean(detail)} onClose={()=>{detailRequest.current++;setDetail(null);}} title={detail ? 'Préstamo '+detail.numero : 'Préstamo'} maxWidth="max-w-5xl">
      {detail && <div className="space-y-5"><p className="font-bold">{detail.cliente_nombre_completo || `${detail.cliente_nombres} ${detail.cliente_apellidos}`}</p>
        <div className="flex flex-wrap gap-5"><span>Monto: {money(detail.monto)}</span><span>Capital pendiente: {money(detail.capital_pendiente)}</span><span>Tasa mensual: {detail.tasa}%</span><span>Estado: {detail.estado}</span></div>
        {actions(detail)}{onOpenContrato && ['Administrador','Oficial'].includes(role) && <button className="nc-record-button" onClick={()=>{setDetail(null);onOpenContrato(detail);}}>Ver contrato</button>}
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Cuota','Vencimiento','Valor','Balance','Estado'].map(t=><th className="p-2 border-b" key={t}>{t}</th>)}</tr></thead><tbody>{detail.cuotas?.map(c=><tr key={c.id || c.numero_cuota}><td className="p-2">{c.numero_cuota}</td><td>{c.fecha_pago}</td><td>{money(c.valor_cuota)}</td><td>{money(c.balance)}</td><td>{c.estado}</td></tr>)}</tbody></table></div>
      </div>}
    </Modal>
  </div>;
}
