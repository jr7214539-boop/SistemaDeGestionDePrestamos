import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calculator, 
  Receipt, 
  RefreshCcw, 
  Layers, 
  Bell, 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  X,
  CreditCard,
  Building2,
  LogOut,
  UserCheck,
  BadgeDollarSign,
  ShieldCheck,
  FileText,
  ChevronDown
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
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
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

  // Si no está autenticado, mostrar pantalla de Login
  if (!currentUser) {
    return <LoginView onLoginSuccess={setCurrentUser} onNotify={addToast} />;
  }

  // Lista de navegación según el rol del usuario
  const allNavItems = [
    { id: 'dashboard', label: 'Tablero Principal', icon: LayoutDashboard, roles: ['Administrador', 'Oficial', 'Cajero'] },
    { id: 'clientes', label: 'Clientes y Garantes', icon: Users, roles: ['Administrador', 'Oficial'] },
    { id: 'apertura', label: 'Apertura de Préstamos', icon: Calculator, roles: ['Administrador', 'Oficial'] },
    { id: 'recibos', label: 'Recibos y Cobranzas', icon: Receipt, roles: ['Administrador', 'Cajero'] },
    { id: 'renovacion', label: 'Renovación de Préstamos', icon: RefreshCcw, roles: ['Administrador', 'Oficial'] },
    { id: 'caja', label: 'Arqueo de Caja', icon: BadgeDollarSign, roles: ['Administrador', 'Cajero'] },
  ];

  const navItems = allNavItems.filter(item => item.roles.includes(currentUser.rol));

  // Iniciales para el avatar
  const initials = currentUser.nombre
    ? currentUser.nombre.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'US';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setCurrentView('dashboard')}>
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-extrabold shadow-lg shadow-indigo-600/30">
              SGP
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 tracking-tight leading-none">
                Sistema de Préstamos
              </h1>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase mt-0.5">
                Finanzas & Microcréditos
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentView(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right User Profile Dropdown Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-2xl border border-slate-200/90 hover:bg-slate-50 transition-all cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <div className={`w-8 h-8 rounded-xl text-white font-bold text-xs flex items-center justify-center shadow-xs ${
                currentUser.rol === 'Administrador' ? 'bg-indigo-600' :
                currentUser.rol === 'Oficial' ? 'bg-blue-600' : 'bg-emerald-600'
              }`}>
                {initials}
              </div>
              <div className="hidden lg:block text-left text-xs">
                <p className="font-bold text-slate-900 leading-tight">{currentUser.nombre}</p>
                <p className="text-[10px] text-slate-500 font-semibold">{currentUser.rol}</p>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Card */}
            {isUserMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsUserMenuOpen(false)} 
                />
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 py-2 animate-fadeIn">
                  {/* User Profile Header */}
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900 leading-tight">{currentUser.nombre}</p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">{currentUser.correo || `${currentUser.usuario}@prestamos.com`}</p>
                    <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      currentUser.rol === 'Administrador' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60' :
                      currentUser.rol === 'Oficial' ? 'bg-blue-50 text-blue-700 border border-blue-200/60' :
                      'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                    }`}>
                      Rol: {currentUser.rol}
                    </span>
                  </div>

                  {/* Settings & Maintenance Actions */}
                  <div className="py-1">
                    {currentUser.rol === 'Administrador' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setIsUsuariosModalOpen(true);
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 flex items-center space-x-2.5 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div>
                          <span className="font-semibold block text-slate-800">Gestión de Usuarios</span>
                          <span className="text-[10px] text-slate-400 block">Control de roles y accesos RBAC</span>
                        </div>
                      </button>
                    )}

                    {['Administrador', 'Oficial'].includes(currentUser.rol) && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setIsTiposModalOpen(true);
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 flex items-center space-x-2.5 transition-colors cursor-pointer"
                      >
                        <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div>
                          <span className="font-semibold block text-slate-800">Tipos de Préstamo</span>
                          <span className="text-[10px] text-slate-400 block">Catálogo de productos crediticios</span>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Logout Button */}
                  <div className="border-t border-slate-100 pt-1 mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2.5 transition-colors cursor-pointer font-semibold"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="md:hidden flex overflow-x-auto px-4 py-2 border-t border-slate-100 space-x-1 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentView(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${
                  isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main View Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentView === 'dashboard' && (
          <DashboardView 
            onNavigate={setCurrentView} 
            onNotify={addToast} 
            onOpenContrato={(p) => setContratoModalData(p)}
          />
        )}
        {currentView === 'clientes' && <ClientesView onNotify={addToast} />}
        {currentView === 'apertura' && (
          <AperturaPrestamosView 
            onNotify={addToast} 
            onNavigate={setCurrentView} 
            onOpenContrato={(p) => setContratoModalData(p)}
          />
        )}
        {currentView === 'recibos' && <ReciboIngresosView onNotify={addToast} />}
        {currentView === 'renovacion' && <RenovacionView onNotify={addToast} onNavigate={setCurrentView} />}
        {currentView === 'caja' && <CajaView onNotify={addToast} />}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-400 no-print">
        <p>Sistema de Gestión de Préstamos Personales (SGP) • Control de Acceso por Roles: <strong>{currentUser.rol}</strong></p>
      </footer>

      {/* Auxiliary Modals */}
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

      {/* Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-2 max-w-sm pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto p-4 rounded-2xl shadow-xl border flex items-start space-x-3 transition-all animate-bounce-short ${
              t.type === 'success'
                ? 'bg-slate-900 text-white border-slate-800'
                : t.type === 'error'
                ? 'bg-rose-950 text-rose-100 border-rose-800'
                : 'bg-indigo-950 text-indigo-100 border-indigo-800'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {t.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />}
            <div className="flex-1 text-xs leading-relaxed">{t.message}</div>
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
