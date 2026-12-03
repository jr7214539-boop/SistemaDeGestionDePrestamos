import { useState } from 'react';
import {
  ArrowRight, Eye, EyeOff, Lock, Moon, ShieldCheck, Sun, User
} from 'lucide-react';
import ValidatedForm from '../components/ValidatedForm';
import ValidatedField from '../components/ValidatedField';
import NexoLogo from '../components/NexoLogo';
import { api } from '../services/api';
import { sanitizeUsername } from '../utils/inputValidation';

export const LoginView = ({ onLoginSuccess, onNotify }) => {
  const [usuario, setUsuario] = useState(() => localStorage.getItem('sgp_remembered_user') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(() => Boolean(localStorage.getItem('sgp_remembered_user')));
  const [showAccessHelp, setShowAccessHelp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginTheme, setLoginTheme] = useState(() => localStorage.getItem('sgp_theme') || 'light');

  const toggleTheme = () => {
    setLoginTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('sgp_theme', next);
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!usuario.trim() || !password.trim()) {
      onNotify?.('Ingresa tu usuario y contraseña para continuar.', 'error');
      return;
    }
    setIsLoading(true);
    try {
      const response = await api.login(usuario.trim(), password);
      if (rememberUser) localStorage.setItem('sgp_remembered_user', usuario.trim());
      else localStorage.removeItem('sgp_remembered_user');
      localStorage.setItem('sgp_auth_token', response.data.token);
      localStorage.setItem('sgp_auth_user', JSON.stringify(response.data.user));
      onNotify?.(`${response.data.user.nombre}, tu sesión se inició correctamente.`, 'welcome');
      onLoginSuccess(response.data.user);
    } catch (loginError) {
      const message = loginError.message || 'Credenciales incorrectas o usuario no autorizado.';
      onNotify?.(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className={`nc-login-page nc-login-site is-${loginTheme}`}>
      <div className="nc-login-photo" aria-hidden="true" />
      <div className="nc-login-photo-shade" aria-hidden="true" />
      <button
        type="button"
        className="nc-login-theme-toggle"
        onClick={toggleTheme}
        aria-label={`Cambiar a modo ${loginTheme === 'dark' ? 'claro' : 'oscuro'}`}
        title={`Cambiar a modo ${loginTheme === 'dark' ? 'claro' : 'oscuro'}`}
      >
        {loginTheme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      </button>

      <section className="nc-login-card" aria-labelledby="loginTitle" aria-describedby="loginDescription">
        <header className="nc-login-card-brand">
          <NexoLogo wordmark size={43} />
          <span className="nc-login-brand-slogan">Gestión de préstamos</span>
        </header>
        <div className="nc-login-heading">
          <h1 id="loginTitle">Iniciar sesión</h1>
          <p id="loginDescription">Ingresa tu usuario y contraseña.</p>
        </div>

        <ValidatedForm className="nc-login-form" onSubmit={handleSubmit}>
          <label className="nc-login-field">
            <span>Usuario</span>
            <div className="nc-login-input">
              <User aria-hidden="true" />
              <ValidatedField
                rule="username"
                value={usuario}
                onChange={(event) => setUsuario(sanitizeUsername(event.target.value))}
                placeholder="Escribe tu usuario"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                autoFocus
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  event.currentTarget.form?.querySelector('input[autocomplete="current-password"]')?.focus();
                }}
              />
            </div>
          </label>

          <label className="nc-login-field">
            <span>Contraseña</span>
            <div className="nc-login-input">
              <Lock aria-hidden="true" />
              <ValidatedField
                rule="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Escribe tu contraseña"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
          </label>

          <div className="nc-login-form-options">
            <label className="nc-login-remember">
              <input type="checkbox" checked={rememberUser} onChange={(event) => setRememberUser(event.target.checked)} />
              <span>Recordar usuario</span>
            </label>
            <button type="button" onClick={() => setShowAccessHelp((visible) => !visible)} aria-expanded={showAccessHelp}>
              ¿Problemas de acceso?
            </button>
          </div>
          {showAccessHelp && (
            <p className="nc-login-help" role="status">
              Solicita al administrador que confirme tu usuario, rol y estado de acceso.
            </p>
          )}

          <button className="nc-login-submit" type="submit" disabled={isLoading}>
            <span>{isLoading ? 'Verificando credenciales…' : 'Entrar al sistema'}</span>
            {!isLoading && <ArrowRight aria-hidden="true" />}
          </button>
        </ValidatedForm>

        <footer className="nc-login-security">
          <span><ShieldCheck aria-hidden="true" /></span>
          <p><strong>Acceso restringido</strong><small>Solo para usuarios registrados.</small></p>
        </footer>
      </section>
    </main>
  );
};

export default LoginView;
