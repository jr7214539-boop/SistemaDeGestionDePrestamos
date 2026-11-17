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
  FileText
} from 'lucide-react';
import { api } from '../services/api';

export function DashboardView({ onNavigate, onNotify, onOpenContrato }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);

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

  const handleResetSeed = async () => {
    if (!window.confirm('¿Desea restablecer la base de datos a los datos semilla iniciales de prueba?')) return;
    setIsSeeding(true);
    try {
      const res = await api.seedDatabase();
      if (onNotify) onNotify(res.message, 'success');
      loadData();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsSeeding(false);
    }
  };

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
          <button
            type="button"
            onClick={handleResetSeed}
            disabled={isSeeding}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold backdrop-blur-xs border border-white/10 transition-all flex items-center space-x-2"
            title="Restaura clientes y préstamos de prueba"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
            <span>{isSeeding ? 'Restableciendo...' : 'Restablecer Datos Semilla'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('apertura')}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold transition-all shadow-lg shadow-indigo-600/30 flex items-center space-x-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Aperturar Préstamo</span>
          </button>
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
          <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center space-x-0.5">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Ingresos percibidos</span>
          </p>
        </div>

        {/* Total Desembolsado */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Prestado</span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">{formatMoneda(data.totalPrestado)}</p>
          <p className="text-xs text-slate-500 mt-1">Capital total desembolsado</p>
        </div>

        {/* Mora / Cuotas Vencidas */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cuotas Vencidas</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-600 mt-2 font-mono">{data.cuotasVencidasCount}</p>
          <p className="text-xs text-slate-500 mt-1">
            Monto exigible: <span className="font-semibold text-slate-800">{formatMoneda(data.montoVencido)}</span>
          </p>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('clientes')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all text-left group flex items-start justify-between"
        >
          <div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600 text-slate-600 flex items-center justify-center transition-colors">
              <Users className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 mt-3">Registro de Clientes</h4>
            <p className="text-xs text-slate-500 mt-0.5">Captura garantes, teléfonos y laborales</p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('apertura')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all text-left group flex items-start justify-between"
        >
          <div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600 text-slate-600 flex items-center justify-center transition-colors">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 mt-3">Apertura de Préstamos</h4>
            <p className="text-xs text-slate-500 mt-0.5">Simulación, amortización y desembolso</p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('recibos')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all text-left group flex items-start justify-between"
        >
          <div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600 text-slate-600 flex items-center justify-center transition-colors">
              <DollarSign className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 mt-3">Recibo de Ingresos</h4>
            <p className="text-xs text-slate-500 mt-0.5">Cobro de cuotas, abono a capital y mora</p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('renovacion')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all text-left group flex items-start justify-between"
        >
          <div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600 text-slate-600 flex items-center justify-center transition-colors">
              <RefreshCcw className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 mt-3">Renovación de Préstamos</h4>
            <p className="text-xs text-slate-500 mt-0.5">Unificación y apertura en una transacción</p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>

      {/* Two Column Layout: Recent Loans & Recent Receipts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Loans */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Préstamos Recientes</h3>
            <button
              type="button"
              onClick={() => onNavigate('apertura')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Ver Todos →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {data.prestamosRecientes && data.prestamosRecientes.length > 0 ? (
              data.prestamosRecientes.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-slate-900">#{p.numero}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.estado === 'Activo' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : p.estado === 'Saldado'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-purple-50 text-purple-700'
                      }`}>
                        {p.estado}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{p.cliente_nombre_completo}</p>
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
            <button
              type="button"
              onClick={() => onNavigate('recibos')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Ver Todos →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {data.recibosRecientes && data.recibosRecientes.length > 0 ? (
              data.recibosRecientes.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-indigo-700">#{r.numero}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 uppercase">
                        {r.tipo_pago}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{r.cliente_nombre_completo}</p>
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
