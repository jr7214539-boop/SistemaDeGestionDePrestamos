import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  User, 
  ShieldCheck, 
  ArrowRight, 
  Building2, 
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
  X,
  CheckCircle2,
  KeyRound
} from 'lucide-react';
import { api } from '../services/api';

export const LoginView = ({ onLoginSuccess, onNotify }) => {
  const [usuario, setUsuario] = useState(() => localStorage.getItem('sgp_remembered_user') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(() => Boolean(localStorage.getItem('sgp_remembered_user')));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!usuario.trim() || !password.trim()) {
      setError('Por favor ingrese su usuario y contraseña.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const res = await api.login(usuario.trim(), password.trim());
      
      // Manejar "Recordar usuario"
      if (rememberUser) {
        localStorage.setItem('sgp_remembered_user', usuario.trim());
      } else {
        localStorage.removeItem('sgp_remembered_user');
      }

      localStorage.setItem('sgp_auth_token', res.data.token);
      localStorage.setItem('sgp_auth_user', JSON.stringify(res.data.user));
      if (onNotify) onNotify(`Sesión iniciada correctamente. Bienvenido(a), ${res.data.user.nombre}.`, 'success');
      onLoginSuccess(res.data.user);
    } catch (err) {
      setError(err.message || 'Credenciales incorrectas o usuario inactivo.');
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-between p-4 selection:bg-indigo-600 selection:text-white relative overflow-hidden">
      {/* Background Ambient Lighting */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-48 -left-48 w-[32rem] h-[32rem] bg-indigo-600/15 rounded-full blur-[128px]"></div>
        <div className="absolute top-1/2 -right-48 w-[28rem] h-[28rem] bg-blue-600/10 rounded-full blur-[128px]"></div>
        <div className="absolute -bottom-48 left-1/3 w-[30rem] h-[30rem] bg-emerald-600/10 rounded-full blur-[128px]"></div>
      </div>

      {/* Top Spacer */}
      <div className="w-full h-8"></div>

      {/* Center Auth Container */}
      <div className="w-full max-w-md relative z-10 my-auto">
        {/* Institutional Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3.5 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-xl shadow-indigo-600/25 mb-4 ring-1 ring-white/20">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">SGP Finanzas</h1>
          <p className="text-xs text-slate-400 font-medium tracking-wide uppercase mt-1">
            Plataforma Institucional de Crédito y Cobranzas
          </p>
        </div>

        {/* Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Acceso Corporativo</h2>
              <p className="text-xs text-slate-400">Identifíquese con sus credenciales autorizadas</p>
            </div>
            <div className="p-2.5 bg-slate-800/80 rounded-xl text-indigo-400 border border-slate-700/50">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Usuario o Correo Institucional
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  placeholder="ej. admin o correo corporativo"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  autoFocus={!usuario}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">Contraseña</label>
                <button
                  type="button"
                  onClick={() => setIsHelpOpen(true)}
                  className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                >
                  ¿Problemas de acceso?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono"
                  autoFocus={Boolean(usuario)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer p-1"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center space-x-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberUser}
                  onChange={(e) => setRememberUser(e.target.checked)}
                  className="w-4 h-4 rounded-md border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900"
                />
                <span className="text-xs text-slate-400 font-medium">Recordar usuario</span>
              </label>

              <div className="flex items-center space-x-1 text-[11px] text-slate-500">
                <KeyRound className="w-3 h-3 text-slate-400" />
                <span>Auditoría RBAC</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              <span>{isLoading ? 'Autenticando...' : 'Iniciar Sesión'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Corporate Compliance & Security Footer */}
      <footer className="w-full max-w-xl text-center py-6 text-slate-500 text-xs relative z-10 space-y-1.5">
        <p className="text-[11px] text-slate-400 flex items-center justify-center space-x-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Acceso restringido y auditado. Cumplimiento con estándares de seguridad bancaria.</span>
        </p>
        <p className="text-[10px] text-slate-600">
          © {new Date().getFullYear()} SGP Finanzas. Todos los derechos reservados. El uso no autorizado de este sistema está penado por la ley.
        </p>
      </footer>

      {/* Modal Institucional de Asistencia de Credenciales */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 text-slate-200 shadow-2xl relative">
            <button
              onClick={() => setIsHelpOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/20">
                <HelpCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Directorio de Cuentas Institucionales</h3>
                <p className="text-xs text-slate-400">Roles del Sistema de Gestión de Préstamos</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Para entornos de evaluación y auditoría institucional, el sistema cuenta con los siguientes perfiles configurados:
            </p>

            <div className="space-y-2.5 text-xs font-mono">
              <div 
                onClick={() => { setUsuario('admin'); setPassword('admin123'); setIsHelpOpen(false); }}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-indigo-500/50 transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-indigo-400 font-sans group-hover:text-indigo-300">Administrador General</span>
                  <span className="text-[10px] font-sans px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">Control Total</span>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">Usuario: <span className="font-mono text-white">admin</span> / Contraseña: <span className="font-mono text-white">admin123</span></p>
              </div>

              <div 
                onClick={() => { setUsuario('oficial'); setPassword('oficial123'); setIsHelpOpen(false); }}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-blue-500/50 transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-blue-400 font-sans group-hover:text-blue-300">Oficial de Crédito</span>
                  <span className="text-[10px] font-sans px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">Créditos & Clientes</span>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">Usuario: <span className="font-mono text-white">oficial</span> / Contraseña: <span className="font-mono text-white">oficial123</span></p>
              </div>

              <div 
                onClick={() => { setUsuario('cajero'); setPassword('cajero123'); setIsHelpOpen(false); }}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-emerald-400 font-sans group-hover:text-emerald-300">Cajero Operativo</span>
                  <span className="text-[10px] font-sans px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">Cobranza & Caja</span>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">Usuario: <span className="font-mono text-white">cajero</span> / Contraseña: <span className="font-mono text-white">cajero123</span></p>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
