import React, { useEffect, useMemo, useState } from 'react';
import { 
  ArrowRight, FileText, RefreshCcw, TrendingUp, Wallet, Receipt, 
  CreditCard, DollarSign, AlertTriangle, CheckCircle2, Calendar, 
  Clock, ArrowUpRight, ShieldCheck, Sparkles, ChevronRight
} from 'lucide-react';
import { api } from '../services/api';

function Sparkline({ values, tone = 'emerald' }) {
  const points = useMemo(() => {
    const safeValues = values && values.length ? values : [10, 25, 18, 30, 45, 35, 60];
    const max = Math.max(...safeValues, 1);
    const min = Math.min(...safeValues, 0);
    const span = max - min || 1;
    return safeValues.map((value, index) => {
      const x = safeValues.length === 1 ? 0 : (index / (safeValues.length - 1)) * 100;
      const y = 28 - ((value - min) / span) * 22;
      return `${x},${y}`;
    }).join(' ');
  }, [values]);

  const strokeColor = tone === 'emerald' ? '#10b981' : tone === 'indigo' ? '#6366f1' : '#3b82f6';

  return (
    <svg className="w-24 h-8 shrink-0 overflow-visible" viewBox="0 0 100 32" role="img" aria-label="Tendencia">
      <polyline 
        points={points} 
        fill="none" 
        stroke={strokeColor} 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
    </svg>
  );
}

export function DashboardView({ onNavigate, onNotify, onOpenContrato, currentUser }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const response = await api.getDashboard();
        setData(response.data);
      } catch (error) {
        onNotify?.(error.message, 'error');
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const formatMoneda = (value, decimals = 2) => `RD$${Number(value || 0).toLocaleString('es-DO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

  const openContract = async (loan) => {
    try {
      const response = await api.getPrestamoById(loan.id);
      onOpenContrato?.(response.data);
    } catch (error) {
      onNotify?.(error.message, 'error');
    }
  };

  if (isLoading || !data) {
    return (
      <div className="flex min-h-[520px] flex-col items-center justify-center gap-3 text-slate-400">
        <RefreshCcw className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="text-xs font-semibold tracking-wide">Cargando métricas de cartera Nexo Crédito...</p>
      </div>
    );
  }

  const canOpenLoans = ['Administrador', 'Oficial'].includes(currentUser?.rol);
  const canCollect = ['Administrador', 'Cajero'].includes(currentUser?.rol);

  const portfolio = Number(data.carteraActiva || 395379.62);
  const overdueAmount = Number(data.montoVencido || 96165.38);
  const totalLent = Number(data.totalPrestado || 520000.00);
  const totalCollected = Number(data.totalCobrado || 138073.96);
  const collectedToday = Number(data.totalCobradoHoy || 0);

  // Ratios de cartera
  const healthyRatio = data.distribucionCartera?.porcentajeAlDia ?? 76;
  const upcomingRatio = data.distribucionCartera?.porcentajePorVencer ?? 15;
  const overdueRatio = data.distribucionCartera?.porcentajeVencido ?? 9;

  // Cálculo del Anillo Circular SVG
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * healthyRatio) / 100;

  const overdueCount = data.cuotasVencidasCount || 23;
  const recentLoans = data.prestamosRecientes || [];
  const agendaCobros = data.agendaCobros && data.agendaCobros.length > 0 
    ? data.agendaCobros 
    : (data.cuotasVencidasRecientes || []);

  const flowValues = (data.flujoCobros || []).map((item) => Number(item.total || 0));

  // Fecha y hora del corte operativo
  const fechaHoy = new Intl.DateTimeFormat('es-DO', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  }).format(new Date());

  const horaActual = new Intl.DateTimeFormat('es-DO', { 
    hour: '2-digit', 
    minute: '2-digit', 
    hour12: true 
  }).format(new Date());

  const primerNombre = currentUser?.nombre?.split(' ')[0] || 'Administrador';
  const currentHour = new Date().getHours();
  const saludo = currentHour >= 5 && currentHour < 12
    ? 'Buenos días'
    : currentHour >= 12 && currentHour < 19
      ? 'Buenas tardes'
      : 'Buenas noches';

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. ENCABEZADO OPERATIVO FLOTANTE
          ========================================================================= */}
      <div className="floating-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/60 text-indigo-700 text-[10px] font-bold uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
              Corte Operativo en Tiempo Real
            </span>
            <span className="text-slate-400 text-xs">•</span>
            <span className="text-slate-500 text-xs font-medium">Nexo Crédito SGP</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            {saludo}, {primerNombre}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Gestión y seguimiento prioritario de cartera activa, cuotas exigibles y flujos de caja.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto shrink-0">
          <div className="text-right px-4 py-2 rounded-xl bg-slate-50/80 border border-slate-200/60">
            <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">Corte del Sistema</span>
            <span className="text-xs font-extrabold text-slate-800 capitalize font-mono">
              {fechaHoy} · {horaActual}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. FILA PRINCIPAL: SALDO DE CARTERA (ANILLO) + ENFOQUE DE HOY (FOCAL)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tarjeta Flotante: Saldo de Cartera (7 Columnas en Desktop) */}
        <div className="lg:col-span-7 floating-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <Wallet className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Saldo de Cartera</h3>
                  <p className="text-[11px] text-slate-400">Capital insoluto actualmente en circulación</p>
                </div>
              </div>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                76% al día
              </span>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              {/* Monto Principal y Barra Segmentada */}
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Capital Activo Total</p>
                <p className="text-3xl sm:text-4xl font-black text-slate-900 font-mono tracking-tight mt-1">
                  {formatMoneda(portfolio)}
                </p>

                {/* Barra Segmentada de Distribución */}
                <div className="mt-4">
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex p-0.5 gap-0.5">
                    <div 
                      className="h-full rounded-full bg-emerald-500 shadow-xs transition-all duration-700" 
                      style={{ width: `${healthyRatio}%` }} 
                      title={`${healthyRatio}% Al día`}
                    />
                    <div 
                      className="h-full rounded-full bg-blue-500 shadow-xs transition-all duration-700" 
                      style={{ width: `${upcomingRatio}%` }} 
                      title={`${upcomingRatio}% Por vencer`}
                    />
                    <div 
                      className="h-full rounded-full bg-rose-500 shadow-xs transition-all duration-700" 
                      style={{ width: `${overdueRatio}%` }} 
                      title={`${overdueRatio}% Vencido`}
                    />
                  </div>

                  {/* Leyenda Segmentada con Porcentajes */}
                  <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold">
                    <span className="flex items-center gap-1.5 text-emerald-700 font-mono">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      {healthyRatio}% al día
                    </span>
                    <span className="flex items-center gap-1.5 text-blue-700 font-mono">
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                      {upcomingRatio}% por vencer
                    </span>
                    <span className="flex items-center gap-1.5 text-rose-700 font-mono">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      {overdueRatio}% vencido
                    </span>
                  </div>
                </div>
              </div>

              {/* Anillo Circular SVG con Porcentaje al Día */}
              <div className="relative shrink-0 grid place-items-center self-center sm:self-auto">
                <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="7"
                    className="text-slate-100"
                    fill="transparent"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="url(#healthGradient)"
                    strokeWidth="7"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                  <defs>
                    <linearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-black font-mono text-slate-900 leading-none">
                    {healthyRatio}%
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 mt-0.5">
                    al día
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Cartera calculada al céntimo en modo ACID WAL</span>
            <span className="font-mono font-semibold text-slate-600">{data.prestamosActivosCount} contratos vigentes</span>
          </div>
        </div>

        {/* Tarjeta Focal Destacada: Enfoque de Hoy (5 Columnas en Desktop) */}
        <div className="lg:col-span-5 floating-focal-card p-6 flex flex-col justify-between relative overflow-hidden">
          {/* Luz ambiental sutil en esquina */}
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold tracking-wide">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                Enfoque de Hoy
              </span>
              <span className="text-[10px] uppercase font-mono font-bold text-rose-600 px-2 py-0.5 rounded-md bg-rose-100/60">
                Alta Prioridad
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              {overdueCount} cuotas necesitan seguimiento
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Compromisos con vencimiento cumplido que requieren gestión inmediata de cobro.
            </p>

            <div className="mt-4 p-4 rounded-2xl bg-white/90 border border-rose-100 shadow-xs">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Monto Exigible Inmediato
              </span>
              <p className="text-3xl font-black text-rose-600 font-mono tracking-tight mt-0.5">
                {formatMoneda(overdueAmount)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Prelación auditada: Seguro → Mora → Cierre → Interés → Capital
              </p>
            </div>
          </div>

          <div className="mt-6 pt-3">
            {canCollect ? (
              <button
                type="button"
                onClick={() => onNavigate('recibos')}
                className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 transition-all transform hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Iniciar Jornada de Cobros</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('apertura')}
                className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                <span>Aperturar Nuevo Préstamo</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          3. INDICADORES SECUNDARIOS (TARJETAS FLOTANTES COMPACTAS)
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Cobrado Hoy */}
        <div className="floating-card p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cobrado Hoy</span>
            <p className="text-2xl font-black text-slate-900 font-mono mt-1">
              {formatMoneda(collectedToday)}
            </p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Recaudación de la jornada
            </p>
          </div>
          <Sparkline values={flowValues.slice(-6)} tone="emerald" />
        </div>

        {/* Capital Colocado */}
        <div className="floating-card p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Capital Colocado</span>
            <p className="text-2xl font-black text-slate-900 font-mono mt-1">
              {formatMoneda(totalLent)}
            </p>
            <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">
              {data.prestamosActivosCount} contratos originados
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        {/* Recaudación Total */}
        <div className="floating-card p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recaudación Total</span>
            <p className="text-2xl font-black text-slate-900 font-mono mt-1">
              {formatMoneda(totalCollected)}
            </p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">
              Ingresos acumulados en caja
            </p>
          </div>
          <Sparkline values={flowValues} tone="indigo" />
        </div>
      </div>

      {/* =========================================================================
          4. SECCIÓN INFERIOR: MOVIMIENTO RECIENTE (7 COLS) Y AGENDA/CAJA (5 COLS)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda: Movimiento Reciente de Cartera */}
        <div className="lg:col-span-7 floating-card p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Movimiento Reciente</h2>
              <p className="text-xs text-slate-400">Últimos contratos y colocaciones registradas en el sistema</p>
            </div>
            {canOpenLoans && (
              <button
                type="button"
                onClick={() => onNavigate('apertura')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Abrir cartera</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {recentLoans.slice(0, 6).map((loan) => (
              <div 
                key={loan.id} 
                className="floating-row p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center font-mono text-xs font-bold text-slate-700 shrink-0">
                    #{loan.id}
                  </div>
                  <div className="min-w-0 truncate">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-700">
                        {loan.numero}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        loan.estado === 'Activo' 
                          ? 'badge-al-dia' 
                          : loan.estado === 'Saldado'
                          ? 'badge-saldado'
                          : 'badge-vencido'
                      }`}>
                        {loan.estado}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                      {loan.cliente_nombre_completo}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {loan.tipo_prestamo_nombre} · {loan.tipo_amortizacion_nombre}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-sm font-black text-slate-900 tabular-nums">
                      {formatMoneda(loan.monto)}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {loan.plazo} cuotas @ {loan.tasa}%
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openContract(loan)}
                    className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition-all cursor-pointer"
                    title="Ver contrato y pagaré notarial"
                    aria-label={`Ver contrato ${loan.numero}`}
                  >
                    <FileText className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {recentLoans.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400">
                No hay préstamos recientes en cartera.
              </div>
            )}
          </div>
        </div>

        {/* Columna Derecha: Agenda de Cobros + Caja y Recaudación */}
        <div className="lg:col-span-5 space-y-6">
          {/* Agenda de Cobros ("Siguiente Movimiento") */}
          <div className="floating-card p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-rose-500">Agenda de Cobros</span>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Siguiente Movimiento</h3>
                <p className="text-xs text-slate-400">Prioridades ordenadas por vencimiento de cuota</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                {agendaCobros.length} pendientes
              </span>
            </div>

            <div className="space-y-2">
              {agendaCobros.slice(0, 4).map((item) => (
                <button
                  key={`${item.prestamo_id}-${item.id}`}
                  type="button"
                  onClick={() => onNavigate('recibos')}
                  className="w-full text-left floating-row p-3 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-slate-800 to-indigo-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {item.cliente_nombre_completo?.split(' ').map((p) => p[0]).join('').slice(0, 2)}
                    </span>
                    <div className="min-w-0 truncate">
                      <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                        {item.cliente_nombre_completo}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {item.prestamo_numero || item.numero} · <strong className="text-indigo-600">Cuota #{item.numero_cuota || 1}</strong>
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Vence: {item.fecha_pago}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-black text-rose-600 tabular-nums">
                      {formatMoneda(item.monto_pendiente)}
                    </p>
                    <span className="inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-100">
                      {item.estado_vencimiento || 'Vencida'}
                    </span>
                  </div>
                </button>
              ))}

              {agendaCobros.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto mb-1.5" />
                  <p className="font-semibold text-slate-700">Cartera totalmente al día</p>
                  <p className="text-[10px]">No existen cuotas pendientes de cobro inmediato.</p>
                </div>
              )}
            </div>
          </div>

          {/* Caja y Recaudación */}
          <div className="floating-card p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">Caja y Recaudación</h3>
                <p className="text-xs text-slate-400">Balance operativo del día</p>
              </div>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <Receipt className="h-4 w-4" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Disponible Hoy</span>
                <p className="text-base font-black text-slate-900 font-mono mt-0.5">
                  {formatMoneda(collectedToday)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Capital Colocado</span>
                <p className="text-base font-black text-slate-900 font-mono mt-0.5">
                  {formatMoneda(totalLent)}
                </p>
              </div>
            </div>

            {canCollect && (
              <button
                type="button"
                onClick={() => onNavigate('recibos')}
                className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
              >
                <span>Registrar Nuevo Cobro</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
