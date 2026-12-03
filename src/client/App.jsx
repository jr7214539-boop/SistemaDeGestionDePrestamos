import { useNotice } from './utils/noticeContext';
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import {
  RefreshCcw,
  LogOut,
  ChevronDown,
  KeyRound,
  Camera,
  User,
  Moon,
  Sun
} from 'lucide-react';
import NexoLogo from './components/NexoLogo';
import SgpIcon from './components/SgpIcon';
import { normalizeProfilePhoto } from './utils/profileAvatar';
import { DashboardView } from './views/DashboardView';
const ConsultaCarteraView = lazy(() => import('./views/ConsultaCarteraView'));
const ClientesView = lazy(() => import('./views/ClientesView').then(module => ({ default: module.ClientesView })));
const AperturaPrestamosView = lazy(() => import('./views/AperturaPrestamosView').then(module => ({ default: module.AperturaPrestamosView })));
const ReciboIngresosView = lazy(() => import('./views/ReciboIngresosView').then(module => ({ default: module.ReciboIngresosView })));
const RenovacionView = lazy(() => import('./views/RenovacionView').then(module => ({ default: module.RenovacionView })));
const CajaView = lazy(() => import('./views/CajaView').then(module => ({ default: module.CajaView })));
const LoginView = lazy(() => import('./views/LoginView').then(module => ({ default: module.LoginView })));
import { UsuariosModal } from './components/UsuariosModal';
import { ContratoModal } from './components/ContratoModal';
import {
  CambiarPasswordModal,
  CambiarFotoModal,
  PerfilDetallesModal
} from './components/PerfilModals';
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
  const [isAuthChecking, setIsAuthChecking] = useState(() => Boolean(localStorage.getItem('sgp_auth_token')));
  const [appTheme, setAppTheme] = useState(() => localStorage.getItem('sgp_theme') || 'light');

  const [navigationTarget, setNavigationTarget] = useState(null);
  const navigateTo = (view, id = null) => { setNavigationTarget(id ? { view, id } : null); setCurrentView(view); };
  const [currentView, setCurrentView] = useState('dashboard');
  const [isUsuariosModalOpen, setIsUsuariosModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isFotoModalOpen, setIsFotoModalOpen] = useState(false);
  const [isPerfilModalOpen, setIsPerfilModalOpen] = useState(false);
  const [contratoModalData, setContratoModalData] = useState(null);
  const addToast = useNotice();
  const userMenuRef = useRef(null);

  // Cerrar menú de usuario al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    document.documentElement.style.colorScheme = appTheme;
    document.documentElement.classList.toggle('sgp-theme-dark', appTheme === 'dark');
    document.documentElement.classList.toggle('sgp-theme-light', appTheme !== 'dark');
  }, [appTheme]);

  const toggleAppTheme = () => {
    setAppTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('sgp_theme', next);
      return next;
    });
  };

  // Validar sesión activa en montaje
  useEffect(() => {
    const token = localStorage.getItem('sgp_auth_token');
    if (!token) {
      localStorage.removeItem('sgp_auth_user');
      return;
    }

    api.getMe().then(res => {
      if (res.data) {
        setCurrentUser(res.data);
        localStorage.setItem('sgp_auth_user', JSON.stringify(res.data));
      }
    }).catch(() => {
      localStorage.removeItem('sgp_auth_token');
      localStorage.removeItem('sgp_auth_user');
      setCurrentUser(null);
    }).finally(() => {
      setIsAuthChecking(false);
    });
  }, []);

  const handleLogout = () => {
    api.logout().catch(() => { });
    localStorage.removeItem('sgp_auth_token');
    localStorage.removeItem('sgp_auth_user');
    setCurrentUser(null);
    setIsAuthChecking(false);
    setCurrentView('dashboard');
    setIsUserMenuOpen(false);
    addToast('Sesión cerrada correctamente.', 'info');
  };

  const handleUserUpdated = (updatedUser) => {
    setCurrentUser(prev => {
      const merged = { ...prev, ...updatedUser };
      localStorage.setItem('sgp_auth_user', JSON.stringify(merged));
      return merged;
    });
  };

  if (isAuthChecking) {
    return (
      <div className="nc-dashboard-state min-h-screen">
        <RefreshCcw className="animate-spin" />
        <p>Restaurando sesión segura…</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Suspense fallback={<div className="nc-dashboard-state min-h-screen" role="status">Cargando acceso…</div>}>
      <LoginView onLoginSuccess={setCurrentUser} onNotify={addToast} />
    </Suspense>;
  }

  // Lista de navegación según el rol del usuario
  const allNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['Administrador', 'Oficial', 'Cajero'] },
    { id: 'clientes', label: 'Clientes', icon: 'clients', roles: ['Administrador', 'Oficial'] },
    { id: 'apertura', label: 'Préstamos', icon: 'loans', roles: ['Administrador', 'Oficial'] },
    { id: 'recibos', label: 'Cobranza', icon: 'collections', roles: ['Administrador', 'Cajero'] },
    { id: 'renovacion', label: 'Renovaciones', icon: 'renewal', roles: ['Administrador', 'Oficial'] },
    { id: 'caja', label: 'Caja', icon: 'cash', roles: ['Administrador', 'Cajero'] },
    { id: 'consultas', label: 'Consultas', icon: 'audit', roles: ['Administrador', 'Oficial', 'Cajero'] },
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
          onNavigate={navigateTo}
          onNotify={addToast}
          onOpenContrato={(p) => setContratoModalData(p)}
          currentUser={currentUser}
        />
      );
    }
    if (currentView === 'consultas') return <ConsultaCarteraView currentUser={currentUser} onNotify={addToast} />;
    if (currentView === 'clientes') return <ClientesView onNotify={addToast} initialClientId={navigationTarget?.view === 'clientes' ? navigationTarget.id : null} />;
    if (currentView === 'apertura') {
      return (
        <AperturaPrestamosView currentUser={currentUser}
          onNotify={addToast}
          onNavigate={navigateTo}
          onOpenContrato={(p) => setContratoModalData(p)}
        />
      );
    }
    if (currentView === 'recibos') return <ReciboIngresosView onNotify={addToast} initialLoanId={navigationTarget?.view === 'recibos' ? navigationTarget.id : null} />;
    if (currentView === 'renovacion') return <RenovacionView onNotify={addToast} initialClientId={navigationTarget?.view === 'renovacion' ? navigationTarget.id : null} />;
    if (currentView === 'caja') return <CajaView onNotify={addToast} currentUser={currentUser} />;
    return null;
  };

  return (
    <div data-view={currentView} className={`app-shell ${appTheme === 'dark' ? 'theme-dark' : 'theme-light'} min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 selection:bg-emerald-700 selection:text-white`}>
      {/* =========================================================================
          BARRA DE NAVEGACIÓN SUPERIOR FLOTANTE CIRCULAR AL TOPE
          (Permanece en el tope superior y no baja con el scroll)
          ========================================================================= */}
      <header className="w-full no-print pt-3 sm:pt-4 pb-2 px-4 sm:px-6 lg:px-8">
        <div className="w-full mx-auto">
          <div className="floating-navbar relative h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Brand: Nexo Crédito */}
            <button
              type="button"
              onClick={() => setCurrentView('dashboard')}
              className="nc-header-brand relative flex flex-col items-center justify-center gap-0 shrink-0 text-left cursor-pointer group"
            >
              <NexoLogo wordmark size={44} theme="dark" className="shrink-0 group-hover:scale-[1.03] transition-transform" />
              <span className="nc-header-slogan">Gestión de préstamos</span>
            </button>

            {/* Enlaces de Navegación con Píldoras Circulares y Activo Luminoso */}
            <nav className="hidden lg:flex items-center space-x-1" aria-label="Navegación principal">
              {navItems.map((item) => {
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${isActive
                        ? 'nc-nav-active text-white'
                        : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100/70'
                      }`}
                  >
                    <SgpIcon name={item.icon} className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Controles Utilitarios y Sesión AG */}
            <div className="flex items-center space-x-2 shrink-0">
              {/* Administrador: Gestión de Usuarios */}
              {currentUser.rol === 'Administrador' && (
                <button
                  type="button"
                  onClick={() => setIsUsuariosModalOpen(true)}
                  className="hidden lg:grid w-8 h-8 place-items-center rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 shadow-xs transition-all cursor-pointer"
                  title="Gestión de Usuarios y Roles (RBAC)"
                >
                  <SgpIcon name="security" className="w-4 h-4 text-indigo-600" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleAppTheme}
                className="nc-app-theme-toggle"
                aria-label={appTheme === 'dark' ? 'Cambiar a fondo claro' : 'Cambiar a fondo oscuro'}
                title={appTheme === 'dark' ? 'Cambiar a fondo claro' : 'Cambiar a fondo oscuro'}
              >
                {appTheme === 'dark' ? <Sun /> : <Moon />}
              </button>

              {/* Menú de Usuario Desplegable */}
              <div className="relative pl-2 border-l border-slate-200/80" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(prev => !prev)}
                  className="nc-user-trigger flex items-center space-x-2 py-1 px-1.5 rounded-2xl hover:bg-slate-100/80 transition-all cursor-pointer group focus:outline-none"
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="true"
                  title="Opciones de cuenta y perfil"
                >
                  {/* Avatar con foto o iniciales */}
                  <div className="relative">
                    {normalizeProfilePhoto(currentUser.foto) ? (
                      <img
                        src={normalizeProfilePhoto(currentUser.foto)}
                        alt={currentUser.nombre}
                        className="w-8 h-8 rounded-full object-cover ring-2 ring-emerald-300/40 group-hover:ring-emerald-300 transition-all shadow-xs"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-full bg-emerald-800 text-white font-extrabold text-xs flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform"
                      >
                        {initials}
                      </div>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                  </div>

                  {/* Nombre y Rol */}
                  <div className="hidden xl:block text-left text-xs leading-tight">
                    <p className="font-bold text-slate-900 leading-none truncate max-w-36 group-hover:text-emerald-200 transition-colors">
                      {currentUser.nombre}
                    </p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5 capitalize">
                      {currentUser.rol}
                    </p>
                  </div>

                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180 text-emerald-200' : ''}`} />
                </button>

                {/* Dropdown Flotante Futurista */}
                {isUserMenuOpen && (
                  <div className="nc-user-menu absolute right-0 top-full mt-2 w-72 bg-[#fffdf9] rounded-2xl shadow-2xl border border-slate-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    {/* Tarjeta de Encabezado de Usuario */}
                    <div className="px-4 py-3 border-b border-slate-100 bg-[#f5f3ed]">
                      <div className="flex items-center space-x-3">
                        {normalizeProfilePhoto(currentUser.foto) ? (
                          <img
                            src={normalizeProfilePhoto(currentUser.foto)}
                            alt={currentUser.nombre}
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-emerald-700/30 shadow-sm"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-emerald-800 text-white font-black text-sm flex items-center justify-center shadow-sm">
                            {initials}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-slate-900 truncate">
                            {currentUser.nombre}
                          </p>
                          <p className="text-[11px] font-medium text-slate-500 truncate">
                            @{currentUser.usuario}
                          </p>
                          <span className="inline-flex items-center px-2 py-0.5 mt-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                            {currentUser.rol}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Opciones del Menú */}
                    <div className="p-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setIsPerfilModalOpen(true);
                        }}
                        className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/70 transition-all cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-emerald-100 text-slate-500 group-hover:text-emerald-800 grid place-items-center transition-colors">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="leading-none">Detalles del Perfil</p>
                          <p className="text-[10px] text-slate-400 font-normal mt-0.5">Ver datos de tu cuenta</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setIsFotoModalOpen(true);
                        }}
                        className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:text-emerald-600 hover:bg-emerald-50/70 transition-all cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-emerald-100 text-slate-500 group-hover:text-emerald-600 grid place-items-center transition-colors">
                          <Camera className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="leading-none">Cambiar Foto</p>
                          <p className="text-[10px] text-slate-400 font-normal mt-0.5">Subir o elegir avatar</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setIsPasswordModalOpen(true);
                        }}
                        className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:text-amber-600 hover:bg-amber-50/70 transition-all cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-amber-100 text-slate-500 group-hover:text-amber-600 grid place-items-center transition-colors">
                          <KeyRound className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="leading-none">Cambiar Contraseña</p>
                          <p className="text-[10px] text-slate-400 font-normal mt-0.5">Actualizar clave de acceso</p>
                        </div>
                      </button>
                    </div>

                    {/* Divisor */}
                    <div className="my-1 border-t border-slate-100" />

                    {/* Cerrar Sesión */}
                    <div className="p-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-all cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 grid place-items-center">
                          <LogOut className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="leading-none font-bold">Cerrar Sesión</p>
                          <p className="text-[10px] text-rose-400 font-normal mt-0.5">Finalizar jornada actual</p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Barra de Navegación Móvil (< md) */}
          <nav className="nc-mobile-nav lg:hidden flex overflow-x-auto overflow-y-hidden mt-2 px-2 py-1.5 floating-navbar space-x-1 scrollbar-none shadow-md overscroll-x-contain" aria-label="Navegación principal móvil">
            {navItems.map((item) => {
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${isActive
                      ? 'nc-nav-active text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                  <SgpIcon name={item.icon} className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {currentUser.rol === 'Administrador' && (
              <button
                type="button"
                onClick={() => setIsUsuariosModalOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center space-x-1.5 text-slate-600 hover:bg-slate-100"
                title="Gestión de Usuarios y Roles (RBAC)"
              >
                <SgpIcon name="security" className="w-3.5 h-3.5" />
                <span>Usuarios</span>
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* =========================================================================
          CONTENEDOR PRINCIPAL DE VISTA (CUBRE EL RECUADRO COMPLETO DE LA PANTALLA)
          ========================================================================= */}
      <main data-view={currentView} className="flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-3 pb-12">
        <Suspense fallback={<div className="nc-view-loading" role="status" aria-live="polite">Cargando módulo…</div>}>
          {renderView()}
        </Suspense>
      </main>

      {/* Footer Flotante Sutil */}
      <footer className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 text-center text-xs text-slate-400 no-print">
        <p>
          Nexo Crédito • Sistema de Gestión de Préstamos (SGP) • Control de Acceso por Roles (RBAC): <strong>{currentUser.rol}</strong>
        </p>
      </footer>

      {/* Modales Auxiliares Globales */}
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

      {/* Modales de Gestión de Perfil de Usuario */}
      <CambiarPasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onNotify={addToast}
      />

      <CambiarFotoModal
        isOpen={isFotoModalOpen}
        onClose={() => setIsFotoModalOpen(false)}
        currentUser={currentUser}
        onUpdateUser={handleUserUpdated}
        onNotify={addToast}
      />

      <PerfilDetallesModal
        isOpen={isPerfilModalOpen}
        onClose={() => setIsPerfilModalOpen(false)}
        currentUser={currentUser}
        onUpdateUser={handleUserUpdated}
        onNotify={addToast}
      />

    </div>
  );
}
