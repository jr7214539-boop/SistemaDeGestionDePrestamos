import React, { useState } from 'react';
import {
  Lock, User, ShieldCheck, ArrowRight, Landmark, AlertCircle,
  Eye, EyeOff, X, KeyRound, CheckCircle2, TrendingUp, ShieldAlert,
  Sun, Moon, Headphones,
} from 'lucide-react';
import { api } from '../services/api';

export const LoginView = ({ onLoginSuccess, onNotify, theme = 'light', onToggleTheme }) => {
  const [usuario, setUsuario] = useState(() => localStorage.getItem('sgp_remembered_user') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(() => Boolean(localStorage.getItem('sgp_remembered_user')));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (!usuario.trim() || !password.trim()) {
      setError('Por favor ingrese su usuario y contraseña.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await api.login(usuario.trim(), password.trim());
      if (rememberUser) {
        localStorage.setItem('sgp_remembered_user', usuario.trim());
      } else {
        localStorage.removeItem('sgp_remembered_user');
      }
      localStorage.setItem('sgp_auth_token', response.data.token);
      localStorage.setItem('sgp_auth_user', JSON.stringify(response.data.user));
      onNotify?.(`Bienvenido(a), ${response.data.user.nombre}.`, 'success');
      onLoginSuccess(response.data.user);
    } catch (err) {
      const message = err.message || 'Credenciales incorrectas o usuario no autorizado.';
      setError(message);
      onNotify?.(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0b0f19] lg:grid lg:grid-cols-[1.1fr_.9fr]">
      {/* Theme toggle button in top right */}
      <button
        type="button"
        onClick={onToggleTheme}
        className="fixed right-5 top-5 z-40 grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700"
        title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        aria-label="Cambiar tema"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Left Column: Institutional Brand & Security Hero */}
      <section className="relative hidden min-h-screen overflow-hidden bg-slate-950 px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-16">
        {/* Subtle background ambient gradients */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />
          <div className="absolute -right-20 top-1/3 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        {/* Top Brand Emblem */}
        <div className="relative flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-indigo-600/25">
            <Landmark className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">Plataforma Bancaria</p>
            <h1 className="text-lg font-extrabold tracking-tight text-white">SGP Finanzas</h1>
          </div>
        </div>

        {/* Central Content */}
        <div className="relative max-w-xl py-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Entorno de Gestión Crediticia
          </div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
            Control de préstamos con precisión financiera y respaldo transaccional.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Sistema institucional para la originación, amortización, cobranza y renovación de préstamos personales con cálculo al céntimo.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4.5 backdrop-blur-sm">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <p className="mt-3 text-lg font-bold text-white">$0.00 Exacto</p>
              <p className="mt-0.5 text-xs text-slate-400">Amortización ajustada al céntimo</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4.5 backdrop-blur-sm">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-500/15 text-indigo-400">
                <TrendingUp className="h-4 w-4" />
              </span>
              <p className="mt-3 text-lg font-bold text-white">Modo WAL</p>
              <p className="mt-0.5 text-xs text-slate-400">Transacciones ACID atómicas</p>
            </div>
          </div>
        </div>

        {/* Institutional Footer */}
        <div className="relative flex items-center justify-between text-xs text-slate-400 border-t border-slate-900 pt-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Control de Acceso RBAC Activo</span>
          </div>
          <span>Versión 2.4 Enterprise</span>
        </div>
      </section>

      {/* Right Column: Clean Executive Login Form */}
      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:px-12 xl:px-16">
        <div className="w-full max-w-md">
          {/* Mobile Header */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-600/20">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Plataforma Bancaria</p>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">SGP Finanzas</h1>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Iniciar Sesión
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Ingrese sus credenciales autorizadas para acceder al sistema.
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4.5">
            <div>
              <label htmlFor="login-user" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Usuario o Correo Institucional
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-user"
                  type="text"
                  value={usuario}
                  onChange={(event) => setUsuario(event.target.value)}
                  autoFocus={!usuario}
                  autoComplete="username"
                  placeholder="ej. jrodriguez"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Contraseña
                </label>
                <button
                  type="button"
                  onClick={() => setIsHelpOpen(true)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  ¿Olvidó su contraseña?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoFocus={Boolean(usuario)}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between py-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={rememberUser}
                  onChange={(event) => setRememberUser(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Recordar usuario en este equipo
              </label>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                <KeyRound className="h-3 w-3" /> RBAC
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <span>{isLoading ? 'Verificando acceso...' : 'Acceder al Sistema'}</span>
              <ArrowRight className={`h-4 w-4 ${isLoading ? 'animate-pulse' : ''}`} />
            </button>
          </form>

          {/* Compliance & Security Footer */}
          <div className="mt-8 border-t border-slate-200 pt-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
            <div className="flex items-center justify-center gap-1.5 font-medium">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Conexión cifrada PBKDF2 institucional</span>
            </div>
            <p className="mt-2 text-[11px]">
              © {new Date().getFullYear()} SGP Finanzas · Sistema de Gestión de Préstamos
            </p>
          </div>
        </div>
      </main>

      {/* Clean Support Modal (strictly contact channels, no credentials!) */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setIsHelpOpen(false)}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Headphones className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Soporte y Control de Acceso
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Las cuentas y contraseñas institucionales son administradas por el Administrador del Sistema conforme a las políticas de seguridad de la organización.
            </p>
            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Mesa de Ayuda TI:</span>
                <span className="font-mono">Extensión #4400</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Correo Electrónico:</span>
                <span className="font-mono">soporte@sgpfinanzas.com</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Horario de Atención:</span>
                <span>Lun - Vie, 8:00 AM - 6:00 PM</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsHelpOpen(false)}
              className="mt-5 h-10 w-full rounded-xl bg-slate-900 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
