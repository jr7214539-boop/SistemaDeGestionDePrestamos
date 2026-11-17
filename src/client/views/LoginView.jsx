import React, { useState } from 'react';
import { 
  Lock, 
  User, 
  ShieldCheck, 
  ArrowRight, 
  Building2, 
  AlertCircle,
  Briefcase,
  BadgeDollarSign
} from 'lucide-react';
import { api } from '../services/api';

export const LoginView = ({ onLoginSuccess, onNotify }) => {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!usuario.trim() || !password.trim()) {
      setError('Por favor ingrese usuario y contraseña.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const res = await api.login(usuario.trim(), password.trim());
      localStorage.setItem('sgp_auth_token', res.data.token);
      localStorage.setItem('sgp_auth_user', JSON.stringify(res.data.user));
      if (onNotify) onNotify(`¡Bienvenido(a), ${res.data.user.nombre}!`, 'success');
      onLoginSuccess(res.data.user);
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión.');
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fillQuickCredentials = (u, p) => {
    setUsuario(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 selection:bg-indigo-500 selection:text-white">
      {/* Background Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 mb-4 ring-8 ring-indigo-500/10">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">SGP Finanzas</h1>
          <p className="text-sm text-slate-400 mt-1">Sistema de Gestión de Préstamos Personales</p>
        </div>

        {/* Card */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-7 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-700/60">
            <div>
              <h2 className="text-base font-bold text-white">Inicio de Sesión</h2>
              <p className="text-xs text-slate-400">Control de Acceso Seguro (RBAC)</p>
            </div>
            <div className="p-2 bg-slate-700/50 rounded-xl text-indigo-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Usuario o Correo</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  placeholder="ej. admin o cajero"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              <span>{isLoading ? 'Autenticando...' : 'Acceder al Sistema'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Pickers */}
          <div className="mt-6 pt-5 border-t border-slate-700/60">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2.5 text-center">
              Perfiles de Prueba Rápidos:
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillQuickCredentials('admin', 'admin123')}
                className="p-2 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-left transition-all border border-slate-600/50 group cursor-pointer"
              >
                <div className="flex items-center space-x-1.5 text-indigo-400 mb-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold text-white group-hover:text-indigo-300">Admin</span>
                </div>
                <p className="text-[10px] text-slate-400">Total</p>
              </button>

              <button
                type="button"
                onClick={() => fillQuickCredentials('oficial', 'oficial123')}
                className="p-2 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-left transition-all border border-slate-600/50 group cursor-pointer"
              >
                <div className="flex items-center space-x-1.5 text-blue-400 mb-0.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold text-white group-hover:text-blue-300">Oficial</span>
                </div>
                <p className="text-[10px] text-slate-400">Créditos</p>
              </button>

              <button
                type="button"
                onClick={() => fillQuickCredentials('cajero', 'cajero123')}
                className="p-2 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-left transition-all border border-slate-600/50 group cursor-pointer"
              >
                <div className="flex items-center space-x-1.5 text-emerald-400 mb-0.5">
                  <BadgeDollarSign className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold text-white group-hover:text-emerald-300">Cajero</span>
                </div>
                <p className="text-[10px] text-slate-400">Cobranza</p>
              </button>
            </div>
          </div>
        </div>

        {/* Security Footer */}
        <p className="text-center text-xs text-slate-500 mt-6">
          🔒 Conexión cifrada con PBKDF2 y claves de auditoría activas.
        </p>
      </div>
    </div>
  );
};
