import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle, ArrowRight, Banknote, Calculator, ChartNoAxesCombined, CheckCircle2, Database, Eye,
  EyeOff, FileCheck2, FileText, Landmark, Lock, MessageSquare, Moon, Receipt,
  RefreshCcw, RefreshCw, ShieldCheck, Sparkles, Sun, TrendingUp, User, Users, WalletCards, X, Layers
} from 'lucide-react';
import NexoLogo from '../components/NexoLogo';
import { api } from '../services/api';

export const LoginView = ({ onLoginSuccess, onNotify }) => {
  const [usuario, setUsuario] = useState(() => localStorage.getItem('sgp_remembered_user') || 'admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(() => Boolean(localStorage.getItem('sgp_remembered_user')));
  const [showAccessHelp, setShowAccessHelp] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginTheme, setLoginTheme] = useState(() => localStorage.getItem('sgp_theme') || 'dark');
  const [activeSection, setActiveSection] = useState('inicio');
  const mainRef = useRef(null);

  useEffect(() => {
    const sectionIds = ['inicio', 'servicios', 'plataforma', 'operacion', 'seguridad'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    let observer;

    if (typeof IntersectionObserver !== 'undefined' && sections.length > 0) {
      observer = new IntersectionObserver((entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      }, {
        rootMargin: '-70px 0px -40% 0px',
        threshold: [0.15, 0.35, 0.6]
      });
      sections.forEach((sec) => observer.observe(sec));
    }

    const handleScroll = () => {
      const scrollPos = (window.scrollY || mainRef.current?.scrollTop || 0) + 160;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && scrollPos >= el.offsetTop) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    const container = mainRef.current;
    if (container) container.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (container) container.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const toggleTheme = () => {
    setLoginTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('sgp_theme', next);
      return next;
    });
  };

  const openLogin = () => {
    setError('');
    setIsLoginOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!usuario.trim() || !password.trim()) {
      setError('Ingresa tu usuario y contraseña para continuar.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await api.login(usuario.trim(), password.trim());
      if (rememberUser) localStorage.setItem('sgp_remembered_user', usuario.trim());
      else localStorage.removeItem('sgp_remembered_user');
      localStorage.setItem('sgp_auth_token', response.data.token);
      localStorage.setItem('sgp_auth_user', JSON.stringify(response.data.user));
      onNotify?.(`¡Bienvenido(a), ${response.data.user.nombre}!`, 'success');
      onLoginSuccess(response.data.user);
    } catch (loginError) {
      const message = loginError.message || 'Credenciales incorrectas o usuario no autorizado.';
      setError(message);
      onNotify?.(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main ref={mainRef} className={`nc-login-page nc-login-site is-${loginTheme}`}>
      <header className="nc-public-header">
        <a className="nc-public-brand" href="#inicio" aria-label="Nexo Crédito, ir al inicio">
          <NexoLogo size={56} className="nc-brand-logo" /><div><strong>Nexo Crédito</strong><small>SGP Préstamos</small></div>
        </a>
        <nav aria-label="Navegación de inicio">
          <a
            href="#inicio"
            className={activeSection === 'inicio' ? 'is-active' : ''}
            onClick={() => setActiveSection('inicio')}
          >
            Inicio
          </a>
          <a
            href="#servicios"
            className={activeSection === 'servicios' ? 'is-active' : ''}
            onClick={() => setActiveSection('servicios')}
          >
            Servicios
          </a>
          <a
            href="#plataforma"
            className={activeSection === 'plataforma' ? 'is-active' : ''}
            onClick={() => setActiveSection('plataforma')}
          >
            Plataforma
          </a>
          <a
            href="#operacion"
            className={activeSection === 'operacion' ? 'is-active' : ''}
            onClick={() => setActiveSection('operacion')}
          >
            Operación
          </a>
          <a
            href="#seguridad"
            className={activeSection === 'seguridad' ? 'is-active' : ''}
            onClick={() => setActiveSection('seguridad')}
          >
            Seguridad
          </a>
        </nav>
        <div className="nc-public-actions">
          <button type="button" className="nc-public-theme" onClick={toggleTheme} aria-label="Cambiar tema">{loginTheme === 'dark' ? <Sun /> : <Moon />}</button>
          <button type="button" className="nc-public-access" onClick={openLogin}>Acceder <ArrowRight /></button>
        </div>
      </header>

      <section className="nc-public-hero" id="inicio">
        {/* Atmósfera de profundidad fintech: Aurora y Malla de Luz */}
        <div className="nc-hero-aurora" aria-hidden="true">
          <span className="nc-aurora-blob is-blue" />
          <span className="nc-aurora-blob is-cyan" />
          <span className="nc-aurora-blob is-emerald" />
          <span className="nc-aurora-blob is-purple" />
          <div className="nc-hero-grid-mesh" />
        </div>

        <div className="nc-public-hero-copy">
          <div className="nc-public-kicker-capsule">
            <span className="nc-kicker-dot" />
            <span className="nc-public-kicker">CRÉDITO CON CRITERIO</span>
            <span className="nc-kicker-tag">FINTECH SGP</span>
          </div>
          <h1>El control de tu cartera,<br /><em>sin perder el pulso.</em></h1>
          <p>Plataforma integral de ingeniería crediticia: expedientes sin duplicación, amortización al céntimo ($0.00), cobranza con recibos POS y renovación atómica multi-contrato.</p>
          <div className="nc-public-hero-actions">
            <button type="button" onClick={openLogin} className="nc-btn-primary-glow"><span>Entrar a la plataforma</span> <ArrowRight /></button>
            <a href="#servicios" className="nc-btn-secondary-glass">Ver servicios implementados</a>
          </div>
          <div className="nc-public-proof">
            <span className="nc-proof-chip"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> 12 Clientes reales</span>
            <span className="nc-proof-chip"><Banknote className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> 8 Préstamos activos</span>
            <span className="nc-proof-chip"><ShieldCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> 62 Pruebas superadas</span>
          </div>
        </div>

        <div className="nc-public-hero-visual" aria-label="Consola de mando financiera y cartera operativa">
          <div className="nc-orbit nc-orbit-one" />
          <div className="nc-orbit nc-orbit-two" />
          <div className="nc-orbit nc-orbit-three" />

          {/* Tarjeta Satélite 1: Cobro Aplicado (Arriba a la derecha) */}
          <article className="nc-floating-note is-payment">
            <div className="nc-note-icon is-emerald-glow">
              <Receipt />
            </div>
            <div className="nc-note-content">
              <div className="nc-note-badge is-green"><span className="nc-ping-mini" /> COBRO REGISTRADO</div>
              <strong className="nc-note-amount">RD$12,450.00</strong>
              <small>María Gómez · Cuota #2</small>
            </div>
          </article>

          {/* Consola Maestra de Cartera (Centro Tridimensional con Glassmorphism) */}
          <article className="nc-floating-statement">
            <div className="nc-card-glass-reflection" aria-hidden="true" />
            
            <header className="nc-deck-header">
              <div className="nc-deck-identity">
                <span className="nc-live-pulse-dot" />
                <span>CARTERA OPERATIVA</span>
              </div>
              <span className="nc-deck-live-tag">
                <span className="nc-radar-ping" />
                En tiempo real
              </span>
            </header>

            <div className="nc-deck-balance-section">
              <span className="nc-deck-balance-label">Balance administrado activo</span>
              <div className="nc-deck-balance-row">
                <h2>RD$408,973.62</h2>
                <span className="nc-deck-growth-badge">
                  <TrendingUp className="w-3.5 h-3.5" /> +18.4%
                </span>
              </div>
            </div>

            {/* Sparkline Chart Dinámico con Área Iluminada */}
            <div className="nc-deck-sparkline">
              <svg viewBox="0 0 340 54" fill="none" className="nc-sparkline-svg" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="deckSparkArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                    <stop offset="70%" stopColor="#818cf8" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="deckSparkStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="45%" stopColor="#6366f1" />
                    <stop offset="85%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,42 C35,38 65,48 95,28 C125,12 155,25 185,18 C215,10 245,22 275,8 C295,3 320,12 340,6 L340,54 L0,54 Z"
                  fill="url(#deckSparkArea)"
                />
                <path
                  d="M0,42 C35,38 65,48 95,28 C125,12 155,25 185,18 C215,10 245,22 275,8 C295,3 320,12 340,6"
                  stroke="url(#deckSparkStroke)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle cx="340" cy="6" r="3.5" fill="#34d399" />
                <circle cx="340" cy="6" r="7" fill="#34d399" opacity="0.35" />
              </svg>
            </div>

            {/* Barra de Distribución Segmentada Luminosa */}
            <div className="nc-statement-track-wrapper">
              <div className="nc-statement-track">
                <span className="nc-track-segment is-current" style={{ width: '76%' }} title="76% Al día" />
                <span className="nc-track-segment is-grace" style={{ width: '16%' }} title="16% En gracia" />
                <span className="nc-track-segment is-late" style={{ width: '8%' }} title="8% En gestión" />
              </div>
            </div>

            {/* Footer con 3 Indicadores Clave */}
            <footer className="nc-deck-footer">
              <div className="nc-stat-box">
                <small>CONTRATOS</small>
                <strong>7 Activos</strong>
              </div>
              <div className="nc-stat-box is-highlight">
                <small>ESTADO CARTERA</small>
                <strong className="text-emerald-400">76% Al día</strong>
              </div>
              <div className="nc-stat-box">
                <small>AJUSTE FINAL</small>
                <strong className="text-cyan-400">$0.00 Exacto</strong>
              </div>
            </footer>
          </article>

          {/* Tarjeta Satélite 2: Renovación Unificada (Abajo a la izquierda) */}
          <article className="nc-floating-note is-renewal">
            <div className="nc-note-icon is-purple-glow">
              <RefreshCcw />
            </div>
            <div className="nc-note-content">
              <div className="nc-note-badge is-purple"><Sparkles className="w-2.5 h-2.5" /> RENOVACIÓN ATÓMICA</div>
              <strong className="nc-note-amount">3 Contratos Unidos</strong>
              <small>Desembolso neto calculado</small>
            </div>
          </article>

          {/* Tarjeta Satélite 3: Calificación y Scoring (Abajo a la derecha) */}
          <article className="nc-floating-note is-scoring">
            <div className="nc-note-icon is-gold-glow">
              <ShieldCheck />
            </div>
            <div className="nc-note-content">
              <div className="nc-note-badge is-gold">GARANTÍA VERIFICADA</div>
              <strong className="nc-note-amount">Calificación AAA</strong>
              <small>Capacidad evaluada</small>
            </div>
          </article>
        </div>
      </section>

      {/* SECCIÓN DE SERVICIOS Y FUNCIONALIDADES IMPLEMENTADAS */}
      <section className="nc-public-section nc-services-section" id="servicios">
        <div className="nc-public-section-heading">
          <span className="nc-public-kicker">SERVICIOS DE LA PLATAFORMA</span>
          <h2>Servicios y capacidades operativas implementadas</h2>
          <p>
            Plataforma integral construida con las mejores prácticas crediticias: desde el cálculo exacto de amortización al céntimo hasta cobros por WhatsApp y auditoría transaccional.
          </p>
        </div>

        <div className="nc-services-grid">
          {/* 01. Gestión de Préstamos */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-cyan"><Banknote /></div>
                <span className="nc-service-tag">9 Plazos · 3 Amortizaciones</span>
              </div>
              <h3>Gestión de Préstamos</h3>
              <p>
                Proyección matemática de cronogramas en 3 modalidades financieras: saldo insoluto con cuota fija francesa, saldo absoluto con amortización uniforme y saldo fijo con generación periódica. Incluye ajuste milimétrico en la última cuota para garantizar un balance de cierre exacto en $0.00.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Ajuste de céntimos</span>
              <strong>Balance final $0.00</strong>
            </div>
          </article>

          {/* 02. Documentos Legales */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-rose"><FileText /></div>
                <span className="nc-service-tag">Contratos · Pagaré Notarial</span>
              </div>
              <h3>Documentos Legales</h3>
              <p>
                Generación de contratos de financiamiento con pagaré notarial vinculante listo para firmas presenciales y legalización. Estructura cláusulas de garantía, penalidades y cronogramas oficiales que otorgan pleno respaldo judicial a cada desembolso.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Respaldo jurídico</span>
              <strong>Pagaré Notarial Imprimible</strong>
            </div>
          </article>

          {/* 03. Recibos y Facturación POS */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-emerald"><Receipt /></div>
                <span className="nc-service-tag">POS 80mm · Formato A4</span>
              </div>
              <h3>Recibos y Facturación POS</h3>
              <p>
                Distribución algorítmica de cada pago recibido según el orden de prelación financiero estricto: seguro de crédito, mora vencida, gastos legales, interés corriente devengado y capital insoluto. Emisión inmediata en tickets térmicos POS (80mm) y hoja formal A4.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Orden reglamentario</span>
              <strong>Seguro → Mora → Capital</strong>
            </div>
          </article>

          {/* 04. Cobros por WhatsApp */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-green"><MessageSquare /></div>
                <span className="nc-service-tag">WhatsApp · Web Share</span>
              </div>
              <h3>Cobros por WhatsApp</h3>
              <p>
                Entrega automática de recibos oficiales de pago, resúmenes de saldo y notificaciones de vencimiento directamente al canal del cliente mediante integración directa con WhatsApp y correo electrónico, fortaleciendo la transparencia y la tasa de cobro puntual.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Canal oficial</span>
              <strong>WhatsApp y Correo en 1 Clic</strong>
            </div>
          </article>

          {/* 05. Renovación Atómica de Cartera */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-purple"><RefreshCw /></div>
                <span className="nc-service-tag">Transacción ACID · 1 a 3 Créditos</span>
              </div>
              <h3>Renovación Atómica de Cartera</h3>
              <p>
                Unificación de uno a tres préstamos vigentes en una sola operación atómica. El sistema calcula la cancelación de deudas anteriores con condonación total de intereses proyectados no devengados, originando una cuota unificada más accesible y entregando el remanente neto al cliente.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Refinanciamiento</span>
              <strong>1 a 3 contratos consolidados</strong>
            </div>
          </article>

          {/* 06. Expediente de Clientes */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-blue"><Users /></div>
                <span className="nc-service-tag">Búsqueda Inversa · Cédula / RNC</span>
              </div>
              <h3>Expediente de Clientes</h3>
              <p>
                Base de datos unificada con validación de Cédulas dominicanas y RNC. Su arquitectura de búsqueda inversa permite que un garante sea solicitante de su propio préstamo o que un deudor avale a otro sin duplicar fichas personales ni fragmentar su historial crediticio.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Relación inteligente</span>
              <strong>Cliente ↔ Garante Solidario</strong>
            </div>
          </article>

          {/* 07. Arqueo y Cuadre de Caja */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-amber"><Landmark /></div>
                <span className="nc-service-tag">Cierre Diario · Métodos de Pago</span>
              </div>
              <h3>Arqueo y Cuadre de Caja</h3>
              <p>
                Seguimiento riguroso de recaudación por cajero y oficial de crédito, con desglose independiente de ingresos en efectivo, cheques y transferencias bancarias. Genera reportes de cuadre al instante para una conciliación contable sin discrepancias.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Control de caja</span>
              <strong>Auditoría por Usuario y Fecha</strong>
            </div>
          </article>

          {/* 08. Reportes y Auditoría */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-pink"><ChartNoAxesCombined /></div>
                <span className="nc-service-tag">Métricas · Trazabilidad Total</span>
              </div>
              <h3>Reportes y Auditoría</h3>
              <p>
                Métricas de cartera en tiempo real con indicador de mora calculada (% o $), saldo total administrado, estado de contratos al día vs. vencidos y trazabilidad inmutable con registro obligatorio de usuario, fecha y hora en cada operación.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Supervisión operativa</span>
              <strong>Cartera en Tiempo Real</strong>
            </div>
          </article>

          {/* 09. Modo Offline */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-indigo"><Database /></div>
                <span className="nc-service-tag">SQLite WAL · Modo Offline</span>
              </div>
              <h3>Modo Offline</h3>
              <p>
                Motor relacional SQLite optimizado con claves foráneas activas y modo Write-Ahead Logging (WAL). Cada operación queda asentada de forma atómica e irreversible con sellado de usuario y fecha, garantizando privacidad, máxima velocidad y autonomía local sin depender de nubes externas.
              </p>
            </div>
            <div className="nc-service-meta">
              <span>Seguridad de datos</span>
              <strong>Transacciones Atómicas Puras</strong>
            </div>
          </article>
        </div>
      </section>

      <section className="nc-public-section" id="plataforma">
        <div className="nc-public-section-heading">
          <span className="nc-public-kicker">UNA SOLA OPERACIÓN</span>
          <h2>De la solicitud al último recibo</h2>
          <p>Cada movimiento permanece conectado al cliente, al contrato y al usuario que lo procesó.</p>
        </div>
        <div className="nc-public-feature-grid">
          <article><span>01</span><Users /><h3>Expediente completo</h3><p>Clientes, garantes, referencias, información laboral y capacidad crediticia sin duplicar personas.</p></article>
          <article><span>02</span><WalletCards /><h3>Préstamos exactos</h3><p>Tres métodos de amortización, nueve frecuencias y cronogramas ajustados hasta cerrar en RD$0.00.</p></article>
          <article><span>03</span><Receipt /><h3>Cobranza trazable</h3><p>Pagos normales, abonos a capital y gestión de mora con recibos POS y documentos A4.</p></article>
        </div>
      </section>

      <section className="nc-public-flow" id="operacion">
        <div className="nc-public-flow-copy"><span className="nc-public-kicker">RITMO DE TRABAJO</span><h2>La información correcta, en el momento correcto.</h2><p>El sistema organiza la jornada por prioridades: cartera vencida, cobros, aperturas y renovaciones.</p><button type="button" onClick={openLogin}>Comenzar jornada <ArrowRight /></button></div>
        <div className="nc-public-steps">
          <article><strong>01</strong><span>Identifica</span><p>Consulta al cliente y su exposición crediticia.</p></article>
          <article><strong>02</strong><span>Decide</span><p>Simula condiciones y valida capacidad disponible.</p></article>
          <article><strong>03</strong><span>Ejecuta</span><p>Registra la operación en una transacción atómica.</p></article>
          <article><strong>04</strong><span>Audita</span><p>Conserva usuario, fecha y desglose de cada movimiento.</p></article>
        </div>
      </section>

      <section className="nc-public-security" id="seguridad">
        <ShieldCheck /><div><span className="nc-public-kicker">SEGURIDAD OPERATIVA</span><h2>Cada rol ve y ejecuta únicamente lo que le corresponde.</h2><p>Administrador, oficial de crédito y cajero trabajan con permisos diferenciados, sesión autenticada y auditoría por usuario.</p></div><button type="button" onClick={openLogin}>Acceso del personal <ArrowRight /></button>
      </section>

      <section className="nc-public-closing"><span className="nc-public-kicker">TU CARTERA, EN ORDEN</span><h2>Menos ruido.<br /><em>Más control.</em></h2><button type="button" onClick={openLogin}>Acceder a Nexo Crédito</button></section>
      <footer className="nc-public-footer"><span>NEXO CRÉDITO</span><span>Sistema de Gestión de Préstamos Personales</span><span>© 2026 · Uso autorizado</span></footer>

      {isLoginOpen && (
        <aside className="nc-access-overlay" role="dialog" aria-modal="true" aria-labelledby="loginTitle">
          <button type="button" className="nc-access-backdrop" onClick={() => setIsLoginOpen(false)} aria-label="Cerrar acceso" />
          <div className="nc-login-shell">
            <button type="button" className="nc-access-close" onClick={() => setIsLoginOpen(false)} aria-label="Cerrar"><X /></button>
            <section className="nc-login-visual">
              <div className="nc-login-visual-grid" aria-hidden="true" />
              <header className="nc-login-brand"><NexoLogo size={52} className="nc-brand-logo" /><div><strong>Nexo Crédito</strong><small>SGP Préstamos</small></div></header>
              <div className="nc-login-message"><span className="nc-login-kicker">ACCESO PARA EL EQUIPO</span><h1>Decide.<br />Cobra.<br /><em>Crece.</em></h1><p>Todo el control de la cartera en un espacio seguro y organizado.</p></div>
              <div className="nc-login-ledger">
                <div className="nc-login-ledger-head"><span>Actividad de cartera</span><strong>En línea</strong></div>
                <div className="nc-login-ledger-row"><span><FileCheck2 /> Préstamo aprobado</span><strong>RD$85,000</strong></div>
                <div className="nc-login-ledger-row"><span><Receipt /> Cobro registrado</span><strong>RD$12,450</strong></div>
                <div className="nc-login-ledger-row"><span><Layers /> Portafolio activo</span><strong>5 líneas de crédito</strong></div>
                <div className="nc-login-ledger-row"><span><ChartNoAxesCombined /> Cartera supervisada</span><strong>Tiempo real</strong></div>
              </div>
              <footer className="nc-login-visual-foot"><span /> Conexión protegida y auditada</footer>
            </section>

            <section className="nc-login-form-panel">
              <div className="nc-login-mobile-brand"><NexoLogo size={42} className="nc-brand-logo" /><strong>Nexo Crédito</strong></div>
              <div className="nc-login-heading"><span className="nc-login-kicker">ÁREA PRIVADA</span><h2 id="loginTitle">Bienvenido<br />de vuelta</h2><p>Ingresa tus credenciales autorizadas para acceder a la gestión de cartera.</p></div>
              {error && <div className="nc-login-error" role="alert"><AlertCircle /><span>{error}</span></div>}
              <form className="nc-login-form" onSubmit={handleSubmit}>
                <label><span>Usuario</span><div className="nc-login-input"><User /><input value={usuario} onChange={(event) => setUsuario(event.target.value)} placeholder="Escribe tu usuario" autoComplete="username" autoFocus /></div></label>
                <label><span>Contraseña</span><div className="nc-login-input"><Lock /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Escribe tu contraseña" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff /> : <Eye />}</button></div></label>
                <div className="nc-login-form-options"><label className="nc-login-remember"><input type="checkbox" checked={rememberUser} onChange={(event) => setRememberUser(event.target.checked)} /><span>Recordar usuario</span></label><button type="button" onClick={() => setShowAccessHelp((visible) => !visible)}>¿Problemas de acceso?</button></div>
                {showAccessHelp && <p className="nc-login-help">Solicita al administrador que confirme tu usuario, rol y estado de acceso.</p>}
                <button className="nc-login-submit" type="submit" disabled={isLoading}><span>{isLoading ? 'Verificando credenciales…' : 'Entrar al sistema'}</span><ArrowRight /></button>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--login-line)' }}>
                  <button type="button" onClick={() => { setUsuario('admin'); setPassword('admin123'); setError(''); }} style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--login-line)', background: 'var(--login-surface-2)', color: 'var(--login-ink)', fontSize: '9px', fontWeight: '700', cursor: 'pointer' }} title="Administrador (Acceso Total)">👑 Admin</button>
                  <button type="button" onClick={() => { setUsuario('oficial'); setPassword('oficial123'); setError(''); }} style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--login-line)', background: 'var(--login-surface-2)', color: 'var(--login-ink)', fontSize: '9px', fontWeight: '700', cursor: 'pointer' }} title="Oficial (Créditos y Renovaciones)">📋 Oficial</button>
                  <button type="button" onClick={() => { setUsuario('cajero'); setPassword('cajero123'); setError(''); }} style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--login-line)', background: 'var(--login-surface-2)', color: 'var(--login-ink)', fontSize: '9px', fontWeight: '700', cursor: 'pointer' }} title="Cajero (Cobranzas y Caja)">💵 Cajero</button>
                </div>
              </form>
              <div className="nc-login-security"><span><ShieldCheck /></span><p><strong>Acceso seguro</strong><small>Sesión protegida y operaciones registradas por usuario.</small></p></div>
            </section>
          </div>
        </aside>
      )}
    </main>
  );
};
