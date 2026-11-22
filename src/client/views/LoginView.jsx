import React, { useState } from 'react';
import {
  AlertCircle, ArrowRight, ChartNoAxesCombined, Eye, EyeOff, FileCheck2,
  Landmark, Lock, Moon, Receipt, RefreshCcw, ShieldCheck, Sun, User,
  Users, WalletCards, X, Building2, Car, Home, Layers, Calculator
} from 'lucide-react';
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
    <main className={`nc-login-page nc-login-site is-${loginTheme}`}>
      <header className="nc-public-header">
        <a className="nc-public-brand" href="#inicio" aria-label="Nexo Crédito, ir al inicio">
          <span><Landmark /></span><div><strong>Nexo Crédito</strong><small>SGP Préstamos</small></div>
        </a>
        <nav aria-label="Navegación de inicio">
          <a href="#servicios">Servicios</a><a href="#plataforma">Plataforma</a><a href="#operacion">Operación</a><a href="#seguridad">Seguridad</a>
        </nav>
        <div className="nc-public-actions">
          <button type="button" className="nc-public-theme" onClick={toggleTheme} aria-label="Cambiar tema">{loginTheme === 'dark' ? <Sun /> : <Moon />}</button>
          <button type="button" className="nc-public-access" onClick={openLogin}>Acceder <ArrowRight /></button>
        </div>
      </header>

      <section className="nc-public-hero" id="inicio">
        <div className="nc-public-hero-copy">
          <span className="nc-public-kicker">CRÉDITO CON CRITERIO</span>
          <h1>El control de tu cartera,<br /><em>sin perder el pulso.</em></h1>
          <p>Una plataforma operativa para registrar clientes, originar préstamos, cobrar con precisión y renovar cartera desde un mismo lugar.</p>
          <div className="nc-public-hero-actions">
            <button type="button" onClick={openLogin}>Entrar a la plataforma <ArrowRight /></button>
            <a href="#servicios">Ver servicios y créditos</a>
          </div>
          <div className="nc-public-proof"><span>12 clientes de prueba</span><span>8 préstamos auditables</span><span>62 pruebas superadas</span></div>
        </div>

        <div className="nc-public-hero-visual" aria-label="Vista ilustrativa de la cartera">
          <div className="nc-orbit nc-orbit-one" /><div className="nc-orbit nc-orbit-two" />
          <article className="nc-floating-statement">
            <header><span>Cartera operativa</span><strong>En línea</strong></header>
            <p>Balance administrado</p><h2>RD$408,973.62</h2>
            <div className="nc-statement-track"><span /></div>
            <footer><span>7 préstamos activos</span><span>76% al día</span></footer>
          </article>
          <article className="nc-floating-note is-payment"><Receipt /><span><small>COBRO REGISTRADO</small><strong>RD$12,450.00</strong></span></article>
          <article className="nc-floating-note is-renewal"><RefreshCcw /><span><small>RENOVACIÓN</small><strong>3 contratos unidos</strong></span></article>
        </div>
      </section>

      {/* SECCIÓN DE SERVICIOS Y LÍNEAS DE CRÉDITO */}
      <section className="nc-public-section nc-services-section" id="servicios">
        <div className="nc-public-section-heading">
          <div>
            <span className="nc-public-kicker">PORTAFOLIO DE SERVICIOS</span>
            <h2>Soluciones financieras adaptadas a cada necesidad</h2>
          </div>
          <p>
            Planes de crédito estructurados con tasas competitivas, plazos a tu medida y cálculo de cuotas exacto al céntimo.
          </p>
        </div>

        <div className="nc-services-grid">
          {/* 01. Personal */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon"><WalletCards /></div>
                <span className="nc-service-tag">Consumo Inmediato</span>
              </div>
              <h3>Préstamos Personales</h3>
              <p>Crédito rápido y flexible para gastos personales, emergencias médicas, viajes o educación. Sin garantía prendaria y con desembolso ágil.</p>
            </div>
            <div className="nc-service-meta">
              <span>Frecuencia flexible</span>
              <strong>Quincenal o Mensual</strong>
            </div>
          </article>

          {/* 02. Vehicular */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon"><Car /></div>
                <span className="nc-service-tag">Financiamiento Motor</span>
              </div>
              <h3>Préstamos Vehiculares</h3>
              <p>Adquisición de vehículos nuevos o usados con cuotas fijas bajo amortización francesa y opción de financiar gastos de cierre legales.</p>
            </div>
            <div className="nc-service-meta">
              <span>Amortización</span>
              <strong>Saldo Insoluto (Francés)</strong>
            </div>
          </article>

          {/* 03. Comercial */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon"><Building2 /></div>
                <span className="nc-service-tag">Capital Pymes</span>
              </div>
              <h3>Crédito Comercial</h3>
              <p>Inyección de capital de trabajo para abastecimiento de inventario, maquinaria y expansión de micro, pequeños y medianos comercios.</p>
            </div>
            <div className="nc-service-meta">
              <span>Límite disponible</span>
              <strong>Hasta RD$ 600,000+</strong>
            </div>
          </article>

          {/* 04. Hipotecario */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon"><Home /></div>
                <span className="nc-service-tag">Bienes Inmuebles</span>
              </div>
              <h3>Préstamos Hipotecarios</h3>
              <p>Financiamiento a mediano y largo plazo para compra, remodelación o construcción de vivienda, con opciones de pago trimestral o semestral.</p>
            </div>
            <div className="nc-service-meta">
              <span>Modalidad de plazo</span>
              <strong>Trimestral / Semestral</strong>
            </div>
          </article>

          {/* 05. Consolidación */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon"><Layers /></div>
                <span className="nc-service-tag">Refinanciamiento</span>
              </div>
              <h3>Consolidación de Deudas</h3>
              <p>Unifica de 1 a 3 préstamos vigentes en una sola cuota mensual más baja mediante una transacción atómica que condona intereses no devengados.</p>
            </div>
            <div className="nc-service-meta">
              <span>Transacción unificada</span>
              <strong>1 a 3 préstamos unidos</strong>
            </div>
          </article>

          {/* 06. Microcréditos */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon"><Calculator /></div>
                <span className="nc-service-tag">Cobranza Ágil</span>
              </div>
              <h3>Microcréditos Diarios y Semanales</h3>
              <p>Microfinanciamiento con cobro diario (con salto automático de fines de semana), interdiario o semanal con seguimiento de balance al céntimo.</p>
            </div>
            <div className="nc-service-meta">
              <span>Filtro de calendario</span>
              <strong>Exclusión Sáb / Dom</strong>
            </div>
          </article>
        </div>
      </section>

      <section className="nc-public-section" id="plataforma">
        <div className="nc-public-section-heading"><div><span className="nc-public-kicker">UNA SOLA OPERACIÓN</span><h2>De la solicitud al último recibo</h2></div><p>Cada movimiento permanece conectado al cliente, al contrato y al usuario que lo procesó.</p></div>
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
              <header className="nc-login-brand"><span><Landmark /></span><div><strong>Nexo Crédito</strong><small>SGP Préstamos</small></div></header>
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
              <div className="nc-login-mobile-brand"><Landmark /><strong>Nexo Crédito</strong></div>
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
