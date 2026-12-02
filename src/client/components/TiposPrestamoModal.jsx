import { useState, useEffect, useCallback } from 'react';
import { Modal } from './Modal';
import { Plus, Edit2, CheckCircle2, XCircle, Save } from 'lucide-react';
import { api } from '../services/api';
import { sanitizePersonName } from '../utils/inputValidation';

export function TiposPrestamoModal({ isOpen, onClose, onCreatedOrUpdated, onNotify }) {
  const [tipos, setTipos] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    estado: 'Activo'
  });

  const loadTipos = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getTiposPrestamo(true);
      setTipos(res.data || []);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  const resetForm = () => {
    setEditingId(null);
    setFormData({ nombre: '', descripcion: '', estado: 'Activo' });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      // Carga asíncrona necesaria al abrir el mantenimiento.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadTipos();
    }
  }, [isOpen, loadTipos]);

  const handleEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      nombre: item.nombre,
      descripcion: item.descripcion || '',
      estado: item.estado
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nombre.trim()) return;

    try {
      if (editingId) {
        const res = await api.updateTipoPrestamo(editingId, formData);
        if (onNotify) onNotify(res.message || 'Tipo de préstamo actualizado.', 'success');
      } else {
        const res = await api.createTipoPrestamo(formData);
        if (onNotify) onNotify(res.message || 'Tipo de préstamo creado.', 'success');
        if (onCreatedOrUpdated) onCreatedOrUpdated(res.data);
      }
      resetForm();
      loadTipos();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  const handleToggleEstado = async (item) => {
    const nuevoEstado = item.estado === 'Activo' ? 'Inactivo' : 'Activo';
    try {
      await api.setTipoPrestamoEstado(item.id, nuevoEstado);
      if (onNotify) onNotify(`Estado cambiado a ${nuevoEstado}.`, 'success');
      loadTipos();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Mantenimiento de Tipos de Préstamo" maxWidth="max-w-3xl">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Formulario Crear/Editar */}
        <div className="nc-loan-type-form md:col-span-2 bg-[#f5f3ed] p-4 rounded-xl border border-[#dfe2dc]">
          <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center space-x-1.5">
            {editingId ? <Edit2 className="w-4 h-4 text-emerald-800" /> : <Plus className="w-4 h-4 text-emerald-800" />}
            <span>{editingId ? 'Modificar Tipo' : 'Nuevo Tipo'}</span>
          </h4>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre *</label>
              <input
                type="text"
                required
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: sanitizePersonName(e.target.value) })}
                placeholder="Ej. Personal, Vehículo, PYME"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción</label>
              <textarea
                rows="2"
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                placeholder="Breve detalle sobre este tipo de crédito..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estado</label>
              <select
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white"
              >
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-1.5 px-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-1"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{editingId ? 'Actualizar' : 'Guardar'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="nc-loan-type-cancel py-1.5 px-2.5 rounded-lg border text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Lista de Tipos */}
        <div className="md:col-span-3">
          <div className="flex justify-between items-center mb-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tipos Configurados</h4>
            <span className="text-xs text-slate-400">{tipos.length} tipos</span>
          </div>

          <div className="overflow-hidden border border-slate-200 rounded-xl max-h-[300px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 font-semibold text-slate-600">
                <tr>
                  <th className="p-2.5">Nombre</th>
                  <th className="p-2.5">Estado</th>
                  <th className="p-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {isLoading ? (
                  <tr>
                    <td colSpan="3" className="p-4 text-center text-slate-400">Cargando...</td>
                  </tr>
                ) : tipos.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="p-4 text-center text-slate-400">No hay tipos registrados.</td>
                  </tr>
                ) : (
                  tipos.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-2.5">
                        <p className="font-semibold text-slate-900">{t.nombre}</p>
                        {t.descripcion && <p className="text-[10px] text-slate-500 line-clamp-1">{t.descripcion}</p>}
                      </td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleEstado(t)}
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${
                            t.estado === 'Activo'
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {t.estado === 'Activo' ? <CheckCircle2 className="w-2.5 h-2.5" /> : <XCircle className="w-2.5 h-2.5" />}
                          <span>{t.estado}</span>
                        </button>
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleEdit(t)}
                          className="p-1 rounded text-emerald-800 hover:bg-emerald-50"
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Modal>
  );
}
