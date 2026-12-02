/**
 * Cliente HTTP para comunicación con el backend con soporte de autenticación Bearer
 */

const BASE_URL = '/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  
  // Incluir token de autenticación si existe en localStorage
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('sgp_auth_token') : null;
  const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new Error('No fue posible conectar con el servidor. Verifique la conexión e inténtelo nuevamente.');
  }
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/login') {
      // Token inválido o expirado
      if (typeof window !== 'undefined') {
        localStorage.removeItem('sgp_auth_token');
        localStorage.removeItem('sgp_auth_user');
      }
    }
    const fallbackMessage = response.status >= 500
      ? 'La operación no pudo completarse. No se guardaron cambios.'
      : response.status === 409
        ? 'La operación entra en conflicto con información ya registrada.'
        : 'Revise los datos ingresados e inténtelo nuevamente.';
    throw new Error(data.error || data.message || fallbackMessage);
  }

  return data;
}

export const api = {
  // Autenticación
  login: (usuario, password) => request('/auth/login', { method: 'POST', body: { usuario, password } }),
  getMe: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
  cambiarPassword: (currentPassword, newPassword) => request('/auth/cambiar-password', { method: 'PUT', body: { currentPassword, newPassword } }),
  actualizarFoto: (foto) => request('/auth/foto', { method: 'PUT', body: { foto } }),
  actualizarPerfil: (data) => request('/auth/perfil', { method: 'PUT', body: data }),

  // Gestión de Usuarios (RBAC)
  getUsuarios: () => request('/usuarios'),
  createUsuario: (data) => request('/usuarios', { method: 'POST', body: data }),
  updateUsuario: (id, data) => request(`/usuarios/${id}`, { method: 'PUT', body: data }),
  setUsuarioEstado: (id, estado) => request(`/usuarios/${id}/estado`, { method: 'PUT', body: { estado } }),

  // Arqueo y Cierre de Caja
  getArqueoCaja: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/caja/arqueo${q ? `?${q}` : ''}`);
  },
  cerrarCaja: (data) => request('/caja/cierres', { method: 'POST', body: data }),

  // Dashboard
  getDashboard: () => request('/dashboard'),

  // Catálogos
  getCatalogos: () => request('/catalogos'),

  // Clientes
  getClientes: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/clientes${q ? `?${q}` : ''}`);
  },
  getClienteById: (id) => request(`/clientes/${id}`),
  getClienteByDoc: (doc) => request(`/clientes/by-doc/${encodeURIComponent(doc)}`),
  geocodificarDireccion: (direccion) => request(`/geocodificacion?direccion=${encodeURIComponent(direccion)}`),
  obtenerDireccionPorCoordenadas: (latitud, longitud) => request(
    `/geocodificacion/inversa?latitud=${encodeURIComponent(latitud)}&longitud=${encodeURIComponent(longitud)}`
  ),
  saveCliente: (data) => request('/clientes', { method: 'POST', body: data }),
  setClienteEstado: (id, estado) => request(`/clientes/${id}/estado`, { method: 'PATCH', body: { estado } }),

  // Tipos de Préstamo
  getTiposPrestamo: (includeInactive = false) => request(`/tipos-prestamo?includeInactive=${includeInactive}`),
  createTipoPrestamo: (data) => request('/tipos-prestamo', { method: 'POST', body: data }),
  updateTipoPrestamo: (id, data) => request(`/tipos-prestamo/${id}`, { method: 'PUT', body: data }),
  setTipoPrestamoEstado: (id, estado) => request(`/tipos-prestamo/${id}/estado`, { method: 'PATCH', body: { estado } }),

  // Préstamos
  getPrestamos: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/prestamos${q ? `?${q}` : ''}`);
  },
  getPrestamoById: (id) => request(`/prestamos/${id}`),
  calcularPrestamo: (data) => request('/prestamos/calcular', { method: 'POST', body: data }),
  crearPrestamo: (data) => request('/prestamos', { method: 'POST', body: data }),

  // Recibos
  getRecibos: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/recibos${q ? `?${q}` : ''}`);
  },
  getReciboById: (id) => request(`/recibos/${id}`),
  aplicarPago: (data) => request('/recibos', {
    method: 'POST',
    headers: data.idempotency_key ? { 'Idempotency-Key': data.idempotency_key } : {},
    body: data
  }),
  enviarReciboEmail: (id, data) => request(`/recibos/${id}/email`, { method: 'POST', body: data }),

  // Renovaciones
  getRenovaciones: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/renovaciones${q ? `?${q}` : ''}`);
  },
  getPrestamosParaRenovar: (clienteId) => request(`/renovaciones/cliente/${clienteId}/prestamos`),
  procesarRenovacion: (data) => request('/renovaciones', { method: 'POST', body: data }),

  // Semilla / BD
  seedDatabase: () => request('/database/seed', { method: 'POST' }),
};
