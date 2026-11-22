import React, { useState } from 'react';
import {
  AlertCircle, ArrowRight, Banknote, ChartNoAxesCombined, Database, Eye, EyeOff,
  FileCheck2, FileText, Landmark, Lock, MessageSquare, Moon, Receipt, RefreshCcw,
  RefreshCw, ShieldCheck, Sun, User, Users, WalletCards, X, Layers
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
            <a href="#servicios">Ver servicios implementados</a>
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

      {/* SECCIÓN DE SERVICIOS Y FUNCIONALIDADES IMPLEMENTADAS */}
      <section className="nc-public-section nc-services-section" id="servicios">
        <div className="nc-public-section-heading">
          <div>
            <span className="nc-public-kicker">SERVICIOS DE LA PLATAFORMA</span>
            <h2>Servicios y capacidades operativas implementadas</h2>
          </div>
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
              <p>Crea y administra préstamos de consumo, hipotecarios, vehiculares o comerciales con 9 frecuencias de cobro (diaria con filtro de fin de semana, semanal, quincenal, mensual, etc.) y amortización francesa, fija o absoluta.</p>
            </div>
            <div className="nc-service-meta">
              <span>Ajuste de céntimos</span>
              <strong>Balance final $0.00</strong>
            </div>
          </article>

          {/* 02. Facturación y Recibos POS */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-emerald"><Receipt /></div>
                <span className="nc-service-tag">POS 80mm · Formato A4</span>
              </div>
              <h3>Recibos y Facturación POS</h3>
              <p>Emisión instantánea de recibos térmicos (80mm) y hojas membretadas (A4) con aplicación de prelación estricta reglamentaria: Seguro → Mora → Gasto de Cierre → Interés → Capital.</p>
            </div>
            <div className="nc-service-meta">
              <span>Prelación de cobro</span>
              <strong>Seguro → Mora → Capital</strong>
            </div>
          </article>

          {/* 03. Documentos Legales */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-rose"><FileText /></div>
                <span className="nc-service-tag">Contratos · Pagaré Notarial</span>
              </div>
              <h3>Documentos Legales</h3>
              <p>Crea contratos de préstamo y tablas de amortización automáticamente. Genera el pagaré notarial vinculante listo para firmas físicas, reduciendo tiempos y errores de transcripción legal.</p>
            </div>
            <div className="nc-service-meta">
              <span>Soporte legal</span>
              <strong>Pagaré Notarial Listo</strong>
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
              <p>Comparte comprobantes de pago, recordatorios de vencimiento y estados de cuenta al instante directamente al WhatsApp del cliente con un solo clic. Mensajes optimizados y estructurados para cobranza ágil.</p>
            </div>
            <div className="nc-service-meta">
              <span>Canal directo</span>
              <strong>Envío en 1 Clic</strong>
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
              <p>Unifica de 1 a 3 préstamos vigentes en una sola transacción atómica, seleccionando la base de cancelación (capital insoluto con condonación de intereses futuros o balance a la fecha) y desembolso neto automático.</p>
            </div>
            <div className="nc-service-meta">
              <span>Consolidación</span>
              <strong>1 a 3 préstamos unidos</strong>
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
              <p>Registro integral con validación de Cédula, RNC o Pasaporte, datos laborales, familiares y 3 referencias personales. Búsqueda bidireccional que permite a un garante solicitar crédito sin duplicar datos.</p>
            </div>
            <div className="nc-service-meta">
              <span>Cero duplicidad</span>
              <strong>Cliente ↔ Garante Cruzado</strong>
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
              <p>Control diario de caja por cajero, desglose detallado de cobros en efectivo, transferencias bancarias o cheques, conciliación inmediata y balance de fondos disponibles en tiempo real.</p>
            </div>
            <div className="nc-service-meta">
              <span>Conciliación</span>
              <strong>Corte diario por cajero</strong>
            </div>
          </article>

          {/* 08. Reportes Completos y Auditoría */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-pink"><ChartNoAxesCombined /></div>
                <span className="nc-service-tag">Métricas · Trazabilidad Total</span>
              </div>
              <h3>Reportes y Auditoría</h3>
              <p>Métricas de cartera en tiempo real, desglose de créditos al día vs. vencidos, cálculo automático de mora configurable (% o $) y trazabilidad obligatoria con usuario y fecha en cada movimiento.</p>
            </div>
            <div className="nc-service-meta">
              <span>Supervisión</span>
              <strong>Cartera en Tiempo Real</strong>
            </div>
          </article>

          {/* 09. Integridad Local y Modo Offline */}
          <article className="nc-service-card">
            <div>
              <div className="nc-service-card-top">
                <div className="nc-service-icon is-indigo"><Database /></div>
                <span className="nc-service-tag">SQLite WAL · Modo Offline</span>
              </div>
              <h3>Integridad Local Offline</h3>
              <p>Arquitectura relacional local de máxima velocidad y cero latencia. Transacciones ACID, claves foráneas activas y modo WAL para trabajar sin depender de conexión a servidores externos ni costos ocultos.</p>
            </div>
            <div className="nc-service-meta">
              <span>Seguridad local</span>
              <strong>ACID · Modo WAL</strong>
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
