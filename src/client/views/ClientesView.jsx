import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Save, 
  RotateCcw, 
  Phone, 
  Briefcase, 
  ShieldCheck, 
  MapPin, 
  UserCheck, 
  CheckCircle2, 
  XCircle, 
  ExternalLink,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { ModalDeConsulta } from '../components/ModalDeConsulta';

export const ClientesView = ({ onNotify }) => {
  // Estado del formulario
  const [activeTab, setActiveTab] = useState('generales'); // generales, direccion, telefonos, garante, laborales, referencias, familiares
  const [catalogos, setCatalogos] = useState({ tiposDocumento: [], nacionalidades: [] });
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [consultData, setConsultData] = useState([]);
  const [isConsultLoading, setIsConsultLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [garanteReadOnly, setGaranteReadOnly] = useState(false);

  // Form State Inicial
  const initialFormState = {
    id: null,
    tipo_documento_id: 1, // Cédula por defecto
    numero_documento: '',
    nombres: '',
    apellidos: '',
    nacionalidad_id: 1, // Dominicana
    fecha_nacimiento: '',
    estado_civil: 'Soltero',
    correo: '',
    direccion: '',
    referencia_direccion: '',
    limite_credito: 50000,
    clasificacion: 'Bueno',
    estado: 'Activo',
    id_garante: null,
    // Teléfonos
    telefonos: [
      { tipo: 'celular', numero: '', principal: 1 }
    ],
    // Laborales
    laborales: {
      empresa: '',
      cargo_ocupacion: '',
      tiempo_laborando: '',
      sueldo: '',
      telefono_empresa: '',
      direccion_empresa: ''
    },
    // Garante
    garante_datos: {
      id: null,
      tipo_documento_id: 1,
      numero_documento: '',
      nombres: '',
      apellidos: '',
      telefono: '',
      correo: '',
      direccion: ''
    },
    // 3 Referencias Personales
    referencias: [
      { nombre: '', telefono: '' },
      { nombre: '', telefono: '' },
      { nombre: '', telefono: '' }
    ],
    // Familiares
    familiares: [
      { tipo: 'cercano', nombre: '', parentesco: '', telefono: '', direccion: '' },
      { tipo: 'no convive', nombre: '', parentesco: '', telefono: '', direccion: '' }
    ]
  };

  const [formData, setFormData] = useState(initialFormState);

  // Cargar catálogos
  useEffect(() => {
    const loadCats = async () => {
      try {
        const res = await api.getCatalogos();
        setCatalogos({
          tiposDocumento: res.data.tiposDocumento || [],
          nacionalidades: res.data.nacionalidades || []
        });
      } catch (err) {
        if (onNotify) onNotify('Error cargando catálogos.', 'error');
      }
    };
    loadCats();
  }, []);

  // Formateador de Cédula en vivo (000-0000000-0)
  const formatDocumentoInput = (val, tipoId) => {
    if (Number(tipoId) === 1) { // Cédula
      const digits = val.replace(/\D/g, '').slice(0, 11);
      if (digits.length <= 3) return digits;
      if (digits.length <= 10) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
      return `${digits.slice(0, 3)}-${digits.slice(3, 10)}-${digits.slice(10, 11)}`;
    } else if (Number(tipoId) === 2) { // RNC
      const digits = val.replace(/\D/g, '').slice(0, 9);
      if (digits.length <= 1) return digits;
      if (digits.length <= 3) return `${digits.slice(0, 1)}-${digits.slice(1)}`;
      if (digits.length <= 8) return `${digits.slice(0, 1)}-${digits.slice(1, 3)}-${digits.slice(3)}`;
      return `${digits.slice(0, 1)}-${digits.slice(1, 3)}-${digits.slice(3, 8)}-${digits.slice(8, 9)}`;
    }
    return val.toUpperCase();
  };

  // Búsqueda inversa: al digitar documento del cliente, verificar si ya existe como garante
  const handleClienteDocChange = async (e) => {
    const formatted = formatDocumentoInput(e.target.value, formData.tipo_documento_id);
    setFormData(prev => ({ ...prev, numero_documento: formatted }));

    // Si tiene la longitud completa del documento (ej. 11 dígitos para cédula)
    const digits = formatted.replace(/\D/g, '');
    if ((Number(formData.tipo_documento_id) === 1 && digits.length === 11) || 
        (Number(formData.tipo_documento_id) === 2 && digits.length === 9) ||
        (Number(formData.tipo_documento_id) === 3 && formatted.length >= 6)) {
      try {
        const res = await api.getClienteByDoc(formatted);
        if (res.data) {
          // Ya existe en el sistema! Cargar datos automáticamente para no digitar dos veces
          if (!formData.id || formData.id !== res.data.id) {
            cargarClienteEnFormulario(res.data);
            if (onNotify) onNotify(`¡Registro encontrado! Se cargaron los datos de ${res.data.nombres} ${res.data.apellidos}.`, 'info');
          }
        }
      } catch (err) {
        // No existe, continuar normalmente
      }
    }
  };

  // Búsqueda del garante por documento:
  // (a) Valida que no sea el mismo documento del cliente
  // (b) Consulta si ya existe en el sistema. Si existe, llena automáticamente en modo solo lectura
  const handleGaranteDocChange = async (e) => {
    const formatted = formatDocumentoInput(e.target.value, formData.garante_datos.tipo_documento_id);
    
    // Validación (a): No puede ser el mismo del cliente
    if (formatted && formatted === formData.numero_documento) {
      if (onNotify) onNotify('El garante no puede tener el mismo documento del cliente.', 'error');
      return;
    }

    setFormData(prev => ({
      ...prev,
      garante_datos: {
        ...prev.garante_datos,
        numero_documento: formatted
      }
    }));

    const digits = formatted.replace(/\D/g, '');
    if ((Number(formData.garante_datos.tipo_documento_id) === 1 && digits.length === 11) || 
        (Number(formData.garante_datos.tipo_documento_id) === 2 && digits.length === 9) ||
        (Number(formData.garante_datos.tipo_documento_id) === 3 && formatted.length >= 6)) {
      try {
        const res = await api.getClienteByDoc(formatted);
        if (res.data) {
          if (res.data.id === formData.id) {
            if (onNotify) onNotify('El cliente no puede ser su propio garante.', 'error');
            return;
          }

          // Cargar datos del garante existente en modo solo lectura
          setFormData(prev => ({
            ...prev,
            id_garante: res.data.id,
            garante_datos: {
              id: res.data.id,
              tipo_documento_id: res.data.tipo_documento_id,
              numero_documento: res.data.numero_documento,
              nombres: res.data.nombres,
              apellidos: res.data.apellidos,
              telefono: res.data.telefonos && res.data.telefonos[0] ? res.data.telefonos[0].numero : '',
              correo: res.data.correo || '',
              direccion: res.data.direccion || ''
            }
          }));
          setGaranteReadOnly(true);
          if (onNotify) onNotify(`Garante encontrado: ${res.data.nombres} ${res.data.apellidos}. Datos cargados.`, 'info');
        } else {
          setGaranteReadOnly(false);
          setFormData(prev => ({ ...prev, id_garante: null }));
        }
      } catch (err) {
        setGaranteReadOnly(false);
      }
    }
  };

  const handleReset = () => {
    setFormData(initialFormState);
    setGaranteReadOnly(false);
    setActiveTab('generales');
  };

  const cargarClienteEnFormulario = (cli) => {
    setFormData({
      id: cli.id,
      tipo_documento_id: cli.tipo_documento_id,
      numero_documento: cli.numero_documento,
      nombres: cli.nombres,
      apellidos: cli.apellidos,
      nacionalidad_id: cli.nacionalidad_id,
      fecha_nacimiento: cli.fecha_nacimiento || '',
      estado_civil: cli.estado_civil || 'Soltero',
      correo: cli.correo || '',
      direccion: cli.direccion || '',
      referencia_direccion: cli.referencia_direccion || '',
      limite_credito: cli.limite_credito || 0,
      clasificacion: cli.clasificacion || 'Bueno',
      estado: cli.estado || 'Activo',
      id_garante: cli.id_garante || null,
      telefonos: cli.telefonos && cli.telefonos.length > 0 
        ? cli.telefonos 
        : [{ tipo: 'celular', numero: '', principal: 1 }],
      laborales: cli.laborales || {
        empresa: '',
        cargo_ocupacion: '',
        tiempo_laborando: '',
        sueldo: '',
        telefono_empresa: '',
        direccion_empresa: ''
      },
      garante_datos: cli.garante ? {
        id: cli.garante.id,
        tipo_documento_id: cli.garante.tipo_documento_id,
        numero_documento: cli.garante.numero_documento,
        nombres: cli.garante.nombres,
        apellidos: cli.garante.apellidos,
        telefono: cli.garante.telefonos && cli.garante.telefonos[0] ? cli.garante.telefonos[0].numero : '',
        correo: cli.garante.correo || '',
        direccion: cli.garante.direccion || ''
      } : {
        id: null,
        tipo_documento_id: 1,
        numero_documento: '',
        nombres: '',
        apellidos: '',
        telefono: '',
        correo: '',
        direccion: ''
      },
      referencias: cli.referencias && cli.referencias.length >= 3 
        ? cli.referencias.slice(0, 3) 
        : [
            cli.referencias && cli.referencias[0] ? cli.referencias[0] : { nombre: '', telefono: '' },
            cli.referencias && cli.referencias[1] ? cli.referencias[1] : { nombre: '', telefono: '' },
            cli.referencias && cli.referencias[2] ? cli.referencias[2] : { nombre: '', telefono: '' }
          ],
      familiares: cli.familiares && cli.familiares.length > 0
        ? cli.familiares
        : [
            { tipo: 'cercano', nombre: '', parentesco: '', telefono: '', direccion: '' },
            { tipo: 'no convive', nombre: '', parentesco: '', telefono: '', direccion: '' }
          ]
    });

    if (cli.id_garante) {
      setGaranteReadOnly(true);
    } else {
      setGaranteReadOnly(false);
    }
  };

  // Abrir Modal de Consulta para Modificar Cliente
  const handleOpenConsultModal = async () => {
    setIsConsultLoading(true);
    setIsConsultModalOpen(true);
    try {
      const res = await api.getClientes();
      setConsultData(res.data || []);
    } catch (err) {
      if (onNotify) onNotify('Error cargando lista de clientes.', 'error');
    } finally {
      setIsConsultLoading(false);
    }
  };

  const handleSelectFromConsult = (cli) => {
    api.getClienteById(cli.id).then(res => {
      cargarClienteEnFormulario(res.data);
      if (onNotify) onNotify(`Cliente cargado: ${res.data.nombres} ${res.data.apellidos}`, 'success');
    }).catch(err => {
      if (onNotify) onNotify(err.message, 'error');
    });
  };

  // Validaciones y Guardado
  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Validaciones requeridas de la especificación
    if (!formData.numero_documento || !formData.nombres || !formData.apellidos || !formData.direccion) {
      if (onNotify) onNotify('Por favor complete los campos obligatorios de datos generales y dirección.', 'error');
      setActiveTab('generales');
      return;
    }

    // Validar garante obligatorio
    if (!formData.id_garante && (!formData.garante_datos || !formData.garante_datos.numero_documento || !formData.garante_datos.nombres)) {
      if (onNotify) onNotify('El garante es obligatorio. Ingrese el documento y nombres del garante.', 'error');
      setActiveTab('garante');
      return;
    }

    // Validar 3 referencias personales obligatorias
    const refsCompletas = formData.referencias.filter(r => r.nombre && r.nombre.trim() && r.telefono && r.telefono.trim());
    if (refsCompletas.length < 3) {
      if (onNotify) onNotify('Debe ingresar las tres (3) referencias personales obligatorias con su nombre y teléfono.', 'error');
      setActiveTab('referencias');
      return;
    }

    setIsSaving(true);
    try {
      const res = await api.saveCliente(formData);
      if (onNotify) onNotify(res.message || 'Cliente guardado exitosamente.', 'success');
      cargarClienteEnFormulario(res.data);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Manejo dinámico de teléfonos
  const handleAddTelefono = () => {
    setFormData(prev => ({
      ...prev,
      telefonos: [...prev.telefonos, { tipo: 'celular', numero: '', principal: 0 }]
    }));
  };

  const handleRemoveTelefono = (index) => {
    if (formData.telefonos.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      telefonos: prev.telefonos.filter((_, idx) => idx !== index)
    }));
  };

  const handleSetPrincipalTelefono = (index) => {
    setFormData(prev => ({
      ...prev,
      telefonos: prev.telefonos.map((t, idx) => ({
        ...t,
        principal: idx === index ? 1 : 0
      }))
    }));
  };

  // Columnas para el modal de consulta
  const consultColumns = [
    { header: 'Documento', accessor: 'numero_documento', className: 'font-mono text-xs font-semibold' },
    { 
      header: 'Cliente', 
      render: (c) => (
        <div>
          <span className="font-bold text-slate-900">{c.nombres} {c.apellidos}</span>
          <p className="text-[11px] text-slate-500">{c.correo || 'Sin correo'}</p>
        </div>
      )
    },
    { header: 'Teléfono', accessor: 'telefono_principal', className: 'text-xs text-slate-600' },
    { 
      header: 'Límite Crédito', 
      render: (c) => <span className="font-mono text-xs font-semibold">RD$ {Number(c.limite_credito || 0).toLocaleString()}</span> 
    },
    { 
      header: 'Clasificación', 
      render: (c) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
          c.clasificacion === 'Excelente' || c.clasificacion === 'A' ? 'bg-emerald-50 text-emerald-700' :
          c.clasificacion === 'Bueno' || c.clasificacion === 'B' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
        }`}>
          {c.clasificacion}
        </span>
      )
    },
    { 
      header: 'Estado', 
      render: (c) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
          c.estado === 'Activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
        }`}>
          {c.estado}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header & Main Control Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Registro de Clientes y Garantes</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {formData.id ? `Modificando Cliente: #${formData.id} - ${formData.nombres} ${formData.apellidos}` : 'Alta de nuevo cliente o registro de garante'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* BOTÓN CONVENCIÓN DE MODIFICAR */}
          <button
            type="button"
            onClick={handleOpenConsultModal}
            className="px-4 py-2 rounded-xl border border-slate-300 hover:border-indigo-400 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs"
            title="Abrir modal de consulta para seleccionar cliente a modificar"
          >
            <Search className="w-4 h-4 text-indigo-600" />
            <span>Buscar / Modificar</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center space-x-1.5 transition-all"
            title="Limpiar formulario para crear nuevo cliente"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nuevo</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Guardando...' : formData.id ? 'Actualizar Cliente' : 'Guardar Cliente'}</span>
          </button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex overflow-x-auto space-x-2 pb-1 text-xs font-semibold border-b border-slate-200">
        {[
          { id: 'generales', label: '1. Datos Generales', icon: UserCheck },
          { id: 'direccion', label: '2. Dirección y Ubicación', icon: MapPin },
          { id: 'telefonos', label: '3. Teléfonos', icon: Phone },
          { id: 'garante', label: '4. Garante Obligatorio', icon: ShieldCheck },
          { id: 'laborales', label: '5. Datos Laborales', icon: Briefcase },
          { id: 'referencias', label: '6. Referencias (3)', icon: Users },
          { id: 'familiares', label: '7. Familiares', icon: Info },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-t-xl transition-all flex items-center space-x-2 whitespace-nowrap border-b-2 font-medium ${
                isActive
                  ? 'border-indigo-600 bg-white text-indigo-700 shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Form Content Area */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px]">
        {/* ======================================================== */}
        {/* TAB 1: DATOS GENERALES */}
        {/* ======================================================== */}
        {activeTab === 'generales' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Identificación y Datos Básicos</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Documento *</label>
                <select
                  value={formData.tipo_documento_id}
                  onChange={(e) => setFormData({ ...formData, tipo_documento_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                >
                  {catalogos.tiposDocumento.map(td => (
                    <option key={td.id} value={td.id}>{td.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Número de Documento *</label>
                <input
                  type="text"
                  required
                  value={formData.numero_documento}
                  onChange={handleClienteDocChange}
                  placeholder={Number(formData.tipo_documento_id) === 1 ? '000-0000000-0' : 'Número único'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Búsqueda inversa automática si ya está registrado como garante.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nacionalidad *</label>
                <select
                  value={formData.nacionalidad_id}
                  onChange={(e) => setFormData({ ...formData, nacionalidad_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                >
                  {catalogos.nacionalidades.map(n => (
                    <option key={n.id} value={n.id}>{n.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nombres *</label>
                <input
                  type="text"
                  required
                  value={formData.nombres}
                  onChange={(e) => setFormData({ ...formData, nombres: e.target.value })}
                  placeholder="Ej. Juan Alberto"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos *</label>
                <input
                  type="text"
                  required
                  value={formData.apellidos}
                  onChange={(e) => setFormData({ ...formData, apellidos: e.target.value })}
                  placeholder="Ej. Pérez Rosario"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha de Nacimiento *</label>
                <input
                  type="date"
                  required
                  value={formData.fecha_nacimiento}
                  onChange={(e) => setFormData({ ...formData, fecha_nacimiento: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estado Civil *</label>
                <select
                  value={formData.estado_civil}
                  onChange={(e) => setFormData({ ...formData, estado_civil: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                >
                  <option value="Soltero">Soltero(a)</option>
                  <option value="Casado">Casado(a)</option>
                  <option value="Unión Libre">Unión Libre</option>
                  <option value="Divorciado">Divorciado(a)</option>
                  <option value="Viudo">Viudo(a)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  value={formData.correo}
                  onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                  placeholder="cliente@ejemplo.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Límite de Crédito (RD$) *</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  required
                  value={formData.limite_credito}
                  onChange={(e) => setFormData({ ...formData, limite_credito: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-indigo-700 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clasificación Crediticia</label>
                <select
                  value={formData.clasificacion}
                  onChange={(e) => setFormData({ ...formData, clasificacion: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                >
                  <option value="Excelente">Excelente (A)</option>
                  <option value="Bueno">Bueno (B)</option>
                  <option value="Regular">Regular (C)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estado en el Sistema</label>
                <select
                  value={formData.estado}
                  onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo (Inactivación lógica)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: DIRECCIÓN Y UBICACIÓN */}
        {/* ======================================================== */}
        {activeTab === 'direccion' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Dirección Residencial</h3>
            <div className="space-y-4 max-w-2xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección Completa *</label>
                <textarea
                  required
                  rows="3"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  placeholder="Calle, Número de casa o edificio, Sector, Municipio, Provincia..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Puntos de Referencia e Indicaciones</label>
                <textarea
                  rows="2"
                  value={formData.referencia_direccion}
                  onChange={(e) => setFormData({ ...formData, referencia_direccion: e.target.value })}
                  placeholder="Ej. Frente a la farmacia Carol, cerca del parque central..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: TELÉFONOS */}
        {/* ======================================================== */}
        {activeTab === 'telefonos' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Números Telefónicos de Contacto</h3>
              <button
                type="button"
                onClick={handleAddTelefono}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Teléfono</span>
              </button>
            </div>

            <div className="space-y-3 max-w-2xl">
              {formData.telefonos.map((tel, idx) => (
                <div key={idx} className="flex items-center space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="w-32">
                    <select
                      value={tel.tipo}
                      onChange={(e) => {
                        const updated = [...formData.telefonos];
                        updated[idx].tipo = e.target.value;
                        setFormData({ ...formData, telefonos: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="celular">Celular</option>
                      <option value="casa">Casa</option>
                      <option value="trabajo">Trabajo</option>
                    </select>
                  </div>

                  <div className="flex-1">
                    <input
                      type="text"
                      required
                      value={tel.numero}
                      onChange={(e) => {
                        const updated = [...formData.telefonos];
                        updated[idx].numero = e.target.value;
                        setFormData({ ...formData, telefonos: updated });
                      }}
                      placeholder="809-555-0101"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono bg-white"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleSetPrincipalTelefono(idx)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                        tel.principal === 1
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                      }`}
                    >
                      {tel.principal === 1 ? '★ Principal' : 'Hacer Principal'}
                    </button>

                    {formData.telefonos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTelefono(idx)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                        title="Eliminar teléfono"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: GARANTE OBLIGATORIO */}
        {/* ======================================================== */}
        {activeTab === 'garante' && (
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Datos del Garante (Solidario / Fiador)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Al ingresar el documento, se valida que no sea el cliente. Si ya existe, se cargan sus datos automáticamente. Si no existe, se registra como una nueva persona.
              </p>
            </div>

            {garanteReadOnly && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex items-center justify-between">
                <span>🔒 Este garante ya se encuentra registrado en el sistema. Los datos están en modo solo lectura.</span>
                <button
                  type="button"
                  onClick={() => {
                    setGaranteReadOnly(false);
                    setFormData(prev => ({ ...prev, id_garante: null }));
                  }}
                  className="text-amber-900 font-bold underline ml-2"
                >
                  Cambiar Garante
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Documento Garante *</label>
                <select
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.tipo_documento_id}
                  onChange={(e) => setFormData({
                    ...formData,
                    garante_datos: { ...formData.garante_datos, tipo_documento_id: Number(e.target.value) }
                  })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                >
                  {catalogos.tiposDocumento.map(td => (
                    <option key={td.id} value={td.id}>{td.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Documento del Garante *</label>
                <input
                  type="text"
                  required
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.numero_documento}
                  onChange={handleGaranteDocChange}
                  placeholder="000-0000000-0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-medium bg-white disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nombres del Garante *</label>
                <input
                  type="text"
                  required
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.nombres}
                  onChange={(e) => setFormData({
                    ...formData,
                    garante_datos: { ...formData.garante_datos, nombres: e.target.value }
                  })}
                  placeholder="Ej. Carlos Manuel"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos del Garante *</label>
                <input
                  type="text"
                  required
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.apellidos}
                  onChange={(e) => setFormData({
                    ...formData,
                    garante_datos: { ...formData.garante_datos, apellidos: e.target.value }
                  })}
                  placeholder="Ej. Martínez Gómez"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono Garante</label>
                <input
                  type="text"
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.telefono}
                  onChange={(e) => setFormData({
                    ...formData,
                    garante_datos: { ...formData.garante_datos, telefono: e.target.value }
                  })}
                  placeholder="809-555-0999"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.correo}
                  onChange={(e) => setFormData({
                    ...formData,
                    garante_datos: { ...formData.garante_datos, correo: e.target.value }
                  })}
                  placeholder="garante@ejemplo.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección del Garante</label>
                <input
                  type="text"
                  disabled={garanteReadOnly}
                  value={formData.garante_datos.direccion}
                  onChange={(e) => setFormData({
                    ...formData,
                    garante_datos: { ...formData.garante_datos, direccion: e.target.value }
                  })}
                  placeholder="Calle, número, sector..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: DATOS LABORALES */}
        {/* ======================================================== */}
        {activeTab === 'laborales' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Información Laboral e Ingresos</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre de la Empresa *</label>
                <input
                  type="text"
                  value={formData.laborales.empresa}
                  onChange={(e) => setFormData({
                    ...formData,
                    laborales: { ...formData.laborales, empresa: e.target.value }
                  })}
                  placeholder="Ej. Claro Dominicana"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cargo u Ocupación *</label>
                <input
                  type="text"
                  value={formData.laborales.cargo_ocupacion}
                  onChange={(e) => setFormData({
                    ...formData,
                    laborales: { ...formData.laborales, cargo_ocupacion: e.target.value }
                  })}
                  placeholder="Ej. Analista de Sistemas"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tiempo Laborando</label>
                <input
                  type="text"
                  value={formData.laborales.tiempo_laborando}
                  onChange={(e) => setFormData({
                    ...formData,
                    laborales: { ...formData.laborales, tiempo_laborando: e.target.value }
                  })}
                  placeholder="Ej. 3 años y 6 meses"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sueldo / Ingreso Mensual (RD$) *</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={formData.laborales.sueldo}
                  onChange={(e) => setFormData({
                    ...formData,
                    laborales: { ...formData.laborales, sueldo: Number(e.target.value) }
                  })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono de la Empresa</label>
                <input
                  type="text"
                  value={formData.laborales.telefono_empresa}
                  onChange={(e) => setFormData({
                    ...formData,
                    laborales: { ...formData.laborales, telefono_empresa: e.target.value }
                  })}
                  placeholder="809-555-4000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección de la Empresa</label>
                <input
                  type="text"
                  value={formData.laborales.direccion_empresa}
                  onChange={(e) => setFormData({
                    ...formData,
                    laborales: { ...formData.laborales, direccion_empresa: e.target.value }
                  })}
                  placeholder="Av. John F. Kennedy..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 6: REFERENCIAS PERSONALES (3 OBLIGATORIAS) */}
        {/* ======================================================== */}
        {activeTab === 'referencias' && (
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Tres (3) Referencias Personales Obligatorias</h3>
              <p className="text-xs text-slate-500 mt-0.5">El sistema exige registrar las 3 referencias con nombre y teléfono para poder aprobar créditos.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {formData.referencias.map((ref, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-indigo-700 uppercase">Referencia #{idx + 1} *</span>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nombre Completo *</label>
                    <input
                      type="text"
                      required
                      value={ref.nombre}
                      onChange={(e) => {
                        const updated = [...formData.referencias];
                        updated[idx].nombre = e.target.value;
                        setFormData({ ...formData, referencias: updated });
                      }}
                      placeholder={`Nombre de referencia #${idx + 1}`}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Teléfono de Contacto *</label>
                    <input
                      type="text"
                      required
                      value={ref.telefono}
                      onChange={(e) => {
                        const updated = [...formData.referencias];
                        updated[idx].telefono = e.target.value;
                        setFormData({ ...formData, referencias: updated });
                      }}
                      placeholder="809-555-9000"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 7: FAMILIARES */}
        {/* ======================================================== */}
        {activeTab === 'familiares' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Información de Familiares</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {formData.familiares.map((fam, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-slate-700 uppercase">
                    Familiar {fam.tipo === 'cercano' ? 'Cercano (Con Quien Vive)' : 'Que No Convive Con El Cliente'}
                  </span>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nombre</label>
                    <input
                      type="text"
                      value={fam.nombre}
                      onChange={(e) => {
                        const updated = [...formData.familiares];
                        updated[idx].nombre = e.target.value;
                        setFormData({ ...formData, familiares: updated });
                      }}
                      placeholder="Nombre del familiar"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Parentesco</label>
                      <input
                        type="text"
                        value={fam.parentesco}
                        onChange={(e) => {
                          const updated = [...formData.familiares];
                          updated[idx].parentesco = e.target.value;
                          setFormData({ ...formData, familiares: updated });
                        }}
                        placeholder="Ej. Esposa, Madre, Hermano"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Teléfono</label>
                      <input
                        type="text"
                        value={fam.telefono}
                        onChange={(e) => {
                          const updated = [...formData.familiares];
                          updated[idx].telefono = e.target.value;
                          setFormData({ ...formData, familiares: updated });
                        }}
                        placeholder="809-555-0000"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Dirección</label>
                    <input
                      type="text"
                      value={fam.direccion}
                      onChange={(e) => {
                        const updated = [...formData.familiares];
                        updated[idx].direccion = e.target.value;
                        setFormData({ ...formData, familiares: updated });
                      }}
                      placeholder="Dirección del familiar..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Modal de Consulta de Clientes (CONVENCIÓN DE MODIFICAR) */}
      <ModalDeConsulta
        isOpen={isConsultModalOpen}
        onClose={() => setIsConsultModalOpen(false)}
        title="Consulta y Modificación de Clientes"
        data={consultData}
        columns={consultColumns}
        onSelect={handleSelectFromConsult}
        searchPlaceholder="Buscar por cédula, RNC, nombre o correo..."
        isLoading={isConsultLoading}
      />
    </div>
  );
};
