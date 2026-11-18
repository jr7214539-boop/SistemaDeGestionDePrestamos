import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Wallet, 
  CreditCard, 
  DollarSign, 
  AlertTriangle, 
  TrendingUp, 
  PlusCircle, 
  ArrowUpRight, 
  RefreshCcw,
  CheckCircle2,
  FileText,
  Receipt
} from 'lucide-react';
import { api } from '../services/api';

export function DashboardView({ onNavigate, onNotify, onOpenContrato, currentUser }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await api.getDashboard();
      setData(res.data);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400 space-y-3">
        <RefreshCcw className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Cargando panel de control...</p>
      </div>
    );
  }

  const canOpenLoans = ['Administrador', 'Oficial'].includes(currentUser?.rol);
  const canCollect = ['Administrador', 'Cajero'].includes(currentUser?.rol);

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl shadow-slate-900/10">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Panel Financiero Principal
          </span>
          <h2 className="text-2xl font-extrabold mt-2 tracking-tight">Sistema de Gestión de Préstamos</h2>
          <p className="text-sm text-slate-300 mt-0.5">Control de clientes, amortizaciones, cobros y renovaciones en tiempo real.</p>
        </div>

        <div className="flex items-center space-x-3">
          {canCollect && (
            <button
              type="button"
              onClick={() => onNavigate('recibos')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold backdrop-blur-xs border border-white/10 transition-all flex items-center space-x-1.5 cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>Registrar Cobro</span>
            </button>
          )}

          {canOpenLoans && (
            <button
              type="button"
              onClick={() => onNavigate('apertura')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30 flex items-center space-x-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Aperturar Préstamo</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cartera Activa */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cartera Activa</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">{formatMoneda(data.carteraActiva)}</p>
          <p className="text-xs text-slate-500 mt-1 flex items-center space-x-1">
            <span className="font-semibold text-indigo-600">{data.prestamosActivosCount}</span>
            <span>préstamos vigentes</span>
          </p>
        </div>

        {/* Total Cobrado */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Recaudación Total</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">{formatMoneda(data.totalCobrado)}</p>
          <p className="text-xs text-slate-500 mt-1 flex items-center space-x-1">
            <span className="font-semibold text-emerald-600">Hoy:</span>
            <span>{formatMoneda(data.totalCobradoHoy || 0)}</span>
          </p>
        </div>

        {/* Préstamos Vigentes */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Préstamos Vigentes</span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">{data.prestamosActivosCount}</p>
          <p className="text-xs text-slate-500 mt-1">
            Total desembolsado: <span className="font-semibold font-mono text-slate-700">{formatMoneda(data.totalPrestado)}</span>
          </p>
        </div>

        {/* Mora Vencida */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cartera en Mora</span>
            <div className={`p-2.5 rounded-xl ${data.cuotasVencidasCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-400'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className={`text-2xl font-extrabold mt-2 font-mono ${data.cuotasVencidasCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {formatMoneda(data.montoVencido)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {data.cuotasVencidasCount > 0 ? (
              <span className="text-rose-600 font-semibold">{data.cuotasVencidasCount} cuota(s) vencida(s)</span>
            ) : (
              <span className="text-emerald-600 font-semibold">Al día (0 vencidas)</span>
            )}
          </p>
        </div>
      </div>

      {/* 2-Column Layout: Recent Loans & Recent Receipts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Loans */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Préstamos Recientes</h3>
            {canOpenLoans && (
              <button
                type="button"
                onClick={() => onNavigate('apertura')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Ver Todos →
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.prestamosRecientes && data.prestamosRecientes.length > 0 ? (
              data.prestamosRecientes.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-slate-900 font-mono">#{p.numero}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.estado === 'Activo' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : p.estado === 'Saldado'
                          ? 'bg-blue-50 text-blue-700'
                          : p.estado === 'Vencido'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-purple-50 text-purple-700'
                      }`}>
                        {p.estado}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 font-medium">{p.cliente_nombre_completo}</p>
                    <p className="text-[10px] text-slate-400">{p.tipo_prestamo_nombre} • {p.tipo_amortizacion_nombre}</p>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-900 font-mono">{formatMoneda(p.monto)}</p>
                      <p className="text-[10px] text-slate-500">{p.plazo} cuotas @ {p.tasa}%</p>
                    </div>
                    {onOpenContrato && (
                      <button
                        type="button"
                        onClick={() => api.getPrestamoById(p.id).then(res => onOpenContrato(res.data))}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer"
                        title="Ver Contrato y Pagaré Notarial"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">No hay préstamos recientes.</p>
            )}
          </div>
        </div>

        {/* Recent Receipts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Últimos Recibos Cobrados</h3>
            {canCollect && (
              <button
                type="button"
                onClick={() => onNavigate('recibos')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Ver Todos →
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.recibosRecientes && data.recibosRecientes.length > 0 ? (
              data.recibosRecientes.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-indigo-700 font-mono">#{r.numero}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 uppercase">
                        {r.tipo_pago?.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 font-medium">{r.cliente_nombre_completo}</p>
                    <p className="text-[10px] text-slate-400">Préstamo: #{r.prestamo_numero}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-emerald-600 font-mono">+{formatMoneda(r.monto_recibido)}</p>
                    <p className="text-[10px] text-slate-500">{new Date(r.fecha).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">No se han registrado cobros recientes.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
