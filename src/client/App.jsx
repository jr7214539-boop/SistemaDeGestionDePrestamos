import { useState, useEffect, useRef, useCallback } from 'react';
import {
  RefreshCcw,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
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
import { ClientesView } from './views/ClientesView';
import { AperturaPrestamosView } from './views/AperturaPrestamosView';
import { ReciboIngresosView } from './views/ReciboIngresosView';
import { RenovacionView } from './views/RenovacionView';
import { CajaView } from './views/CajaView';
import { LoginView } from './views/LoginView';
import { TiposPrestamoModal } from './components/TiposPrestamoModal';
import { UsuariosModal } from './components/UsuariosModal';
import { ContratoModal } from './components/ContratoModal';
import { 
  CambiarPasswordModal, 
  CambiarFotoModal, 
  PerfilDetallesModal 
} from './components/PerfilModals';
import { api } from './services/api';

const feedbackTitles = {
  success: 'Operación completada',
  error: 'No se pudo completar',
  info: 'Información',
  query: 'Consulta completada',
};

function ToastStack({ toasts, onRemove }) {
  const successAlert = toasts.find((toast) => toast.type === 'success');
  const visibleToasts = toasts.filter((toast) => toast.type !== 'success');

  return (
    <>
      {successAlert && (
        <div className="nc-success-alert-backdrop no-print" role="presentation">
          <section className="nc-success-alert" role="alertdialog" aria-modal="true" aria-labelledby="nc-success-title" aria-describedby="nc-success-message">
            <span className="nc-success-alert-icon" aria-hidden="true"><CheckCircle2 /></span>
            <h2 id="nc-success-title">
              {successAlert.message.startsWith('Inicio de sesión correcto') ? '¡Bienvenido(a)!' : 'Operación completada'}
            </h2>
            <p id="nc-success-message">{successAlert.message}</p>
          </section>
        </div>
      )}
      <div className="nc-toast-stack no-print" role="region" aria-label="Notificaciones del sistema" aria-live="polite">
      {visibleToasts.map((toast) => (
        <div key={toast.id} className={`nc-toast is-${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
          <span className="nc-toast-icon" aria-hidden="true">
            {toast.type === 'success' && <CheckCircle2 />}
            {toast.type === 'query' && <CheckCircle2 />}
            {toast.type === 'error' && <AlertCircle />}
            {toast.type === 'info' && <Info />}
          </span>
          <div className="nc-toast-copy">
            <strong>{feedbackTitles[toast.type] || feedbackTitles.info}</strong>
            <p>{toast.message}</p>
          </div>
          <button type="button" onClick={() => onRemove(toast.id)} aria-label="Cerrar notificación">
            <X />
          </button>
        </div>
      ))}
      </div>
    </>
  );
}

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

  const [currentView, setCurrentView] = useState('dashboard');
  const [isTiposModalOpen, setIsTiposModalOpen] = useState(false);
  const [isUsuariosModalOpen, setIsUsuariosModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isFotoModalOpen, setIsFotoModalOpen] = useState(false);
  const [isPerfilModalOpen, setIsPerfilModalOpen] = useState(false);
  const [contratoModalData, setContratoModalData] = useState(null);
  const [toasts, setToasts] = useState([]);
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
    api.logout().catch(() => {});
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

  // Estabilidad necesaria para que las vistas no repitan consultas por render.
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const addToast = useCallback((message, type = 'info') => {
    const normalizedType = ['success', 'error', 'info', 'query'].includes(type) ? type : 'info';
    const normalizedMessage = String(message || 'La operación no devolvió información adicional.');
    const id = Date.now() + Math.random();
    setToasts(prev => [
      ...prev.filter(toast => toast.message !== normalizedMessage),
      { id, message: normalizedMessage, type: normalizedType },
    ].slice(-4));
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, normalizedType === 'success' ? 3600 : 4500);
  }, []);

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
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
    return (
      <>
        <LoginView onLoginSuccess={setCurrentUser} onNotify={addToast} />
        <ToastStack toasts={toasts} onRemove={removeToast} />
      </>
    );
  }

  // Lista de navegación según el rol del usuario
  const allNavItems = [
    { id: 'dashboard', label: 'Resumen', icon: 'dashboard', roles: ['Administrador', 'Oficial', 'Cajero'] },
    { id: 'clientes', label: 'Clientes', icon: 'clients', roles: ['Administrador', 'Oficial'] },
    { id: 'apertura', label: 'Préstamos', icon: 'loans', roles: ['Administrador', 'Oficial'] },
    { id: 'recibos', label: 'Cobranza', icon: 'collections', roles: ['Administrador', 'Cajero'] },
    { id: 'renovacion', label: 'Renovaciones', icon: 'renewal', roles: ['Administrador', 'Oficial'] },
    { id: 'caja', label: 'Caja', icon: 'cash', roles: ['Administrador', 'Cajero'] },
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
    if (currentView === 'caja') return <CajaView onNotify={addToast} currentUser={currentUser} />;
    return null;
  };

  return (
    <div className={`app-shell ${appTheme === 'dark' ? 'theme-dark' : 'theme-light'} min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 selection:bg-emerald-700 selection:text-white`}>
      {/* =========================================================================
          BARRA DE NAVEGACIÓN SUPERIOR FLOTANTE CIRCULAR AL TOPE
          (Permanece en el tope superior y no baja con el scroll)
          ========================================================================= */}
      <header className="w-full no-print pt-3 sm:pt-4 pb-2 px-4 sm:px-6 lg:px-8">
        <div className="w-full mx-auto">
          <div className="floating-navbar h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Brand: Nexo Crédito */}
            <button 
              type="button" 
              onClick={() => setCurrentView('dashboard')} 
              className="flex items-center space-x-3 shrink-0 text-left cursor-pointer group"
            >
              <NexoLogo size={40} className="shrink-0 group-hover:scale-[1.03] transition-transform" />
              <div>
                <span className="block text-base font-black text-slate-900 tracking-tight leading-none">
                  Nexo Crédito
                </span>
                <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600 mt-1">
                  Administración crediticia
                </span>
              </div>
            </button>

            {/* Enlaces de Navegación con Píldoras Circulares y Activo Luminoso */}
            <nav className="hidden lg:flex items-center space-x-1" aria-label="Navegación principal">
              {navItems.map((item) => {
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentView(item.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                      isActive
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
              {/* Auxiliar: Tipos de Préstamo */}
              {['Administrador', 'Oficial'].includes(currentUser.rol) && (
                <button
                  type="button"
                  onClick={() => setIsTiposModalOpen(true)}
                  className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 text-xs font-semibold shadow-xs transition-all cursor-pointer"
                  title="Mantenimiento Auxiliar de Tipos de Préstamo"
                >
                  <SgpIcon name="types" className="w-3.5 h-3.5 text-indigo-500" />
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
                  onClick={() => setCurrentView(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${
                    isActive 
                      ? 'nc-nav-active text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <SgpIcon name={item.icon} className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {['Administrador', 'Oficial'].includes(currentUser.rol) && (
              <button
                type="button"
                onClick={() => setIsTiposModalOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center space-x-1.5 text-slate-600 hover:bg-slate-100"
                title="Mantenimiento Auxiliar de Tipos de Préstamo"
              >
                <SgpIcon name="types" className="w-3.5 h-3.5" />
                <span>Tipos</span>
              </button>
            )}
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
      <main className="flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-3 pb-12">
        {renderView()}
      </main>

      {/* Footer Flotante Sutil */}
      <footer className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 text-center text-xs text-slate-400 no-print">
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

      <ToastStack toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
