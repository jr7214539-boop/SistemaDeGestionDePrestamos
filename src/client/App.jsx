import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calculator, 
  Receipt, 
  RefreshCcw, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  X,
  LogOut,
  BadgeDollarSign,
  ShieldCheck,
  Landmark,
  Sparkles
} from 'lucide-react';
import { DashboardView } from './views/DashboardView';
import { ClientesView } from './views/ClientesView';
import { AperturaPrestamosView } from './views/AperturaPrestamosView';
import { ReciboIngresosView } from './views/ReciboIngresosView';
import { RenovacionView } from './views/RenovacionView';
import { CajaView } from './views/CajaView';
import { LoginView } from './views/LoginView';
import { TiposPrestamoModal } from './components/TiposPrestamoModal';
import { UsuariosModal } from './components/UsuariosModal';
import { ContratoModal } from './components/ContratoModal';
import { api } from './services/api';

export function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sgp_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [currentView, setCurrentView] = useState('dashboard');
  const [isTiposModalOpen, setIsTiposModalOpen] = useState(false);
  const [isUsuariosModalOpen, setIsUsuariosModalOpen] = useState(false);
  const [contratoModalData, setContratoModalData] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Validar sesión activa en montaje
  useEffect(() => {
    if (currentUser) {
      api.getMe().then(res => {
        if (res.data) {
          setCurrentUser(res.data);
          localStorage.setItem('sgp_auth_user', JSON.stringify(res.data));
        }
      }).catch(() => {
        handleLogout();
      });
    }
  }, []);

  const handleLogout = () => {
    api.logout().catch(() => {});
    localStorage.removeItem('sgp_auth_token');
    localStorage.removeItem('sgp_auth_user');
    setCurrentUser(null);
    setCurrentView('dashboard');
    addToast('Sesión cerrada correctamente.', 'info');
  };

  const addToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  if (!currentUser) {
    return <LoginView onLoginSuccess={setCurrentUser} onNotify={addToast} />;
  }

  // Lista de navegación según el rol del usuario
  const allNavItems = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard, roles: ['Administrador', 'Oficial', 'Cajero'] },
    { id: 'clientes', label: 'Clientes', icon: Users, roles: ['Administrador', 'Oficial'] },
    { id: 'apertura', label: 'Préstamos', icon: Calculator, roles: ['Administrador', 'Oficial'] },
    { id: 'recibos', label: 'Cobranza', icon: Receipt, roles: ['Administrador', 'Cajero'] },
    { id: 'renovacion', label: 'Renovaciones', icon: RefreshCcw, roles: ['Administrador', 'Oficial'] },
    { id: 'caja', label: 'Caja', icon: BadgeDollarSign, roles: ['Administrador', 'Cajero'] },
  ];

  const navItems = allNavItems.filter(item => item.roles.includes(currentUser.rol));

  // Iniciales para la Sesión AG
  const initials = currentUser.nombre
    ? currentUser.nombre.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'AG';

  const renderView = () => {
    if (currentView === 'dashboard') {
      return (
        <DashboardView 
          onNavigate={setCurrentView} 
          onNotify={addToast} 
          onOpenContrato={(p) => setContratoModalData(p)}
          currentUser={currentUser}
        />
      );
    }
    if (currentView === 'clientes') return <ClientesView onNotify={addToast} />;
    if (currentView === 'apertura') {
      return (
        <AperturaPrestamosView 
          onNotify={addToast} 
          onNavigate={setCurrentView} 
          onOpenContrato={(p) => setContratoModalData(p)}
        />
      );
    }
    if (currentView === 'recibos') return <ReciboIngresosView onNotify={addToast} />;
    if (currentView === 'renovacion') return <RenovacionView onNotify={addToast} onNavigate={setCurrentView} />;
    if (currentView === 'caja') return <CajaView onNotify={addToast} />;
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 selection:bg-indigo-500 selection:text-white">
      {/* =========================================================================
          BARRA DE NAVEGACIÓN SUPERIOR FLOTANTE CIRCULAR FIJA AL TOPE (GLASSMORPHIC DOCK)
          ========================================================================= */}
      <header className="fixed top-0 left-0 right-0 z-50 w-full no-print pointer-events-none">
        {/* Cortina superior protectora para evitar desborde al hacer scroll */}
        <div className="w-full bg-gradient-to-b from-[#f8fafc] via-[#f8fafc]/95 to-transparent pt-2.5 pb-4 px-3 sm:px-6">
          <div className="max-w-7xl mx-auto pointer-events-auto">
            <div className="floating-navbar h-16 px-3 sm:px-5 flex items-center justify-between gap-3">
              {/* Brand: Nexo Crédito */}
              <button 
                type="button" 
                onClick={() => setCurrentView('dashboard')} 
                className="flex items-center space-x-2.5 shrink-0 text-left cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-blue-500 flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
                  <Landmark className="w-4.5 h-4.5" strokeWidth={2.4} />
                </div>
                <div>
                  <span className="block text-sm font-black text-slate-900 tracking-tight leading-none">
                    Nexo Crédito
                  </span>
                  <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-indigo-600 mt-0.5">
                    SGP Préstamos
                  </span>
                </div>
              </button>

              {/* Enlaces de Navegación Flotantes con Indicador Activo Luminoso */}
              <nav className="hidden md:flex items-center space-x-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCurrentView(item.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-600/30'
                          : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100/70'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Controles Utilitarios y Sesión AG */}
              <div className="flex items-center space-x-2 shrink-0">
                {/* Auxiliar: Tipos de Préstamo */}
                {['Administrador', 'Oficial'].includes(currentUser.rol) && (
                  <button
                    type="button"
                    onClick={() => setIsTiposModalOpen(true)}
                    className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 text-xs font-semibold shadow-xs transition-all cursor-pointer"
                    title="Mantenimiento Auxiliar de Tipos de Préstamo"
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Tipos</span>
                  </button>
                )}

                {/* Administrador: Gestión de Usuarios */}
                {currentUser.rol === 'Administrador' && (
                  <button
                    type="button"
                    onClick={() => setIsUsuariosModalOpen(true)}
                    className="hidden lg:grid w-8 h-8 place-items-center rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 shadow-xs transition-all cursor-pointer"
                    title="Gestión de Usuarios y Roles (RBAC)"
                  >
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  </button>
                )}

                {/* Sesión AG (Píldora Flotante del Usuario) */}
                <div className="flex items-center space-x-2 pl-2 border-l border-slate-200/80">
                  <div 
                    className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs"
                    title={`Sesión activa: ${currentUser.rol}`}
                  >
                    {initials}
                  </div>
                  <div className="hidden xl:block text-left text-xs leading-tight">
                    <p className="font-bold text-slate-900 leading-none truncate max-w-36">{currentUser.nombre}</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5 capitalize">{currentUser.rol}</p>
                  </div>

                  {/* Botón Cerrar Sesión */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-8 h-8 rounded-xl grid place-items-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                    title="Cerrar Sesión"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Barra de Navegación Flotante Móvil (< md) */}
            <div className="md:hidden flex overflow-x-auto mt-2 px-2 py-1.5 floating-navbar space-x-1 scrollbar-none shadow-md">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentView(item.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${
                      isActive 
                        ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs' 
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================================
          CONTENEDOR PRINCIPAL DE VISTA (CON MARGEN SUPERIOR PARA COMPENSAR BARRA FIJA)
          ========================================================================= */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-28 sm:pt-28 md:pt-24 pb-12">
        {renderView()}
      </main>

      {/* Footer Flotante Sutil */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 w-full py-4 text-center text-xs text-slate-400 no-print">
        <p>
          Nexo Crédito • Sistema de Gestión de Préstamos (SGP) • Control de Acceso por Roles (RBAC): <strong>{currentUser.rol}</strong>
        </p>
      </footer>

      {/* Modales Auxiliares Globales */}
      <TiposPrestamoModal
        isOpen={isTiposModalOpen}
        onClose={() => setIsTiposModalOpen(false)}
        onNotify={addToast}
      />

      <UsuariosModal
        isOpen={isUsuariosModalOpen}
        onClose={() => setIsUsuariosModalOpen(false)}
        onNotify={addToast}
      />

      <ContratoModal
        isOpen={Boolean(contratoModalData)}
        onClose={() => setContratoModalData(null)}
        prestamo={contratoModalData}
      />

      {/* Notificaciones Flotantes (Toasts Glassmorphic) */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-2 max-w-sm pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto p-4 rounded-2xl shadow-xl backdrop-blur-xl border flex items-start space-x-3 transition-all ${
              t.type === 'success'
                ? 'bg-slate-900/90 text-white border-slate-700/80 shadow-emerald-500/10'
                : t.type === 'error'
                ? 'bg-rose-950/90 text-rose-100 border-rose-800/80 shadow-rose-500/10'
                : 'bg-indigo-950/90 text-indigo-100 border-indigo-800/80 shadow-indigo-500/10'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {t.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />}
            <div className="flex-1 text-xs leading-relaxed font-medium">{t.message}</div>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
