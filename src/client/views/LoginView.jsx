import React, { useState } from 'react';
import { 
  Lock, 
  User, 
  ShieldCheck, 
  ArrowRight, 
  Landmark, 
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Calculator,
  Receipt,
  RefreshCcw,
  CheckCircle2,
  Building2,
  Phone,
  Mail,
  MapPin,
  TrendingUp,
  Cpu
} from 'lucide-react';
import { api } from '../services/api';

export const LoginView = ({ onLoginSuccess, onNotify }) => {
  const [usuario, setUsuario] = useState(() => localStorage.getItem('sgp_remembered_user') || 'admin');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(() => Boolean(localStorage.getItem('sgp_remembered_user')));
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
      if (rememberUser) {
        localStorage.setItem('sgp_remembered_user', usuario.trim());
      } else {
        localStorage.removeItem('sgp_remembered_user');
      }
      localStorage.setItem('sgp_auth_token', res.data.token);
      localStorage.setItem('sgp_auth_user', JSON.stringify(res.data.user));
      if (onNotify) onNotify(`¡Bienvenido(a), ${res.data.user.nombre}!`, 'success');
      onLoginSuccess(res.data.user);
    } catch (err) {
      setError(err.message || 'Credenciales incorrectas o usuario no autorizado.');
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = (user, pass) => {
    setUsuario(user);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Luces Ambientales de Fondo y Nebulosas de Profundidad */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[550px] h-[550px] bg-blue-600/15 rounded-full blur-[130px]" />
        <div className="absolute -bottom-40 left-1/3 w-[650px] h-[650px] bg-emerald-500/10 rounded-full blur-[150px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#312e81_1px,transparent_1px)] [background-size:32px_32px] opacity-20" />
      </div>

      {/* Contenedor Principal: Split-Screen Corporativo */}
      <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 min-h-screen relative z-10">
        
        {/* =====================================================================
            SECCIÓN IZQUIERDA: SHOWCASE DE LA EMPRESA & PLATAFORMA (7 Cols)
            ===================================================================== */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-16 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-gradient-to-b from-slate-900/60 via-slate-900/40 to-slate-950/80 backdrop-blur-xl">
          {/* Header Superior Corporativo */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8 sm:mb-12">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 ring-4 ring-indigo-500/15">
                  <Landmark className="w-6 h-6" strokeWidth={2.4} />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xl font-black text-white tracking-tight">Nexo Crédito</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      SGP Core
                    </span>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    Finanzas & Soluciones de Crédito
                  </p>
                </div>
              </div>

              {/* Status Pill en Vivo */}
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-800/60 border border-slate-700/60 text-xs text-slate-300 backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[11px] font-medium text-emerald-400 font-mono">Modo WAL Activo • 100% Operativo</span>
              </div>
            </div>

            {/* Titular Principal & Propuesta de Valor */}
            <div className="max-w-2xl space-y-4 mb-8 sm:mb-12">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Infraestructura Financiera de Préstamos Personales</span>
              </div>
              <h1 className="text-3xl sm:text-4xl xl:text-5xl font-black text-white tracking-tight leading-[1.15]">
                Gestión crediticia precisa, <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-indigo-400 via-blue-400 to-teal-300 bg-clip-text text-transparent">
                  automatizada al céntimo
                </span>.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl font-normal">
                Plataforma integral para originación de préstamos, cálculo de amortización con $0.00 de balance residual, cobranza en cascada por prelación legal y renovación atómica de cartera.
              </p>
            </div>

            {/* Pilares / Características Destacadas de la Empresa */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl">
              {/* Tarjeta 1 */}
              <div className="p-4.5 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm hover:bg-slate-800/60 transition-all hover:border-indigo-500/30 group">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Calculator className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white mb-1">Amortización 3 Vías</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Francés (Insoluto), Absoluto y Saldo Fijo, con 9 frecuencias de plazo y ajuste al céntimo.
                </p>
              </div>

              {/* Tarjeta 2 */}
              <div className="p-4.5 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm hover:bg-slate-800/60 transition-all hover:border-emerald-500/30 group">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Receipt className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white mb-1">Cobranza Auditada</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Prelación legal estricta, emisión de recibos térmicos POS 80mm y documentos formales A4.
                </p>
              </div>

              {/* Tarjeta 3 */}
              <div className="p-4.5 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm hover:bg-slate-800/60 transition-all hover:border-blue-500/30 group">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <RefreshCcw className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white mb-1">Renovación Atómica</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Unificación de 1 a 3 préstamos activos en una sola transacción ACID con condonación selectiva.
                </p>
              </div>
            </div>
          </div>

          {/* Información Institucional de la Empresa & Ubicación */}
          <div className="pt-8 mt-8 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
              <div className="space-y-1">
                <p className="font-bold text-slate-200 flex items-center space-x-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Nexo Crédito Dominicana S.R.L.</span>
                  <span className="text-slate-500">•</span>
                  <span className="font-mono text-slate-400">RNC: 1-01-99999-1</span>
                </p>
                <p className="flex items-center space-x-1.5 text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>Av. 27 de Febrero, Torre Financiera, Santo Domingo, R.D.</span>
                </p>
              </div>

              <div className="flex items-center space-x-4 text-slate-400">
                <span className="flex items-center space-x-1">
                  <Phone className="w-3 h-3 text-slate-500" />
                  <span>(809) 555-0000</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Mail className="w-3 h-3 text-slate-500" />
                  <span>contacto@nexocredito.com</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================================
            SECCIÓN DERECHA: PORTAL DE ACCESO Y FORMULARIO (5 Cols)
            ===================================================================== */}
        <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-12 relative">
          <div className="w-full max-w-md space-y-6">
            
            {/* Tarjeta Flotante Futurista */}
            <div className="bg-slate-900/90 border border-slate-700/70 rounded-3xl p-7 sm:p-8 shadow-2xl backdrop-blur-2xl relative overflow-hidden">
              
              {/* Resplandor decorativo interno */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

              {/* Cabecera del Formulario */}
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-800">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Portal Operativo</span>
                  <h2 className="text-2xl font-black text-white tracking-tight">Iniciar Sesión</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Ingresa tus credenciales autorizadas</p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shadow-inner">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>

              {/* Mensaje de Error */}
              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center space-x-2 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Formulario de Login */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                    Usuario o Correo
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={usuario}
                      onChange={(e) => setUsuario(e.target.value)}
                      placeholder="admin o cajero"
                      className="w-full pl-10 pr-4 py-3 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-medium"
                      autoFocus={!usuario}
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Contraseña
                    </label>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-11 py-3 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-mono"
                      autoFocus={Boolean(usuario)}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1 cursor-pointer transition-colors"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-1">
                  <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberUser}
                      onChange={(e) => setRememberUser(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900"
                    />
                    <span>Recordar usuario en este equipo</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 cursor-pointer"
                >
                  <span>{isLoading ? 'Verificando credenciales...' : 'Acceder al Sistema'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Botones de Acceso Rápido para Pruebas / Demostración RBAC */}
              <div className="mt-6 pt-5 border-t border-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
                  Accesos Rápidos de Prueba (Roles RBAC):
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('admin', 'admin123')}
                    className="py-1.5 px-2 rounded-lg bg-slate-800/60 hover:bg-indigo-600/20 border border-slate-700/60 hover:border-indigo-500/40 text-slate-300 hover:text-indigo-300 text-[11px] font-semibold transition-all cursor-pointer text-center"
                    title="Administrador General (Acceso Total)"
                  >
                    👑 Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickFill('oficial', 'oficial123')}
                    className="py-1.5 px-2 rounded-lg bg-slate-800/60 hover:bg-blue-600/20 border border-slate-700/60 hover:border-blue-500/40 text-slate-300 hover:text-blue-300 text-[11px] font-semibold transition-all cursor-pointer text-center"
                    title="Oficial de Crédito (Clientes, Préstamos, Renovaciones)"
                  >
                    📋 Oficial
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickFill('cajero', 'cajero123')}
                    className="py-1.5 px-2 rounded-lg bg-slate-800/60 hover:bg-emerald-600/20 border border-slate-700/60 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 text-[11px] font-semibold transition-all cursor-pointer text-center"
                    title="Cajero de Sucursal (Cobranzas y Arqueo de Caja)"
                  >
                    💵 Cajero
                  </button>
                </div>
              </div>
            </div>

            {/* Pie de Seguridad y Garantía Tecnológica */}
            <div className="text-center space-y-1 text-xs text-slate-500">
              <p className="flex items-center justify-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Cifrado PBKDF2 (SHA-512) • Sesión Protegida con Token en Memoria</span>
              </p>
              <p className="text-[11px] text-slate-600">
                Transacciones financieras auditadas en base de datos SQLite ACID WAL
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
