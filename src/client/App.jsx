import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, Calculator, Receipt, RefreshCcw, Layers,
  CheckCircle2, AlertCircle, Info, X, LogOut, BadgeDollarSign,
  ShieldCheck, ChevronRight, Menu, Landmark,
  Sun, Moon, PlusCircle,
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [contratoModalData, setContratoModalData] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('sgp_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Validar sesión activa en montaje
  useEffect(() => {
    if (currentUser) {
      api.getMe().then((res) => {
        if (res.data) {
          setCurrentUser(res.data);
          localStorage.setItem('sgp_auth_user', JSON.stringify(res.data));
        }
      }).catch(() => handleLogout());
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('sgp_theme', theme);
  }, [theme]);

  const addToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), 4500);
  };

  const handleLogout = () => {
    api.logout().catch(() => {});
    localStorage.removeItem('sgp_auth_token');
    localStorage.removeItem('sgp_auth_user');
    setCurrentUser(null);
    setCurrentView('dashboard');
    addToast('Sesión cerrada correctamente.', 'info');
  };

  if (!currentUser) {
    return (
      <LoginView
        onLoginSuccess={setCurrentUser}
        onNotify={addToast}
        theme={theme}
        onToggleTheme={() => setTheme((value) => value === 'dark' ? 'light' : 'dark')}
      />
    );
  }

  // Secciones de navegación
  const operacionesItems = [
    { id: 'dashboard', label: 'Tablero Principal', icon: LayoutDashboard, roles: ['Administrador', 'Oficial', 'Cajero'] },
    { id: 'clientes', label: 'Clientes y Garantes', icon: Users, roles: ['Administrador', 'Oficial'] },
    { id: 'apertura', label: 'Apertura de Préstamos', icon: Calculator, roles: ['Administrador', 'Oficial'] },
    { id: 'recibos', label: 'Recibos y Cobranzas', icon: Receipt, roles: ['Administrador', 'Cajero'] },
    { id: 'renovacion', label: 'Renovaciones', icon: RefreshCcw, roles: ['Administrador', 'Oficial'] },
  ].filter((item) => item.roles.includes(currentUser.rol));

  const tesoreriaItems = [
    { id: 'caja', label: 'Arqueo de Caja', icon: BadgeDollarSign, roles: ['Administrador', 'Cajero'] },
  ].filter((item) => item.roles.includes(currentUser.rol));

  const initials = currentUser.nombre
    ? currentUser.nombre.split(' ').map((name) => name[0]).join('').slice(0, 2).toUpperCase()
    : 'US';

  const changeView = (view) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
  };

  const currentViewDetails = [
    ...operacionesItems,
    ...tesoreriaItems
  ].find((item) => item.id === currentView) || { label: 'Tablero Principal', icon: LayoutDashboard };

  const renderView = () => {
    if (currentView === 'dashboard') {
      return (
        <DashboardView
          onNavigate={changeView}
          onNotify={addToast}
          onOpenContrato={setContratoModalData}
          currentUser={currentUser}
        />
      );
    }
    if (currentView === 'clientes') return <ClientesView onNotify={addToast} />;
    if (currentView === 'apertura') return <AperturaPrestamosView onNotify={addToast} onNavigate={changeView} onOpenContrato={setContratoModalData} />;
    if (currentView === 'recibos') return <ReciboIngresosView onNotify={addToast} />;
    if (currentView === 'renovacion') return <RenovacionView onNotify={addToast} onNavigate={changeView} />;
    if (currentView === 'caja') return <CajaView onNotify={addToast} />;
    return null;
  };

  const CurrentIcon = currentViewDetails.icon;

  const fechaHoy = new Intl.DateTimeFormat('es-DO', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date());

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-[#0b0f19] dark:text-slate-100 flex flex-col lg:flex-row selection:bg-indigo-100 selection:text-indigo-900">
      {/* =========================================================================
          Desktop Left Sidebar (Mercury / Stripe style)
          ========================================================================= */}
      <aside className="hidden lg:flex lg:flex-col fixed inset-y-0 left-0 w-64 xl:w-72 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 z-30 select-none">
        {/* Brand Header */}
        <div className="h-18 px-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-600/20">
              <Landmark className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Finanzas</p>
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">SGP Préstamos</h1>
            </div>
          </div>
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            WAL
          </span>
        </div>

        {/* Navigation Categories */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
          {/* Section: Operaciones */}
          <div>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Operaciones
            </p>
            <nav className="space-y-1">
              {operacionesItems.map((item) => {
                const Icon = item.icon;
                const active = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeView(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 shadow-xs dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Section: Tesorería */}
          {tesoreriaItems.length > 0 && (
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Tesorería
              </p>
              <nav className="space-y-1">
                {tesoreriaItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeView(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-indigo-50 text-indigo-700 shadow-xs dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          {/* Section: Configuración & Catálogos */}
          <div>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Administración
            </p>
            <nav className="space-y-1">
              {['Administrador', 'Oficial'].includes(currentUser.rol) && (
                <button
                  type="button"
                  onClick={() => setIsTiposModalOpen(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200 transition cursor-pointer"
                >
                  <Layers className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <span className="truncate">Tipos de Préstamo</span>
                </button>
              )}

              {currentUser.rol === 'Administrador' && (
                <button
                  type="button"
                  onClick={() => setIsUsuariosModalOpen(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200 transition cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <span className="truncate">Gestión de Usuarios</span>
                </button>
              )}
            </nav>
          </div>
        </div>

        {/* User Card & Controls at bottom */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold dark:bg-indigo-950/70 dark:text-indigo-300">
                {initials}
              </span>
              <div className="min-w-0 truncate">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{currentUser.nombre}</p>
                <p className="text-[10px] text-slate-400 truncate">{currentUser.rol}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setTheme((v) => v === 'dark' ? 'light' : 'dark')}
                className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
                title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="grid h-7 w-7 place-items-center rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          Mobile Header & Drawer (< lg screens)
          ========================================================================= */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 h-16 flex items-center justify-between no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300 cursor-pointer"
            aria-label="Abrir menú"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white">
              <Landmark className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">SGP Préstamos</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme((v) => v === 'dark' ? 'light' : 'dark')}
            className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 text-rose-500 dark:border-rose-900/60 dark:text-rose-400 cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[80vw] bg-white dark:bg-slate-900 h-full p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Navegación</span>
                <button type="button" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {[...operacionesItems, ...tesoreriaItems].map((item) => {
                  const Icon = item.icon;
                  const active = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeView(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                        active ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold dark:bg-rose-950/40 dark:text-rose-300"
              >
                <LogOut className="h-4 w-4" /> Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          Main Content Layout (Desktop Offset: lg:pl-64 xl:pl-72)
          ========================================================================= */}
      <div className="flex-1 lg:pl-64 xl:pl-72 flex flex-col min-h-screen">
        {/* Sticky Desktop Top Bar */}
        <div className="hidden lg:flex sticky top-0 z-20 h-18 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 xl:px-8 items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <CurrentIcon className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                {currentViewDetails.label}
              </h2>
              <p className="text-[11px] text-slate-400 capitalize">{fechaHoy}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {['Administrador', 'Oficial'].includes(currentUser.rol) && currentView !== 'apertura' && (
              <button
                type="button"
                onClick={() => changeView('apertura')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Nuevo Préstamo</span>
              </button>
            )}

            {['Administrador', 'Cajero'].includes(currentUser.rol) && currentView !== 'recibos' && (
              <button
                type="button"
                onClick={() => changeView('recibos')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                <span>Cobranza</span>
              </button>
            )}
          </div>
        </div>

        {/* Page Content View */}
        <main className="flex-1 w-full max-w-[1500px] mx-auto p-4 sm:p-6 lg:p-8">
          {renderView()}
        </main>
      </div>

      {/* Global Modals */}
      <TiposPrestamoModal isOpen={isTiposModalOpen} onClose={() => setIsTiposModalOpen(false)} onNotify={addToast} />
      <UsuariosModal isOpen={isUsuariosModalOpen} onClose={() => setIsUsuariosModalOpen(false)} onNotify={addToast} />
      <ContratoModal isOpen={Boolean(contratoModalData)} onClose={() => setContratoModalData(null)} prestamo={contratoModalData} />

      {/* Modern Floating Toasts */}
      <div className="fixed bottom-5 right-5 z-[70] flex max-w-sm flex-col gap-2 pointer-events-none no-print">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-xl transition-all ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/80 dark:text-emerald-200'
                : toast.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/80 dark:text-rose-200'
                : 'border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
            {toast.type === 'error' && <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-400" />}
            {toast.type === 'info' && <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-indigo-600 dark:text-indigo-400" />}
            <p className="flex-1 text-xs leading-relaxed font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
