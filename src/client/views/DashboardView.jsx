import { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, RefreshCcw,
} from 'lucide-react';
import { api } from '../services/api';
import SgpIcon from '../components/SgpIcon';

const KPI_TONES = {
  green: 'is-green',
  rose: 'is-rose',
  amber: 'is-amber',
  slate: 'is-slate',
};

function KpiCard({ label, value, detail, tone = 'slate' }) {
  return (
    <article className={`nc-kpi-card ${KPI_TONES[tone] || KPI_TONES.slate}`}>
      <div className="nc-kpi-content">
        <div className="nc-kpi-card-head">
          <span>{label}</span>
        </div>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function loanStatusClass(status) {
  if (status === 'Activo') return 'badge-al-dia';
  if (status === 'Saldado') return 'badge-saldado';
  if (status === 'Renovado') return 'badge-por-vencer';
  return 'badge-vencido';
}

function dueStatusClass(status) {
  if (status === 'Vencida') return 'badge-vencido';
  if (status === 'Por Vencer') return 'badge-por-vencer';
  return 'badge-al-dia';
}

export function DashboardView({ onNavigate, onNotify, onOpenContrato, currentUser }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadData = useCallback(async (notifyResult = false) => {
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await api.getDashboard();
      setData(response.data);
      if (notifyResult) onNotify?.('Los indicadores de cartera fueron actualizados.', 'query');
    } catch (error) {
      const message = error.message || 'No fue posible cargar la información del dashboard.';
      setData(null);
      setLoadError(message);
      onNotify?.(message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    // Consulta inicial del resumen al montar el dashboard.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const formatMoneda = (value, decimals = 2) => `RD$${Number(value ?? 0).toLocaleString('es-DO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

  const formatFecha = (value) => {
    if (!value) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: 'short', year: 'numeric' })
      .format(new Date(`${value}T12:00:00`));
  };

  const openContract = async (loan) => {
    try {
      const response = await api.getPrestamoById(loan.id);
      onOpenContrato?.(response.data);
      onNotify?.(`Contrato #${loan.numero} consultado correctamente.`, 'query');
    } catch (error) {
      onNotify?.(error.message, 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="nc-dashboard-state">
        <RefreshCcw className="animate-spin" />
        <p>Cargando información de cartera…</p>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="nc-dashboard-state is-error">
        <AlertTriangle />
        <h2>No se pudo cargar el resumen</h2>
        <p>{loadError || 'El servidor no devolvió información del dashboard.'}</p>
        <button type="button" onClick={() => loadData(true)}><RefreshCcw /> Reintentar</button>
      </div>
    );
  }

  const canOpenLoans = ['Administrador', 'Oficial'].includes(currentUser?.rol);
  const canCollect = ['Administrador', 'Cajero'].includes(currentUser?.rol);
  const portfolio = Number(data.carteraActiva ?? 0);
  const overdueAmount = Number(data.montoVencido ?? 0);
  const totalLent = Number(data.totalPrestado ?? 0);
  const totalCollected = Number(data.totalCobrado ?? 0);
  const collectedToday = Number(data.totalCobradoHoy ?? 0);
  const healthyRatio = Number(data.distribucionCartera?.porcentajeAlDia ?? 0);
  const upcomingRatio = Number(data.distribucionCartera?.porcentajePorVencer ?? 0);
  const overdueRatio = Number(data.distribucionCartera?.porcentajeVencido ?? 0);
  const overdueCount = Number(data.cuotasVencidasCount ?? 0);
  const recentLoans = data.prestamosRecientes || [];
  const agendaCobros = data.agendaCobros?.length ? data.agendaCobros : (data.cuotasVencidasRecientes || []);
  const fechaCorteDate = data.fechaCorte ? new Date(`${data.fechaCorte}T12:00:00`) : null;
  const fechaCorte = fechaCorteDate
    ? new Intl.DateTimeFormat('es-DO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(fechaCorteDate)
    : 'Fecha no disponible';
  const primerNombre = currentUser?.nombre?.split(' ')[0] || 'Usuario';
  const currentHour = new Date().getHours();
  const saludo = currentHour < 12 ? 'Buenos días' : currentHour < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="nc-dashboard">
      <header className="nc-dashboard-header">
        <div>
          <span className="nc-dashboard-eyebrow">Resumen operativo</span>
          <h1>{saludo}, {primerNombre}</h1>
          <p>Situación de cartera y prioridades de trabajo al {fechaCorte}.</p>
        </div>
        <div className="nc-dashboard-header-actions">
          <div>
            <span>Última consulta</span>
            <strong>{data.horaCorte || 'Hora no disponible'}</strong>
          </div>
          <button type="button" onClick={() => loadData(true)} aria-label="Actualizar resumen de cartera">
            <RefreshCcw /> Actualizar
          </button>
        </div>
      </header>

      <section className="nc-kpi-grid" aria-label="Indicadores principales">
        <KpiCard
          label="Cartera activa"
          value={formatMoneda(portfolio)}
          detail={`${data.prestamosActivosCount ?? 0} contratos vigentes`}
          tone="green"
        />
        <KpiCard
          label="Monto vencido"
          value={formatMoneda(overdueAmount)}
          detail={`${overdueCount} cuotas requieren seguimiento`}
          tone={overdueCount > 0 ? 'rose' : 'green'}
        />
        <KpiCard
          label="Cobrado hoy"
          value={formatMoneda(collectedToday)}
          detail="Recaudación de la jornada"
          tone="amber"
        />
        <KpiCard
          label="Recaudación total"
          value={formatMoneda(totalCollected)}
          detail="Ingresos acumulados registrados"
          tone="slate"
        />
      </section>

      <section className="nc-dashboard-content-grid">
        <div className="nc-dashboard-main-column">
          <article className="nc-panel nc-work-queue">
          <header className="nc-panel-header">
            <div className="nc-panel-title-row">
              <span className="nc-panel-title-icon"><SgpIcon name="overdue" /></span>
              <div>
                <span className="nc-panel-kicker">Gestión prioritaria</span>
                <h2>Agenda de cobros</h2>
                <p>Cuotas ordenadas por prioridad de gestión.</p>
              </div>
            </div>
            <span className={`nc-count-badge ${overdueCount > 0 ? 'is-danger' : 'is-success'}`}>
              {overdueCount > 0 ? `${overdueCount} vencidas` : 'Sin vencimientos'}
            </span>
          </header>

          <div className="nc-table-wrap">
            <table className="nc-data-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Contrato</th>
                  <th>Vencimiento</th>
                  <th>Estado</th>
                  <th className="is-numeric">Pendiente</th>
                  <th aria-label="Acción" />
                </tr>
              </thead>
              <tbody>
                {agendaCobros.slice(0, 6).map((item) => (
                  <tr key={`${item.prestamo_id}-${item.id}`}>
                    <td><strong className="nc-person-name">{item.cliente_nombre_completo}</strong></td>
                    <td><code>{item.prestamo_numero || item.numero}</code></td>
                    <td>{formatFecha(item.fecha_pago)}</td>
                    <td><span className={dueStatusClass(item.estado_vencimiento || 'Vencida')}>{item.estado_vencimiento || 'Vencida'}</span></td>
                    <td className="is-numeric"><strong>{formatMoneda(item.monto_pendiente)}</strong></td>
                    <td>
                      {canCollect && (
                        <button type="button" className="nc-row-action" onClick={() => onNavigate('recibos', item.prestamo_id)} aria-label={`Registrar cobro de ${item.cliente_nombre_completo}`}>
                          <ChevronRight />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {agendaCobros.length === 0 && (
            <div className="nc-empty-state">
              <CheckCircle2 />
              <strong>Cartera al día</strong>
              <span>No existen cuotas pendientes de cobro inmediato.</span>
            </div>
          )}
          </article>

          <article className="nc-panel nc-recent-loans">
          <header className="nc-panel-header">
            <div className="nc-panel-title-row">
              <span className="nc-panel-title-icon"><SgpIcon name="loans" /></span>
              <div>
                <span className="nc-panel-kicker">Actividad reciente</span>
                <h2>Préstamos registrados</h2>
                <p>Contratos más recientes de la cartera.</p>
              </div>
            </div>
            {canOpenLoans && <button type="button" className="nc-panel-link" onClick={() => onNavigate('apertura')}>Abrir cartera <ChevronRight /></button>}
          </header>

          <div className="nc-table-wrap">
            <table className="nc-data-table">
              <colgroup>
                <col className="nc-loan-col-contract" />
                <col className="nc-loan-col-client" />
                <col className="nc-loan-col-product" />
                <col className="nc-loan-col-amount" />
                <col className="nc-loan-col-status" />
                <col className="nc-loan-col-action" />
              </colgroup>
              <thead>
                <tr>
                  <th>Contrato</th>
                  <th>Cliente</th>
                  <th>Producto</th>
                  <th className="is-numeric nc-loan-amount">Monto original</th>
                  <th>Estado</th>
                  <th aria-label="Documento" />
                </tr>
              </thead>
              <tbody>
                {recentLoans.slice(0, 6).map((loan) => (
                  <tr key={loan.id}>
                    <td><code>{loan.numero}</code></td>
                    <td><strong className="nc-person-name">{loan.cliente_nombre_completo}</strong></td>
                    <td>{loan.tipo_prestamo_nombre}<small>{loan.tipo_amortizacion_nombre}</small></td>
                    <td className="is-numeric nc-loan-amount"><strong>{formatMoneda(loan.monto)}</strong></td>
                    <td><span className={loanStatusClass(loan.estado)}>{loan.estado}</span></td>
                    <td><button type="button" className="nc-row-action" onClick={() => openContract(loan)} aria-label={`Ver contrato ${loan.numero}`}><SgpIcon name="loans" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {recentLoans.length === 0 && <div className="nc-empty-state"><SgpIcon name="loans" /><strong>Sin préstamos registrados</strong></div>}
          </article>
        </div>

        <div className="nc-dashboard-side-column">
          <aside className="nc-panel nc-portfolio-panel">
            <header className="nc-panel-header">
              <div>
                <span className="nc-panel-kicker">Calidad de cartera</span>
                <h2>Calidad de cartera</h2>
                <p>Distribución calculada sobre capital pendiente.</p>
              </div>
            </header>

            <div className="nc-portfolio-visual">
              <div
                className="nc-portfolio-donut"
                role="img"
                aria-label={`${healthyRatio}% de la cartera al día, ${upcomingRatio}% por vencer y ${overdueRatio}% vencida`}
                style={{
                  background: `conic-gradient(#1b8a6b 0 ${healthyRatio}%, #c47b16 ${healthyRatio}% ${healthyRatio + upcomingRatio}%, #ca3d57 ${healthyRatio + upcomingRatio}% 100%)`,
                }}
              >
                <div><strong>{healthyRatio}%</strong><span>al día</span></div>
              </div>
              <div className="nc-portfolio-legend">
                <div><span className="is-current" /><p>Al día<strong>{healthyRatio}%</strong></p></div>
                <div><span className="is-upcoming" /><p>Por vencer<strong>{upcomingRatio}%</strong></p></div>
                <div><span className="is-overdue" /><p>Vencido<strong>{overdueRatio}%</strong></p></div>
              </div>
            </div>
            <div className="nc-portfolio-total">
              <span>Capital pendiente</span>
              <strong>{formatMoneda(portfolio)}</strong>
            </div>

            <div className="nc-quick-actions">
              {canCollect && <button type="button" className="is-primary" onClick={() => onNavigate('recibos')}><SgpIcon name="collections" /> Registrar cobro</button>}
              {canOpenLoans && <button type="button" onClick={() => onNavigate('apertura')}><SgpIcon name="loans" /> Nuevo préstamo</button>}
              {canOpenLoans && <button type="button" onClick={() => onNavigate('clientes')}><SgpIcon name="userPlus" /> Registrar cliente <ArrowRight /></button>}
            </div>
          </aside>

          <aside className="nc-panel nc-cash-panel">
          <header className="nc-panel-header">
            <div>
              <span className="nc-panel-kicker">Caja</span>
              <h2>Resumen de recaudación</h2>
              <p>Valores registrados en el sistema.</p>
            </div>
          </header>
          <dl>
            <div><dt>Cobrado hoy</dt><dd>{formatMoneda(collectedToday)}</dd></div>
            <div><dt>Recaudación total</dt><dd>{formatMoneda(totalCollected)}</dd></div>
            <div><dt>Capital colocado</dt><dd>{formatMoneda(totalLent)}</dd></div>
            <div><dt>Contratos activos</dt><dd>{data.prestamosActivosCount ?? 0}</dd></div>
          </dl>
          {canCollect && <button type="button" className="nc-cash-action" onClick={() => onNavigate('caja')}>Ir a caja <ArrowRight /></button>}
          </aside>
        </div>
      </section>
    </div>
  );
}
