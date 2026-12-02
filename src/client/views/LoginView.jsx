import { useState, useEffect, useRef } from 'react';
import {
  AlertCircle, ArrowRight, Calculator, Eye, EyeOff, Lock, Moon, Receipt,
  RefreshCw, ShieldCheck, Sun, User, Users, X
} from 'lucide-react';
import NexoLogo from '../components/NexoLogo';
import { api } from '../services/api';
import { sanitizeUsername } from '../utils/inputValidation';

export const LoginView = ({ onLoginSuccess, onNotify }) => {
  const [usuario, setUsuario] = useState(() => localStorage.getItem('sgp_remembered_user') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(() => Boolean(localStorage.getItem('sgp_remembered_user')));
  const [showAccessHelp, setShowAccessHelp] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginTheme, setLoginTheme] = useState(() => localStorage.getItem('sgp_theme') || 'light');
  const [activeSection, setActiveSection] = useState('inicio');
  const mainRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    const sectionIds = ['inicio', 'servicios', 'operacion', 'seguridad'];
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

  useEffect(() => {
    if (!isLoginOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusableSelector = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusFirstField = window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector('input')?.focus();
    });

    const handleDialogKeys = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsLoginOpen(false);
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll(focusableSelector));
      if (focusable.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleDialogKeys);
    return () => {
      window.cancelAnimationFrame(focusFirstField);
      document.removeEventListener('keydown', handleDialogKeys);
      document.body.style.overflow = previousOverflow;
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
    };
  }, [isLoginOpen]);

  const toggleTheme = () => {
    setLoginTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('sgp_theme', next);
      return next;
    });
  };

  const openLogin = () => {
    previousFocusRef.current = document.activeElement;
    setError('');
    setIsLoginOpen(true);
  };

  const closeLogin = () => setIsLoginOpen(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!usuario.trim() || !password.trim()) {
      const message = 'Ingresa tu usuario y contraseña para continuar.';
      setError(message);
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
      onNotify?.(`Inicio de sesión correcto. Bienvenido(a), ${response.data.user.nombre}.`, 'success');
      onLoginSuccess(response.data.user);
    } catch (loginError) {
      const message = loginError.message || 'Credenciales incorrectas o usuario no autorizado.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main ref={mainRef} className={`nc-login-page nc-login-site is-${loginTheme}`}>
      <header className="nc-public-header">
        <a className="nc-public-brand" href="#inicio" aria-label="Nexo Crédito, ir al inicio">
          <NexoLogo size={42} className="nc-brand-logo" /><div><strong>Nexo Crédito</strong><small>Gestión de cartera</small></div>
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
            Funciones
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
        <div className="nc-public-hero-copy">
          <h1>Clientes, préstamos<br /><em>y cobranza.</em></h1>
          <p>Registro de clientes, apertura de préstamos, cobros, caja y renovaciones en un mismo sistema.</p>
          <div className="nc-public-hero-actions">
            <button type="button" onClick={openLogin} className="nc-btn-primary-glow"><span>Acceder al sistema</span> <ArrowRight /></button>
            <a href="#servicios" className="nc-btn-secondary-glass">Conocer la plataforma</a>
          </div>
          <div className="nc-public-trust"><span><ShieldCheck /> Uso exclusivo del personal autorizado</span></div>
        </div>

        <div className="nc-public-hero-visual" aria-label="Módulos de la plataforma">
          <article className="nc-public-system-panel">
            <h2>Funciones del sistema</h2>
            <p>Inicia sesión para consultar o registrar información.</p>
            <div className="nc-system-module-list">
              <span><Users /><b>Clientes y garantes</b></span>
              <span><Calculator /><b>Apertura y amortización</b></span>
              <span><Receipt /><b>Cobranza y recibos</b></span>
              <span><RefreshCw /><b>Renovaciones</b></span>
            </div>
            <footer>Acceso mediante usuario y contraseña</footer>
          </article>
        </div>
      </section>

      <section className="nc-public-section nc-services-section" id="servicios">
        <div className="nc-public-section-heading">
          <h2>Módulos del sistema</h2>
          <p>Funciones disponibles para el registro y seguimiento de la cartera.</p>
        </div>

        <div className="nc-services-grid">
          <article className="nc-service-card">
            <div className="nc-service-card-top"><div className="nc-service-icon"><Users /></div></div>
            <h3>Clientes y garantes</h3>
            <p>Datos personales, documentos, teléfonos, referencias y garantes.</p>
          </article>
          <article className="nc-service-card">
            <div className="nc-service-card-top"><div className="nc-service-icon"><Calculator /></div></div>
            <h3>Apertura de préstamos</h3>
            <p>Condiciones, capacidad disponible y cronograma de amortización.</p>
          </article>
          <article className="nc-service-card">
            <div className="nc-service-card-top"><div className="nc-service-icon"><Receipt /></div></div>
            <h3>Cobranza y recibos</h3>
            <p>Pagos normales, abonos a capital, mora y comprobantes.</p>
          </article>
          <article className="nc-service-card">
            <div className="nc-service-card-top"><div className="nc-service-icon"><RefreshCw /></div></div>
            <h3>Renovación de cartera</h3>
            <p>Cancelación y unificación de hasta tres préstamos activos.</p>
          </article>
        </div>
      </section>

      <section className="nc-public-flow" id="operacion">
        <div className="nc-public-flow-copy">
          <h2>Proceso de trabajo</h2>
          <p>Pasos habituales para registrar una operación.</p>
        </div>
        <ol className="nc-public-steps">
          <li><strong>01</strong><span>Consulta</span><p>Cliente, capacidad y cartera vigente.</p></li>
          <li><strong>02</strong><span>Calcula</span><p>Condiciones, cuotas y saldos exactos.</p></li>
          <li><strong>03</strong><span>Procesa</span><p>Aperturas, cobros o renovaciones.</p></li>
          <li><strong>04</strong><span>Audita</span><p>Usuario, fecha y desglose financiero.</p></li>
        </ol>
      </section>

      <section className="nc-public-security" id="seguridad">
        <div className="nc-security-icon"><ShieldCheck /></div>
        <div><h2>Acceso según el rol asignado</h2><p>Administrador, oficial de crédito y cajero disponen de permisos diferentes.</p></div>
        <button type="button" onClick={openLogin}>Acceder al sistema <ArrowRight /></button>
      </section>
      <footer className="nc-public-footer"><span>NEXO CRÉDITO</span><span>Sistema de Gestión de Préstamos Personales</span><span>© 2026 · Uso autorizado</span></footer>

      {isLoginOpen && (
        <aside className="nc-access-overlay" role="dialog" aria-modal="true" aria-labelledby="loginTitle" aria-describedby="loginDescription">
          <button type="button" className="nc-access-backdrop" onClick={closeLogin} aria-label="Cerrar acceso" />
          <div className="nc-login-shell" ref={dialogRef} tabIndex={-1}>
            <button type="button" className="nc-access-close" onClick={closeLogin} aria-label="Cerrar"><X /></button>
            <section className="nc-login-visual">
              <div className="nc-login-visual-grid" aria-hidden="true" />
              <header className="nc-login-brand"><NexoLogo size={44} className="nc-brand-logo" /><div><strong>Nexo Crédito</strong><small>Gestión de cartera</small></div></header>
              <div className="nc-login-message">
                <h1>Sistema de gestión <span>de préstamos.</span></h1>
                <p>Acceso para administración, oficiales de crédito y personal de caja.</p>
              </div>
              <footer className="nc-login-visual-foot"><i aria-hidden="true" /> Sistema interno <span>Uso autorizado</span></footer>
            </section>

            <section className="nc-login-form-panel">
              <div className="nc-login-mobile-brand"><NexoLogo size={42} className="nc-brand-logo" /><strong>Nexo Crédito</strong></div>
              <div className="nc-login-heading"><h2 id="loginTitle">Iniciar sesión</h2><p id="loginDescription">Ingresa tu usuario y contraseña.</p></div>
              {error && <div className="nc-login-error" role="alert"><AlertCircle /><span>{error}</span></div>}
              <form className="nc-login-form" onSubmit={handleSubmit}>
                <label><span>Usuario</span><div className="nc-login-input"><User /><input value={usuario} onChange={(event) => setUsuario(sanitizeUsername(event.target.value))} placeholder="Escribe tu usuario" autoComplete="username" autoCapitalize="none" spellCheck="false" autoFocus /></div></label>
                <label><span>Contraseña</span><div className="nc-login-input"><Lock /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Escribe tu contraseña" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff /> : <Eye />}</button></div></label>
                <div className="nc-login-form-options"><label className="nc-login-remember"><input type="checkbox" checked={rememberUser} onChange={(event) => setRememberUser(event.target.checked)} /><span>Recordar usuario</span></label><button type="button" onClick={() => setShowAccessHelp((visible) => !visible)}>¿Problemas de acceso?</button></div>
                {showAccessHelp && <p className="nc-login-help">Solicita al administrador que confirme tu usuario, rol y estado de acceso.</p>}
                <button className="nc-login-submit" type="submit" disabled={isLoading}><span>{isLoading ? 'Verificando credenciales…' : 'Entrar al sistema'}</span><ArrowRight /></button>
              </form>
              <div className="nc-login-security"><span><ShieldCheck /></span><p><strong>Acceso restringido</strong><small>Solo para usuarios registrados.</small></p></div>
            </section>
          </div>
        </aside>
      )}
    </main>
  );
};
