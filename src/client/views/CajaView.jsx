import ValidatedField from '../components/ValidatedField';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { todayISO } from '../../shared/fieldValidation.js';
import { 
  BadgeDollarSign, 
  Calendar, 
  User, 
  Printer, 
  RefreshCw, 
  CheckCircle2, 
  DollarSign, 
  CreditCard,
  Building,
  Layers,
  ArrowDownRight
} from 'lucide-react';
import { api } from '../services/api';
import NexoLogo from '../components/NexoLogo';

const INSTITUCION = import.meta.env.VITE_CREDITOR_NOMBRE?.trim() || 'Nexo Crédito';

export const CajaView = ({ onNotify }) => {
  const [fecha, setFecha] = useState(todayISO);
  const requestSequence = useRef(0);
  const [usuarioFiltro, setUsuarioFiltro] = useState('');
  const [usuariosLista, setUsuariosLista] = useState([]);
  const [arqueoData, setArqueoData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Cargar usuarios para el filtro
  useEffect(() => {
    api.getUsuarios().then(res => {
      setUsuariosLista(res.data || []);
    }).catch(() => {});
  }, []);

  const loadArqueo = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setIsLoading(true);
    try {
      const res = await api.getArqueoCaja({ fecha, usuario: usuarioFiltro });
      if (sequence === requestSequence.current) setArqueoData(res.data);
    } catch (err) {
      if (sequence === requestSequence.current && onNotify) onNotify(err.message, 'error');
    } finally {
      if (sequence === requestSequence.current) setIsLoading(false);
    }
  }, [fecha, usuarioFiltro, onNotify]);

  useEffect(() => {
    loadArqueo();
  }, [loadArqueo]);

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handlePrint = () => {
    const limpiar = () => document.body.classList.remove('printing-cash-closing');
    document.body.classList.add('printing-cash-closing');
    window.addEventListener('afterprint', limpiar, { once: true });
    try { window.print(); } catch (error) { limpiar(); throw error; }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="nc-module-header nc-caja-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs print:hidden">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <BadgeDollarSign className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Arqueo y Cierre de Caja</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Control de recaudaciones diarias, arqueo por método de pago y cuadre contable.
          </p>
        </div>

        <div className="nc-caja-filters flex items-center space-x-3">
          {/* Fecha Picker */}
          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <ValidatedField rule="date"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
            />
          </div>

          {/* Usuario Filter */}
          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <User className="w-4 h-4 text-slate-400" />
            <ValidatedField rule="select" as="select"
              value={usuarioFiltro}
              onChange={(e) => setUsuarioFiltro(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="">Todos los Cajeros</option>
              {usuariosLista.map(u => (
                <option key={u.id} value={u.usuario}>{u.nombre} ({u.usuario})</option>
              ))}
            </ValidatedField>
          </div>

          <button
            type="button"
            onClick={loadArqueo}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-all cursor-pointer"
            title="Refrescar"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-emerald-400" />
            <span>Imprimir Cuadre</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {arqueoData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Recaudado</span>
              <DollarSign className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-slate-900 font-mono">
              {formatMoneda(arqueoData.totalRecaudado)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {arqueoData.cantidadRecibos} transacciones cobradas
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Efectivo en Caja</span>
              <BadgeDollarSign className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-emerald-600 font-mono">
              {formatMoneda(arqueoData.porMetodoPago.Efectivo)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Físico disponible para depósito
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Transferencias</span>
              <Building className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-emerald-600 font-mono">
              {formatMoneda(arqueoData.porMetodoPago.Transferencia)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Depósitos bancarios validados
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Mora Cobrada</span>
              <ArrowDownRight className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-2xl font-black text-amber-600 font-mono">
              {formatMoneda(arqueoData.desgloseContable.totalMora)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Recargos e indemnizaciones
            </p>
          </div>
        </div>
      )}

      {/* Printable Sheet View */}
      {arqueoData && (
        <div className="nc-cash-closing-document bg-white rounded-2xl border border-slate-200 shadow-xs p-6 print:border-none print:shadow-none print:p-0">
          {/* Header en Impresión */}
          <div className="nc-cash-document-header border-b border-slate-200 pb-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="nc-cash-document-brand flex items-center gap-3">
                <NexoLogo size={42} />
                <div>
                  <strong>{INSTITUCION}</strong>
                  <span>Gestión financiera y de cartera</span>
                </div>
              </div>
              <div className="nc-cash-document-title">
                <h3 className="text-lg font-black text-slate-900">HOJA DE CIERRE Y ARQUEO DE CAJA</h3>
                <p className="text-xs text-slate-500">Resumen diario de recaudación</p>
              </div>
              <div className="nc-cash-document-reference text-right text-xs text-slate-600">
                <p><span className="font-semibold">Fecha de Cuadre:</span> {arqueoData.fecha}</p>
                <p><span className="font-semibold">Cajero / Filtro:</span> {arqueoData.usuarioFiltro}</p>
              </div>
            </div>
          </div>

          {/* Desglose Contable */}
          <div className="nc-cash-summary-grid grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="nc-cash-summary-card p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Desglose por Concepto Contable
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Recuperación de Capital:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalCapital)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Intereses Cobrados:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalInteres)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Seguros Cobrados:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalSeguro)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Mora y Recargos:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalMora)}</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-sm bg-slate-100 px-2 rounded-lg">
                  <span className="text-slate-900">Total Recaudado:</span>
                  <span className="font-mono text-emerald-700">{formatMoneda(arqueoData.totalRecaudado)}</span>
                </div>
              </div>
            </div>

            <div className="nc-cash-summary-card p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Arqueo por Canal / Método de Pago
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Efectivo (Billetes y Monedas):</span>
                  <span className="font-mono font-bold text-emerald-600">{formatMoneda(arqueoData.porMetodoPago.Efectivo)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Transferencias Bancarias:</span>
                  <span className="font-mono font-bold text-emerald-600">{formatMoneda(arqueoData.porMetodoPago.Transferencia)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Cheques:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.porMetodoPago.Cheque)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Tarjetas de Débito/Crédito:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.porMetodoPago.Tarjeta)}</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-sm bg-slate-100 px-2 rounded-lg">
                  <span className="text-slate-900">Total Arqueado:</span>
                  <span className="font-mono text-emerald-700">{formatMoneda(arqueoData.totalRecaudado)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabla de Recibos Emitidos */}
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            Detalle de Recibos del Período ({arqueoData.recibos.length})
          </h4>
          <div className="nc-cash-table-wrap overflow-x-auto rounded-xl border border-slate-200 mb-6">
            <table className="nc-cash-receipts-table w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Recibo</th>
                  <th className="py-2.5 px-3">Cliente</th>
                  <th className="py-2.5 px-3">Préstamo</th>
                  <th className="py-2.5 px-3">Tipo Pago</th>
                  <th className="py-2.5 px-3">Método</th>
                  <th className="py-2.5 px-3 text-right">Monto</th>
                  <th className="py-2.5 px-3 text-center">Cobrador</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {arqueoData.recibos.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900">{r.numero}</td>
                    <td className="py-2 px-3">
                      <span className="font-semibold text-slate-800">{r.cliente_nombre_completo}</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{r.prestamo_numero}</td>
                    <td className="py-2 px-3">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {r.tipo_pago.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-700">{r.metodo_pago}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                      {formatMoneda(r.monto_recibido)}
                    </td>
                    <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-500">
                      {r.usuario_creacion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Firmas de Arqueo */}
          <div className="nc-cash-signatures grid grid-cols-2 gap-12 mt-12 pt-6 border-t border-slate-200 text-center text-xs">
            <div>
              <div className="border-t border-slate-400 w-48 mx-auto mb-1.5"></div>
              <p className="font-bold text-slate-900">Firma del Cajero(a)</p>
              <p className="text-[11px] text-slate-500">{arqueoData.usuarioFiltro}</p>
            </div>
            <div>
              <div className="border-t border-slate-400 w-48 mx-auto mb-1.5"></div>
              <p className="font-bold text-slate-900">Firma del Supervisor / Auditor</p>
              <p className="text-[11px] text-slate-500">Administración General</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
