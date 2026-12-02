import { useState, useEffect, useCallback } from 'react';
import { Modal } from './Modal';
import { Edit2, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { sanitizePersonName, sanitizeUsername } from '../utils/inputValidation';

export const UsuariosModal = ({ isOpen, onClose, onNotify }) => {
  const [usuarios, setUsuarios] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const initialForm = {
    nombre: '',
    usuario: '',
    correo: '',
    password: '',
    rol: 'Cajero'
  };

  const [formData, setFormData] = useState(initialForm);

  const loadUsuarios = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getUsuarios();
      setUsuarios(res.data || []);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  const handleClose = () => {
    setEditingId(null);
    setFormData(initialForm);
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      // Carga asíncrona necesaria al abrir la gestión de usuarios.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadUsuarios();
    }
  }, [isOpen, loadUsuarios]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre.trim() || !formData.usuario.trim()) {
      if (onNotify) onNotify('Nombre y usuario son obligatorios.', 'error');
      return;
    }

    if (!editingId && !formData.password.trim()) {
      if (onNotify) onNotify('La contraseña es obligatoria para nuevos usuarios.', 'error');
      return;
    }

    try {
      if (editingId) {
        await api.updateUsuario(editingId, formData);
        if (onNotify) onNotify('Usuario actualizado correctamente.', 'success');
      } else {
        await api.createUsuario(formData);
        if (onNotify) onNotify('Usuario creado exitosamente.', 'success');
      }
      setEditingId(null);
      setFormData(initialForm);
      loadUsuarios();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  const handleEdit = (u) => {
    setEditingId(u.id);
    setFormData({
      nombre: u.nombre,
      usuario: u.usuario,
      correo: u.correo || '',
      password: '',
      rol: u.rol
    });
  };

  const handleToggleEstado = async (u) => {
    const nuevoEstado = u.estado === 'Activo' ? 'Inactivo' : 'Activo';
    try {
      await api.setUsuarioEstado(u.id, nuevoEstado);
      if (onNotify) onNotify(`Usuario ${u.usuario} marcado como ${nuevoEstado}.`, 'info');
      loadUsuarios();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Gestión de Usuarios y Permisos (RBAC)" maxWidth="max-w-3xl">
      <div className="space-y-6">
        {/* Formulario */}
        <form onSubmit={handleSubmit} className="nc-user-form p-4 rounded-xl bg-[#f5f3ed] border border-[#dfe2dc] space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {editingId ? 'Editar Usuario' : 'Nuevo Usuario del Sistema'}
            </h4>
            {editingId && (
              <button
                type="button"
                onClick={() => { setEditingId(null); setFormData(initialForm); }}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Cancelar edición</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nombre Completo *</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: sanitizePersonName(e.target.value) })}
                autoComplete="name"
                placeholder="ej. Juan Pérez"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-700"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nombre de Usuario *</label>
              <input
                type="text"
                value={formData.usuario}
                onChange={(e) => setFormData({ ...formData, usuario: sanitizeUsername(e.target.value) })}
                autoCapitalize="none"
                spellCheck="false"
                placeholder="ej. jperez"
                disabled={Boolean(editingId)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white disabled:bg-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Correo Electrónico</label>
              <input
                type="email"
                value={formData.correo}
                onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                placeholder="jperez@empresa.com"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {editingId ? 'Nueva Contraseña (dejar en blanco para no cambiar)' : 'Contraseña *'}
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-700"
                {...(!editingId && { required: true })}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Rol / Permisos *</label>
              <select
                value={formData.rol}
                onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-700"
              >
                <option value="Administrador">Administrador (Acceso Total)</option>
                <option value="Oficial">Oficial de Crédito (Apertura y Clientes)</option>
                <option value="Cajero">Cajero (Cobranza y Arqueo)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              {editingId ? 'Guardar Cambios' : 'Registrar Usuario'}
            </button>
          </div>
        </form>

        {/* Lista de Usuarios */}
        <div>
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Usuarios Registrados ({usuarios.length})
          </h4>
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 uppercase text-[10px]">
                <tr>
                  <th className="py-2 px-3">Usuario</th>
                  <th className="py-2 px-3">Nombre</th>
                  <th className="py-2 px-3">Rol</th>
                  <th className="py-2 px-3">Estado</th>
                  <th className="py-2 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">Cargando usuarios…</td></tr>
                ) : usuarios.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900">{u.usuario}</td>
                    <td className="py-2 px-3 text-slate-700">{u.nombre}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.rol === 'Administrador' ? 'bg-emerald-50 text-emerald-800' :
                        u.rol === 'Oficial' ? 'bg-amber-50 text-amber-700' : 'bg-teal-50 text-teal-700'
                      }`}>
                        {u.rol}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleEstado(u)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          u.estado === 'Activo' ? 'bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700' : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                        title="Clic para cambiar estado"
                      >
                        {u.estado}
                      </button>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleEdit(u)}
                        className="p-1 rounded-md text-slate-400 hover:text-emerald-800 hover:bg-emerald-50 transition-all cursor-pointer"
                        title="Editar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Modal>
  );
};
