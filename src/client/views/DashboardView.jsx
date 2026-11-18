import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, CalendarDays, ChevronRight, FileText, HandCoins,
  Receipt, RefreshCcw, Search, WalletCards, ArrowUpRight, TrendingUp,
  Clock, CheckCircle2, ShieldAlert, BadgeDollarSign,
} from 'lucide-react';
import { api } from '../services/api';

const formatMoneda = (value) => new Intl.NumberFormat('es-DO', {
  style: 'currency', currency: 'DOP', minimumFractionDigits: 2,
}).format(Number(value || 0));

const formatFecha = (value) => {
  if (!value) return '—';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(normalized));
};

const estadoClass = (estado = '') => {
  const normalized = estado.toLowerCase();
  if (normalized === 'activo') return 'status-active';
  if (normalized === 'saldado') return 'status-paid';
  if (normalized === 'vencido') return 'status-overdue';
  if (normalized === 'renovado') return 'status-renewed';
  return 'status-neutral';
};

export function DashboardView({ onNavigate, onNotify, onOpenContrato, currentUser }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState('');

  useEffect(() => {
    api.getDashboard()
      .then((res) => setData(res.data))
      .catch((error) => onNotify?.(error.message, 'error'))
      .finally(() => setIsLoading(false));
  }, []);

  const loans = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.prestamosRecientes || []).filter((loan) => {
      const matchesSearch = !term || [loan.numero, loan.cliente_nombre_completo, loan.tipo_prestamo_nombre]
        .some((value) => String(value || '').toLowerCase().includes(term));
      return matchesSearch && (!estado || loan.estado === estado);
    });
  }, [data, search, estado]);

  if (isLoading) {
    return (
      <div className="grid min-h-[55vh] place-items-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-indigo-200 border-t-indigo-600 dark:border-slate-800 dark:border-t-indigo-400" />
          <p className="mt-4 text-xs font-semibold text-slate-400 dark:text-slate-500">Cargando métricas de cartera...</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const canOpenLoans = ['Administrador', 'Oficial'].includes(currentUser?.rol);
  const canCollect = ['Administrador', 'Cajero'].includes(currentUser?.rol);
  const canRenew = ['Administrador', 'Oficial'].includes(currentUser?.rol);
  const canUseCash = ['Administrador', 'Cajero'].includes(currentUser?.rol);

  const kpis = [
    {
      label: 'Cartera Activa',
      value: formatMoneda(data.carteraActiva),
      subtext: 'Saldo de capital en circulación',
      icon: WalletCards,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      label: 'Cobrado Hoy',
      value: formatMoneda(data.totalCobradoHoy),
      subtext: 'Recaudación del día activa',
      icon: Receipt,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Préstamos Vigentes',
      value: String(data.prestamosActivosCount),
      subtext: 'Contratos activos en cartera',
      icon: HandCoins,
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Cartera en Mora',
      value: formatMoneda(data.montoVencido),
      subtext: `${data.cuotasVencidasCount} cuota(s) vencida(s)`,
      icon: AlertTriangle,
      iconBg: data.cuotasVencidasCount > 0
        ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
        : 'bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500',
      isWarning: data.cuotasVencidasCount > 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Tablero Financiero
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supervisión integral de préstamos, cuotas exigibles y flujos de caja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canCollect && (
            <button
              type="button"
              onClick={() => onNavigate('recibos')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <Receipt className="h-4 w-4 text-emerald-600" />
              <span>Registrar Cobro</span>
            </button>
          )}

          {canOpenLoans && (
            <button
              type="button"
              onClick={() => onNavigate('apertura')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition cursor-pointer"
            >
              <HandCoins className="h-4 w-4" />
              <span>Nuevo Préstamo</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span className={`grid h-9 w-9 place-items-center rounded-xl ${kpi.iconBg}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className={`mt-3 text-2xl font-extrabold tracking-tight font-mono ${kpi.isWarning ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                {kpi.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                {kpi.subtext}
              </p>
            </div>
          );
        })}
      </section>

      {/* Main 2-Column Grid */}
      <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(340px,1fr)]">
        {/* Left Column: Recent Loans Table */}
        <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Préstamos Recientes
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Últimos contratos emitidos en cartera
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar contrato o cliente..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                />
              </div>

              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 w-full sm:w-auto"
              >
                <option value="">Todos los Estados</option>
                <option value="Activo">Activos</option>
                <option value="Vencido">Vencidos</option>
                <option value="Saldado">Saldados</option>
                <option value="Renovado">Renovados</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="fintech-table">
              <thead>
                <tr>
                  <th>Contrato</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th className="text-right">Capital Pendiente</th>
                  <th>Próximo Pago</th>
                  <th>Estado</th>
                  <th className="text-center">Contrato</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => (
                  <tr key={loan.id}>
                    <td className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {loan.numero}
                    </td>
                    <td>
                      <span className="block max-w-48 truncate font-semibold text-slate-900 dark:text-white">
                        {loan.cliente_nombre_completo}
                      </span>
                      <span className="block text-[10px] text-slate-400 font-mono">
                        {loan.cliente_documento}
                      </span>
                    </td>
                    <td className="text-slate-600 dark:text-slate-300">
                      {loan.tipo_prestamo_nombre}
                    </td>
                    <td className="text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatMoneda(loan.capital_pendiente)}
                    </td>
                    <td className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {formatFecha(loan.proxima_fecha_pago)}
                    </td>
                    <td>
                      <span className={`status-badge ${estadoClass(loan.estado)}`}>
                        {loan.estado}
                      </span>
                    </td>
                    <td className="text-center">
                      {onOpenContrato && (
                        <button
                          type="button"
                          onClick={() => api.getPrestamoById(loan.id).then((res) => onOpenContrato(res.data))}
                          className="grid h-7 w-7 place-items-center mx-auto rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition cursor-pointer"
                          title="Ver documento de contrato"
                          aria-label={`Ver contrato ${loan.numero}`}
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {loans.length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                      No se encontraron préstamos que coincidan con los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800 text-right text-[11px] text-slate-400 dark:text-slate-500">
            Mostrando {loans.length} de {(data.prestamosRecientes || []).length} contratos
          </div>
        </div>

        {/* Right Column: Exception Trays & Collection Activity */}
        <div className="space-y-6">
          {/* Delinquency Tray */}
          <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Cuotas en Mora
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                data.cuotasVencidasCount > 0 ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}>
                {data.cuotasVencidasCount} Vencida(s)
              </span>
            </div>

            <div className="p-4">
              {data.cuotasVencidasCount > 0 ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/40">
                    <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                      Total Exigible en Atraso:
                    </p>
                    <p className="mt-1 text-xl font-black font-mono text-rose-700 dark:text-rose-300">
                      {formatMoneda(data.montoVencido)}
                    </p>
                    <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                      Requiere gestión de cobranza prioritaria.
                    </p>
                  </div>

                  {canCollect && (
                    <button
                      type="button"
                      onClick={() => onNavigate('recibos')}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span>Cobrar Cuotas Vencidas</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                  <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500 mb-2 opacity-80" />
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Cartera al Día</p>
                  <p className="text-[11px] mt-0.5">No hay cuotas vencidas pendientes en este momento.</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Cash Receipts Activity */}
          <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <BadgeDollarSign className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Cobros Recientes
                </h3>
              </div>
              {canCollect && (
                <button
                  type="button"
                  onClick={() => onNavigate('recibos')}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
                >
                  Ver todos
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data.recibosRecientes || []).map((item) => (
                <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.cliente_nombre_completo}
                    </p>
                    <p className="text-[10px] text-slate-400 capitalize">
                      {formatFecha(item.fecha)} · {item.tipo_pago?.replace('_', ' ')}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      + {formatMoneda(item.monto_recibido)}
                    </p>
                    <span className="text-[10px] text-slate-400 font-mono">
                      #{item.numero_recibo}
                    </span>
                  </div>
                </div>
              ))}
              {(data.recibosRecientes || []).length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                  No hay recibos registrados hoy.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
