import { useProfileDialog } from '../utils/useProfileDialog';
import ValidatedForm from './ValidatedForm';
import ValidatedField from './ValidatedField';
import React, { useState, useRef } from 'react';
import { 
  KeyRound, 
  Camera, 
  User, 
  Mail, 
  ShieldCheck, 
  X, 
  Check, 
  Upload, 
  Trash2, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  Sparkles,
  Calendar,
  Clock
} from 'lucide-react';
import { api } from '../services/api';
import { sanitizePersonName } from '../utils/inputValidation';
import { AVATAR_PRESETS, normalizeProfilePhoto } from '../utils/profileAvatar';

// =========================================================================
// 1. MODAL CAMBIAR CONTRASEÑA
// =========================================================================
export function CambiarPasswordModal({ isOpen, onClose, onNotify }) {
  const dialogRef = useProfileDialog(isOpen, onClose);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Por favor ingrese su contraseña actual.');
      return;
    }
    if (newPassword.length < 10 || !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Use al menos 10 caracteres, con mayúsculas, minúsculas y números.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmación de la contraseña no coincide.');
      return;
    }

    setIsLoading(true);
    try {
      await api.cambiarPassword(currentPassword, newPassword);
      onNotify?.('Contraseña actualizada exitosamente.', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      setError(err.message || 'Error al cambiar la contraseña.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div ref={dialogRef} className="nc-profile-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-label="Cambiar contraseña">
      <div className="nc-profile-modal-surface w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in zoom-in-95">
        {/* Header */}
        <div className="nc-profile-modal-header flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-3">
            <div className="nc-profile-modal-icon p-2.5 rounded-2xl bg-emerald-700/10 text-emerald-800 border border-emerald-700/20">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Cambiar Contraseña</h3>
              <p className="text-xs text-slate-500">Actualiza tu clave de acceso institucional</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <ValidatedForm onSubmit={handleSubmit} className="nc-profile-modal-content p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Contraseña Actual
            </label>
            <div className="relative">
              <ValidatedField rule="password"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 focus:border-emerald-700 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Nueva Contraseña
            </label>
            <div className="relative">
              <ValidatedField rule="newPassword"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="10 caracteres, mayúsculas, minúsculas y números"
                required
                minLength={10}
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 focus:border-emerald-700 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowNew(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Confirmar Nueva Contraseña
            </label>
            <div className="relative">
              <ValidatedField rule="password" matchValue={newPassword}
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite la nueva contraseña"
                required
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 focus:border-emerald-700 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="nc-profile-primary px-5 py-2.5 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Actualizando...' : 'Guardar Nueva Contraseña'}
            </button>
          </div>
        </ValidatedForm>
      </div>
    </div>
  );
}

// =========================================================================
// 2. MODAL CAMBIAR FOTO DE PERFIL
// =========================================================================
export function CambiarFotoModal({ isOpen, onClose, currentUser, onUpdateUser, onNotify }) {
  const dialogRef = useProfileDialog(isOpen, onClose);
  const [fotoPreview, setFotoPreview] = useState(normalizeProfilePhoto(currentUser?.foto));
  const [isLoading, setIsLoading] = useState(false);
  const photoRequest = useRef(0);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const request = ++photoRequest.current;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      onNotify?.('Use una imagen PNG, JPEG o WebP.', 'error'); return;
    }
    if (file.size > 2 * 1024 * 1024) { onNotify?.('La imagen debe pesar 2 MB o menos.', 'error'); return; }
    const reader = new FileReader();
    reader.onerror = () => onNotify?.('No se pudo leer la imagen.', 'error');
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => onNotify?.('El archivo no contiene una imagen válida.', 'error');
      image.onload = () => {
        if (request !== photoRequest.current) return;
        if (image.naturalWidth * image.naturalHeight > 25000000) {
          onNotify?.('La imagen es demasiado grande. Reduzca sus dimensiones.', 'error'); return;
        }
        setFotoPreview(reader.result);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const res = await api.actualizarFoto(fotoPreview);
      onUpdateUser?.(res.data);
      onNotify?.('Foto de perfil actualizada exitosamente.', 'success');
      onClose();
    } catch (err) {
      onNotify?.(err.message || 'No se pudo guardar la foto.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemovePhoto = () => {
    setFotoPreview(null);
  };

  const initials = currentUser?.nombre
    ? currentUser.nombre.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'US';

  return (
    <div ref={dialogRef} className="nc-profile-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-label="Cambiar foto de perfil">
      <div className="nc-profile-modal-surface w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in zoom-in-95">
        {/* Header */}
        <div className="nc-profile-modal-header flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-3">
            <div className="nc-profile-modal-icon p-2.5 rounded-2xl bg-emerald-700/10 text-emerald-800 border border-emerald-700/20">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Foto de Perfil</h3>
              <p className="text-xs text-slate-500">Personaliza tu avatar institucional</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="nc-profile-modal-content p-6 space-y-5">
          {/* Preview Central */}
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="relative group">
              {fotoPreview ? (
                <img
                  src={fotoPreview}
                  alt="Vista previa"
                  className="w-28 h-28 rounded-full object-cover shadow-xl border-4 border-white ring-4 ring-emerald-700/15"
                />
              ) : (
                <div className="w-28 h-28 rounded-full bg-[#1f5b4b] text-white font-black text-2xl flex items-center justify-center shadow-xl border-4 border-white ring-4 ring-emerald-700/15">
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="nc-photo-picker absolute bottom-1 right-1 p-2 rounded-full bg-[#1f5b4b] text-white shadow-lg hover:bg-[#17483c] transition-all cursor-pointer ring-2 ring-white"
                title="Subir archivo desde el equipo"
                aria-label="Subir archivo desde el equipo"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 font-medium">
              {fotoPreview ? 'Foto seleccionada' : 'Usando iniciales por defecto'}
            </p>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
            />
          </div>

          {/* Opciones Rápidas: Galería Preset */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
              Avatares Corporativos Predefinidos
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFotoPreview(preset)}
                  className={`relative rounded-xl overflow-hidden aspect-square border-2 transition-all cursor-pointer ${
                    fotoPreview === preset 
                      ? 'border-emerald-700 ring-2 ring-emerald-700/20 scale-105'
                      : 'border-slate-200 hover:border-emerald-600/40 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={preset} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Botón Quitar Foto */}
          {fotoPreview && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="w-full py-2 px-3 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center justify-center space-x-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Restablecer y usar iniciales</span>
              </button>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isLoading}
              className="nc-profile-primary px-5 py-2.5 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Guardando...' : 'Aplicar Foto de Perfil'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 3. MODAL DETALLES DEL PERFIL
// =========================================================================
export function PerfilDetallesModal({ isOpen, onClose, currentUser, onUpdateUser, onNotify }) {
  const dialogRef = useProfileDialog(isOpen, onClose);
  const [nombre, setNombre] = useState(currentUser?.nombre || '');
  const [correo, setCorreo] = useState(currentUser?.correo || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('El nombre no puede estar vacío.');
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const res = await api.actualizarPerfil({ nombre: nombre.trim(), correo: correo.trim() });
      onUpdateUser?.(res.data);
      onNotify?.('Perfil actualizado exitosamente.', 'success');
      onClose();
    } catch (err) {
      setError(err.message || 'Error al actualizar el perfil.');
    } finally {
      setIsLoading(false);
    }
  };

  const initials = currentUser?.nombre
    ? currentUser.nombre.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'US';

  return (
    <div ref={dialogRef} className="nc-profile-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-label="Detalles del perfil">
      <div className="nc-profile-modal-surface w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in zoom-in-95">
        {/* Header */}
        <div className="nc-profile-modal-header flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-3">
            <div className="nc-profile-modal-icon p-2.5 rounded-2xl bg-emerald-700/10 text-emerald-800 border border-emerald-700/20">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Detalles del Perfil</h3>
              <p className="text-xs text-slate-500">Información de cuenta y rol en Nexo Crédito</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <ValidatedForm onSubmit={handleSubmit} className="nc-profile-modal-content p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Resumen Card */}
          <div className="nc-profile-summary p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center space-x-3.5">
            {normalizeProfilePhoto(currentUser?.foto) ? (
              <img
                src={normalizeProfilePhoto(currentUser.foto)}
                alt={currentUser.nombre}
                className="w-12 h-12 rounded-full object-cover shadow-xs border border-emerald-200"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#1f5b4b] text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
                {initials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-black text-slate-900 truncate">{currentUser?.nombre}</span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-100">
                  {currentUser?.rol}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">@{currentUser?.usuario}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Nombre Completo
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <ValidatedField rule="name"
                type="text"
                value={nombre}
                onChange={(e) => setNombre(sanitizePersonName(e.target.value))}
                autoComplete="name"
                placeholder="ej. Juan Pérez"
                required
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 focus:border-emerald-700 transition-all font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <ValidatedField rule="email"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="ej. admin@nexocredito.com"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 focus:border-emerald-700 transition-all font-medium"
              />
            </div>
          </div>

          {/* Datos del Sistema (Solo Lectura) */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rol de Sistema</span>
              <span className="text-xs font-extrabold text-slate-800 mt-0.5 block">{currentUser?.rol}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estado de Cuenta</span>
              <span className="text-xs font-extrabold text-emerald-600 mt-0.5 flex items-center space-x-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{currentUser?.estado || 'Activo'}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="nc-profile-primary px-5 py-2.5 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </ValidatedForm>
      </div>
    </div>
  );
}
