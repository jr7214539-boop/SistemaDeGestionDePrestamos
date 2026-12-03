import EditButton from '../components/EditButton';
import ValidatedForm from '../components/ValidatedForm';
import ValidatedField from '../components/ValidatedField';
import { documentError, documentProfile, formatDocument, clientErrors } from '../../shared/fieldValidation.js';
import { lazy, Suspense, useCallback, useRef, useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Save,
  RotateCcw,
  Phone,
  Briefcase,
  ShieldCheck,
  MapPin,
  UserCheck,
  XCircle,
  ExternalLink,
  LoaderCircle,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import RecordTable from '../components/RecordTable';
import {
  preventInvalidPositiveNumberKey,
  formatPhoneNumber,
  sanitizePersonName
} from '../utils/inputValidation';

const ClienteUbicacionMap = lazy(() => import('../components/ClienteUbicacionMap')
  .then((module) => ({ default: module.ClienteUbicacionMap })));

export const ClientesView = ({ onNotify, initialClientId }) => {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [rows, setRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(true);
  const refreshRows = useCallback(async () => {
    setLoadingRows(true);
    try { const res = await api.getClientes({ limit: 500 }); setRows(res.data || []); }
    catch (error) { onNotify?.(error.message, 'error'); }
    finally { setLoadingRows(false); }
  }, [onNotify]);
  useEffect(() => {
    const timer = setTimeout(() => refreshRows(), 0);
    return () => clearTimeout(timer);
  }, [refreshRows]);
  // Estado del formulario
  const [fieldErrors, setFieldErrors] = useState({});
  const [activeTab, setActiveTab] = useState('generales'); // generales, direccion, telefonos, garante, laborales, referencias, familiares
  const [catalogos, setCatalogos] = useState({ tiposDocumento: [], nacionalidades: [] });
  const [isSaving, setIsSaving] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [ultimaDireccionGeocodificada, setUltimaDireccionGeocodificada] = useState('');
  const [nivelUbicacion, setNivelUbicacion] = useState(null);
  const geocodingInFlightRef = useRef(false);
  const clientRequest = useRef(0);
  const guarantorRequest = useRef(0);
  const [garanteReadOnly, setGaranteReadOnly] = useState(false);

  const etiquetaDocumentoNacional = (nacionalidadId) => ({
    1: 'Cédula dominicana', 2: 'DNI español', 3: 'ID estatal / licencia',
    4: 'Cédula venezolana', 5: 'Cédula colombiana'
  })[Number(nacionalidadId)] || 'Documento nacional';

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
    latitud: null,
    longitud: null,
    precision_ubicacion: null,
    fecha_ubicacion: null,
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
      } catch {
        if (onNotify) onNotify('Error cargando catálogos.', 'error');
      }
    };
    loadCats();
  }, [onNotify]);

  // Formateador de Cédula en vivo (000-0000000-0)
  const formatDocumentoInput = formatDocument;

  // Búsqueda inversa: al digitar documento del cliente, verificar si ya existe como garante
  const handleClienteDocChange = async (e) => {
    const request = ++clientRequest.current;
    const formatted = formatDocumentoInput(e.target.value, formData.tipo_documento_id, formData.nacionalidad_id);
    setFormData(prev => ({ ...prev, numero_documento: formatted }));

    // Si tiene la longitud completa del documento (ej. 11 dígitos para cédula)
    const digits = formatted.replace(/\D/g, '');
    const profile = documentProfile(formData.tipo_documento_id, formData.nacionalidad_id);
    const lookupReady = profile === 'dominican-id' ? digits.length === 11
      : profile === 'spanish-dni' ? formatted.length === 9
        : profile === 'colombian-id' ? digits.length >= 6
          : profile === 'venezuelan-id' ? digits.length >= 6
            : profile === 'us-state-id' ? formatted.length >= 6
              : Number(formData.tipo_documento_id) === 2 ? digits.length === 9
                : Number(formData.tipo_documento_id) === 3 && formatted.length >= 6;
    if (lookupReady && !documentError(formatted, formData.tipo_documento_id, formData.nacionalidad_id)) {
      try {
        const res = await api.getClienteByDoc(formatted);
        if (request !== clientRequest.current) return;
        if (res.data) {
          // Ya existe en el sistema! Cargar datos automáticamente para no digitar dos veces
          if (!formData.id || formData.id !== res.data.id) {
            cargarClienteEnFormulario(res.data);
            if (onNotify) onNotify(`¡Registro encontrado! Se cargaron los datos de ${res.data.nombres} ${res.data.apellidos}.`, 'info');
          }
        }
      } catch {
        // No existe, continuar normalmente
      }
    }
  };

  // Búsqueda del garante por documento:
  // (a) Valida que no sea el mismo documento del cliente
  // (b) Consulta si ya existe en el sistema. Si existe, llena automáticamente en modo solo lectura
  const handleGaranteDocChange = async (e) => {
    const request = ++guarantorRequest.current;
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
        if (request !== guarantorRequest.current) return;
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
      } catch {
        setGaranteReadOnly(false);
      }
    }
  };

  const handleReset = () => {
    clientRequest.current++;
    guarantorRequest.current++;
    setFieldErrors({});
    setFormData(initialFormState);
    setUltimaDireccionGeocodificada('');
    setNivelUbicacion(null);
    setGaranteReadOnly(false);
    setActiveTab('generales');
  };

  const handleClearForm = () => {
    handleReset();
    onNotify?.('Formulario limpiado correctamente.', 'success');
  };

  const cargarClienteEnFormulario = useCallback((cli) => {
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
      latitud: cli.latitud ?? null,
      longitud: cli.longitud ?? null,
      precision_ubicacion: cli.precision_ubicacion ?? null,
      fecha_ubicacion: cli.fecha_ubicacion || null,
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

    setUltimaDireccionGeocodificada(
      cli.latitud !== null && cli.latitud !== undefined && cli.longitud !== null && cli.longitud !== undefined
        ? (cli.direccion || '').trim()
        : ''
    );
    setNivelUbicacion(
      cli.latitud !== null && cli.latitud !== undefined && cli.longitud !== null && cli.longitud !== undefined
        ? 'guardada'
        : null
    );

    if (cli.id_garante) {
      setGaranteReadOnly(true);
    } else {
      setGaranteReadOnly(false);
    }
  }, []);

  const handleSelectFromConsult = useCallback((cli) => {
    api.getClienteById(cli.id).then(res => {
      cargarClienteEnFormulario(res.data);
      setFieldErrors({}); setActiveTab('generales'); setIsEditorOpen(true);
      if (onNotify) onNotify(`Cliente cargado: ${res.data.nombres} ${res.data.apellidos}`, 'success');
    }).catch(err => {
      if (onNotify) onNotify(err.message, 'error');
    });
  }, [cargarClienteEnFormulario, onNotify]);

  useEffect(() => {
    if (!initialClientId) return undefined;
    const timer = setTimeout(() => handleSelectFromConsult({ id: initialClientId }), 0);
    return () => clearTimeout(timer);
  }, [handleSelectFromConsult, initialClientId]);
  const handleSeleccionarUbicacion = async ({ lat, lng, precision = 'manual', resolverDireccion = true }) => {
    const latitud = Number(lat.toFixed(6));
    const longitud = Number(lng.toFixed(6));
    setFormData(prev => ({
      ...prev,
      latitud,
      longitud,
      // Esta columna representa precisión GPS en metros; el origen visual
      // (manual/dirección/sector) se conserva aparte para no enviar texto a PostgreSQL.
      precision_ubicacion: null,
      fecha_ubicacion: new Date().toISOString()
    }));
    setNivelUbicacion(precision);

    if (!resolverDireccion) {
      setUltimaDireccionGeocodificada(formData.direccion.trim());
      return;
    }

    setIsReverseGeocoding(true);
    try {
      const res = await api.obtenerDireccionPorCoordenadas(latitud, longitud);
      const direccionObtenida = (res.data.direccion || '').trim();
      if (direccionObtenida) {
        setFormData(prev => ({
          ...prev,
          direccion: direccionObtenida,
          latitud,
          longitud,
          precision_ubicacion: null,
          fecha_ubicacion: new Date().toISOString()
        }));
        setUltimaDireccionGeocodificada(direccionObtenida);
        if (onNotify) onNotify('Ubicación y dirección residencial preparadas para guardar.', 'success');
      }
    } catch {
      if (onNotify) {
        onNotify('El punto quedó marcado. Complete la dirección manualmente para guardar el cliente.', 'info');
      }
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  const handleDireccionChange = (event) => {
    const direccion = event.target.value;
    const cambioDireccion = ultimaDireccionGeocodificada
      && direccion.trim().toLocaleLowerCase('es') !== ultimaDireccionGeocodificada.toLocaleLowerCase('es');

    setFormData(prev => ({
      ...prev,
      direccion,
      ...(cambioDireccion ? {
        latitud: null,
        longitud: null,
        precision_ubicacion: null,
        fecha_ubicacion: null
      } : {})
    }));
    if (cambioDireccion) setNivelUbicacion(null);
  };

  const handleGeocodificarDireccion = async () => {
    const direccion = formData.direccion.trim();
    if (direccion.length < 5 || geocodingInFlightRef.current) return;
    if (tieneUbicacion && direccion.toLocaleLowerCase('es') === ultimaDireccionGeocodificada.toLocaleLowerCase('es')) return;

    geocodingInFlightRef.current = true;
    setIsGeocoding(true);
    try {
      const res = await api.geocodificarDireccion(direccion);
      handleSeleccionarUbicacion({
        lat: Number(res.data.latitud),
        lng: Number(res.data.longitud),
        precision: res.data.nivel_precision || 'direccion',
        resolverDireccion: false
      });
      setUltimaDireccionGeocodificada(direccion);
      if (onNotify) {
        const mensaje = res.data.nivel_precision === 'sector'
          ? 'Se ubicó el sector. Arrastre el marcador hasta la vivienda exacta.'
          : 'Dirección localizada. Puede ajustar el marcador arrastrándolo.';
        onNotify(mensaje, res.data.nivel_precision === 'sector' ? 'info' : 'success');
      }
    } catch (err) {
      if (onNotify) onNotify(err.message || 'No fue posible ubicar esa dirección.', 'error');
    } finally {
      geocodingInFlightRef.current = false;
      setIsGeocoding(false);
    }
  };

  const handleLimpiarUbicacion = () => {
    setFormData(prev => ({
      ...prev,
      latitud: null,
      longitud: null,
      precision_ubicacion: null,
      fecha_ubicacion: null
    }));
    setNivelUbicacion(null);
  };

  const tieneUbicacion = formData.latitud !== null
    && formData.latitud !== ''
    && formData.longitud !== null
    && formData.longitud !== ''
    && Number.isFinite(Number(formData.latitud))
    && Number.isFinite(Number(formData.longitud));
  const mapaUrl = tieneUbicacion
    ? `https://www.openstreetmap.org/?mlat=${formData.latitud}&mlon=${formData.longitud}#map=18/${formData.latitud}/${formData.longitud}`
    : null;

  // Validaciones y Guardado
  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = clientErrors(formData);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      const first = Object.keys(errors)[0];
      const tab = first.startsWith('garante') ? 'garante' : first.startsWith('telefonos') ? 'telefonos' : first.startsWith('referencias') ? 'referencias' : first.startsWith('familiares') ? 'familiares' : first.startsWith('laborales') ? 'laborales' : first === 'direccion' ? 'direccion' : 'generales';
      setActiveTab(tab);
      onNotify?.('Revise los campos indicados: ' + errors[first], 'error');
      return;
    }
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
      cargarClienteEnFormulario(res.data); setIsEditorOpen(false); await refreshRows();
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
    { header: 'Documento', accessor: 'numero_documento', className: 'font-mono text-xs font-semibold whitespace-nowrap' },
    {
      header: 'Cliente',
      render: (c) => (
        <div>
          <span className="nc-person-name">{c.nombres} {c.apellidos}</span>
          <p className="text-[11px] text-slate-500">{c.correo || 'Sin correo'}</p>
        </div>
      )
    },
    { header: 'Teléfono', accessor: 'telefono_principal', className: 'font-mono text-slate-600 whitespace-nowrap' },
    {
      header: 'Límite Crédito',
      render: (c) => <span className="font-mono">RD$ {Number(c.limite_credito || 0).toLocaleString()}</span>
    },
    {
      header: 'Clasificación',
      render: (c) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.clasificacion === 'Excelente' || c.clasificacion === 'A' ? 'bg-emerald-50 text-emerald-700' :
            c.clasificacion === 'Bueno' || c.clasificacion === 'B' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
          }`}>
          {c.clasificacion}
        </span>
      )
    },
    {
      header: 'Estado',
      render: (c) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.estado === 'Activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}>
          {c.estado}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="nc-module-header bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Clientes y garantes</h2><p className="text-sm">Busque una persona y abra su ficha para editarla.</p></div><button className="nc-record-button" onClick={() => { handleReset(); setIsEditorOpen(true); }}>Nuevo cliente</button></div>
      <RecordTable rows={rows} tableClassName="nc-client-record-table" columns={[...consultColumns, { header: 'Acciones', render: row => <EditButton onClick={() => handleSelectFromConsult(row)} label={'Editar a ' + row.nombres + ' ' + row.apellidos} /> }]} loading={loadingRows} onRefresh={refreshRows} onOpen={handleSelectFromConsult} placeholder="Buscar cliente por nombre, documento o correo" />
      <Modal isOpen={isEditorOpen} onClose={() => { if (!isSaving) setIsEditorOpen(false); }} title={formData.id ? 'Editar cliente' : 'Nuevo cliente'} maxWidth="max-w-6xl">
        {/* Header & Main Control Toolbar */}
        <div className="nc-module-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Registro de Clientes y Garantes</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {formData.id ? `Modificando Cliente: #${formData.id} - ${formData.nombres} ${formData.apellidos}` : 'Alta de nuevo cliente o registro de garante'}
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleClearForm}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center space-x-1.5 transition-all"
              title="Limpiar el formulario actual"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : formData.id ? 'Actualizar Cliente' : 'Guardar Cliente'}</span>
            </button>
          </div>
        </div>

        <div className="nc-client-editor-layout">
          {/* Navegación horizontal de las secciones del formulario */}
          <div className="nc-form-tabs text-xs font-semibold" aria-label="Secciones del formulario">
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
                className={`nc-form-tab ${isActive ? 'is-active' : 'is-idle'} px-4 py-2.5 rounded-t-xl transition-all flex items-center space-x-2 border-b-2 font-medium ${isActive
                    ? 'border-emerald-700 bg-white text-emerald-700 shadow-xs'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-100/50'
                  }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
          </div>
          {/* Contenido de la sección activa */}
          <ValidatedForm noValidate onChangeCapture={() => setFieldErrors({})} onSubmit={handleSubmit} className="nc-client-form-content bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          {/* ======================================================== */}
          {/* TAB 1: DATOS GENERALES */}
          {/* ======================================================== */}
          {activeTab === 'generales' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Identificación y Datos Básicos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="client-document-type" className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Documento *</label>
                  <ValidatedField id="client-document-type" rule="select" as="select" externalError={fieldErrors["tipo_documento_id"]}
                    value={formData.tipo_documento_id}
                    onChange={(e) => setFormData({ ...formData, tipo_documento_id: Number(e.target.value), numero_documento: '' })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    {catalogos.tiposDocumento.map(td => (
                      <option key={td.id} value={td.id}>{Number(td.id) === 1 ? etiquetaDocumentoNacional(formData.nacionalidad_id) : td.nombre}</option>
                    ))}
                  </ValidatedField>
                </div>

                <div>
                  <label htmlFor="client-document-number" className="block text-xs font-semibold text-slate-700 mb-1">Número de Documento *</label>
                  <ValidatedField id="client-document-number" rule="document" documentType={formData.tipo_documento_id} documentNationality={formData.nacionalidad_id} externalError={fieldErrors["numero_documento"]}
                    type="text"
                    required
                    value={formData.numero_documento}
                    onChange={handleClienteDocChange}
                    inputMode={['spanish-dni', 'us-state-id', 'venezuelan-id', 'passport'].includes(documentProfile(formData.tipo_documento_id, formData.nacionalidad_id)) ? 'text' : 'numeric'}
                    placeholder={Number(formData.tipo_documento_id) === 2
                      ? '0-00-00000-0'
                      : Number(formData.tipo_documento_id) === 3
                        ? 'ABC-123456'
                        : ({ 'dominican-id': '000-0000000-0', 'spanish-dni': '12345678Z', 'us-state-id': 'Ej. número de licencia o ID', 'venezuelan-id': 'V-34586317', 'colombian-id': '1234567890' })[documentProfile(formData.tipo_documento_id, formData.nacionalidad_id)]}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Búsqueda inversa automática si ya está registrado como garante.</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nacionalidad *</label>
                  <ValidatedField rule="select" as="select" externalError={fieldErrors["nacionalidad_id"]}
                    value={formData.nacionalidad_id}
                    onChange={(e) => {
                      const nacionalidadId = Number(e.target.value);
                      setFormData(prev => {
                        const tipoActual = Number(prev.tipo_documento_id);
                        // RNC se conserva; las personas usan el documento de identidad
                        // correspondiente al país. El pasaporte queda como opción manual.
                        const tipoSugerido = tipoActual === 2 ? tipoActual : 1;
                        return {
                          ...prev,
                          nacionalidad_id: nacionalidadId,
                          tipo_documento_id: tipoSugerido,
                          numero_documento: tipoSugerido === 2 ? prev.numero_documento : ''
                        };
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    {catalogos.nacionalidades.map(n => (
                      <option key={n.id} value={n.id}>{n.nombre}</option>
                    ))}
                  </ValidatedField>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nombres *</label>
                  <ValidatedField rule="name" externalError={fieldErrors["nombres"]}
                    type="text"
                    required
                    value={formData.nombres}
                    onChange={(e) => setFormData({ ...formData, nombres: sanitizePersonName(e.target.value) })}
                    autoComplete="given-name"
                    placeholder="Ej. Juan Alberto"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos *</label>
                  <ValidatedField rule="name" externalError={fieldErrors["apellidos"]}
                    type="text"
                    required
                    value={formData.apellidos}
                    onChange={(e) => setFormData({ ...formData, apellidos: sanitizePersonName(e.target.value) })}
                    autoComplete="family-name"
                    placeholder="Ej. Pérez Rosario"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha de Nacimiento *</label>
                  <ValidatedField rule="birthDate" externalError={fieldErrors["fecha_nacimiento"]}
                    type="date"
                    required
                    value={formData.fecha_nacimiento}
                    onChange={(e) => setFormData({ ...formData, fecha_nacimiento: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estado Civil *</label>
                  <ValidatedField rule="select" as="select" externalError={fieldErrors["estado_civil"]}
                    value={formData.estado_civil}
                    onChange={(e) => setFormData({ ...formData, estado_civil: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    <option value="Soltero">Soltero(a)</option>
                    <option value="Casado">Casado(a)</option>
                    <option value="Unión Libre">Unión Libre</option>
                    <option value="Divorciado">Divorciado(a)</option>
                    <option value="Viudo">Viudo(a)</option>
                  </ValidatedField>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
                  <ValidatedField rule="email" externalError={fieldErrors["correo"]}
                    type="email"
                    value={formData.correo}
                    onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                    placeholder="cliente@ejemplo.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Límite de Crédito (RD$) *</label>
                  <ValidatedField rule="money" externalError={fieldErrors["limite_credito"]}
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={formData.limite_credito}
                    onKeyDown={preventInvalidPositiveNumberKey}
                    onChange={(e) => setFormData({ ...formData, limite_credito: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-emerald-700 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clasificación Crediticia</label>
                  <ValidatedField rule="select" as="select" externalError={fieldErrors["clasificacion"]}
                    value={formData.clasificacion}
                    onChange={(e) => setFormData({ ...formData, clasificacion: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    <option value="Excelente">Excelente (A)</option>
                    <option value="Bueno">Bueno (B)</option>
                    <option value="Regular">Regular (C)</option>
                  </ValidatedField>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estado en el Sistema</label>
                  <ValidatedField rule="select" as="select" externalError={fieldErrors["estado"]}
                    value={formData.estado}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Inactivo">Inactivo (Inactivación lógica)</option>
                  </ValidatedField>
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
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <label className="block text-xs font-semibold text-slate-700">Dirección Completa *</label>
                      <button
                        type="button"
                        onClick={handleGeocodificarDireccion}
                        disabled={isGeocoding || formData.direccion.trim().length < 5}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isGeocoding ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
                        {isGeocoding ? 'Ubicando…' : 'Ubicar en el mapa'}
                      </button>
                    </div>
                    <ValidatedField rule="text" as="textarea" externalError={fieldErrors["direccion"]}
                      required
                      rows="3"
                      value={formData.direccion}
                      onChange={handleDireccionChange}
                      onBlur={handleGeocodificarDireccion}
                      placeholder="Calle, Número de casa o edificio, Sector, Municipio, Provincia..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Puntos de Referencia e Indicaciones</label>
                    <ValidatedField rule="text" as="textarea" externalError={fieldErrors["referencia_direccion"]}
                      rows="2"
                      value={formData.referencia_direccion}
                      onChange={(e) => setFormData({ ...formData, referencia_direccion: e.target.value })}
                      placeholder="Ej. Frente a la farmacia Carol, cerca del parque central..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 shrink-0 text-emerald-700" />
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {tieneUbicacion ? 'Ubicación residencial registrada' : 'Ubicación residencial no registrada'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {isReverseGeocoding
                            ? 'Obteniendo la dirección del punto seleccionado…'
                            : tieneUbicacion
                              ? (nivelUbicacion === 'sector'
                                ? 'Ubicación aproximada del sector. Ajuste el marcador sobre la vivienda.'
                                : 'Punto residencial marcado. Puede ajustarlo en el mapa.')
                              : 'Ubique la residencia y haga clic sobre el punto exacto.'}
                        </p>
                      </div>
                    </div>
                    {tieneUbicacion && (
                      <button
                        type="button"
                        onClick={handleLimpiarUbicacion}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                      >
                        Quitar ubicación
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 min-h-[310px]">
                  <Suspense fallback={(
                    <div className="flex min-h-[310px] items-center justify-center text-xs font-semibold text-slate-500">
                      Cargando mapa…
                    </div>
                  )}>
                    <ClienteUbicacionMap
                      latitud={formData.latitud}
                      longitud={formData.longitud}
                      onChange={handleSeleccionarUbicacion}
                    />
                  </Suspense>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3">
                    <div>
                      <p className="text-[11px] font-bold text-slate-700">
                        {tieneUbicacion ? 'Residencia marcada' : 'Seleccione la residencia del cliente'}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {tieneUbicacion
                          ? `${Number(formData.latitud).toFixed(6)}, ${Number(formData.longitud).toFixed(6)}`
                          : 'Acerque el mapa y haga clic. Luego puede arrastrar el marcador.'}
                      </p>
                    </div>
                    {tieneUbicacion && (
                      <a
                        href={mapaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Ampliar mapa
                      </a>
                    )}
                  </div>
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
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Teléfono</span>
                </button>
              </div>

              <div className="space-y-3 max-w-2xl">
                {formData.telefonos.map((tel, idx) => (
                  <div key={idx} className="flex items-center space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="w-32">
                      <ValidatedField rule="select" as="select"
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
                      </ValidatedField>
                    </div>

                    <div className="flex-1">
                      <ValidatedField rule="phone" externalError={fieldErrors['telefonos.' + idx + '.numero']}
                        type="tel"
                        inputMode="numeric"
                        maxLength="19"
                        required
                        value={tel.numero}
                        onChange={(e) => {
                          const updated = [...formData.telefonos];
                          updated[idx].numero = formatPhoneNumber(e.target.value);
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
                        className={`px-2 py-1 rounded-md text-[10px] font-bold ${tel.principal === 1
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
                <h3 className="text-sm font-bold text-slate-900">Datos del Garante (Solidario / Fiador)</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Al ingresar el documento, se valida que no sea el cliente. Si ya existe, se cargan sus datos automáticamente. Si no existe, se registra como una nueva persona.
                </p>
              </div>

              {garanteReadOnly && (
                <div className="nc-existing-guarantor flex min-h-11 flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-xs sm:h-11 sm:flex-row sm:items-center sm:justify-between sm:py-0">
                  <div className="flex min-w-0 items-center gap-2 text-emerald-700">
                    <strong className="shrink-0 text-xs font-bold leading-none text-emerald-900">Garante registrado</strong>
                    <span className="truncate text-xs leading-none">Datos cargados en modo de solo lectura.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setGaranteReadOnly(false);
                      setFormData(prev => ({ ...prev, id_garante: null }));
                    }}
                    className="h-8 shrink-0 cursor-pointer rounded-lg border border-emerald-300 bg-white px-3 text-[11px] font-bold leading-none text-emerald-800 transition-colors hover:bg-emerald-100"
                  >
                    Elegir otro garante
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="guarantor-document-type" className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Documento Garante *</label>
                  <ValidatedField id="guarantor-document-type" rule="select" as="select" externalError={fieldErrors["garante_datos.tipo_documento_id"]}
                    disabled={garanteReadOnly}
                    value={formData.garante_datos.tipo_documento_id}
                    onChange={(e) => setFormData({
                      ...formData,
                      garante_datos: { ...formData.garante_datos, tipo_documento_id: Number(e.target.value), numero_documento: '' }
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                  >
                    {catalogos.tiposDocumento.map(td => (
                      <option key={td.id} value={td.id}>{td.nombre}</option>
                    ))}
                  </ValidatedField>
                </div>

                <div>
                  <label htmlFor="guarantor-document-number" className="block text-xs font-semibold text-slate-700 mb-1">Documento del Garante *</label>
                  <ValidatedField id="guarantor-document-number" rule="document" documentType={formData.garante_datos.tipo_documento_id} externalError={fieldErrors["garante_datos.numero_documento"]}
                    type="text"
                    required
                    disabled={garanteReadOnly}
                    value={formData.garante_datos.numero_documento}
                    onChange={handleGaranteDocChange}
                    inputMode={Number(formData.garante_datos.tipo_documento_id) === 3 ? 'text' : 'numeric'}
                    placeholder={Number(formData.garante_datos.tipo_documento_id) === 1
                      ? '000-0000000-0'
                      : Number(formData.garante_datos.tipo_documento_id) === 2
                        ? '0-00-00000-0'
                        : 'ABC-123456'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-medium bg-white disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nombres del Garante *</label>
                  <ValidatedField rule="name" externalError={fieldErrors["garante_datos.nombres"]}
                    type="text"
                    required
                    disabled={garanteReadOnly}
                    value={formData.garante_datos.nombres}
                    onChange={(e) => setFormData({
                      ...formData,
                      garante_datos: { ...formData.garante_datos, nombres: sanitizePersonName(e.target.value) }
                    })}
                    placeholder="Ej. Carlos Manuel"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos del Garante *</label>
                  <ValidatedField rule="name" externalError={fieldErrors["garante_datos.apellidos"]}
                    type="text"
                    required
                    disabled={garanteReadOnly}
                    value={formData.garante_datos.apellidos}
                    onChange={(e) => setFormData({
                      ...formData,
                      garante_datos: { ...formData.garante_datos, apellidos: sanitizePersonName(e.target.value) }
                    })}
                    placeholder="Ej. Martínez Gómez"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono Garante</label>
                  <ValidatedField rule="phone" externalError={fieldErrors["garante_datos.telefono"]}
                    type="tel"
                    inputMode="numeric"
                    maxLength="19"
                    disabled={garanteReadOnly}
                    value={formData.garante_datos.telefono}
                    onChange={(e) => setFormData({
                      ...formData,
                      garante_datos: { ...formData.garante_datos, telefono: formatPhoneNumber(e.target.value) }
                    })}
                    placeholder="809-555-0999"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
                  <ValidatedField rule="email" externalError={fieldErrors["garante_datos.correo"]}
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
                  <ValidatedField rule="text" externalError={fieldErrors["garante_datos.direccion"]}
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
                  <ValidatedField rule="text" externalError={fieldErrors["laborales.empresa"]}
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
                  <ValidatedField rule="text" externalError={fieldErrors["laborales.cargo_ocupacion"]}
                    type="text"
                    value={formData.laborales.cargo_ocupacion}
                    onChange={(e) => setFormData({
                      ...formData,
                      laborales: { ...formData.laborales, cargo_ocupacion: sanitizePersonName(e.target.value) }
                    })}
                    placeholder="Ej. Analista de Sistemas"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tiempo Laborando</label>
                  <ValidatedField rule="text" externalError={fieldErrors["laborales.tiempo_laborando"]}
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
                  <ValidatedField rule="money" externalError={fieldErrors["laborales.sueldo"]}
                    type="number"
                    min="0"
                    step="100"
                    value={formData.laborales.sueldo}
                    onKeyDown={preventInvalidPositiveNumberKey}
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
                  <ValidatedField rule="phone" externalError={fieldErrors["laborales.telefono_empresa"]}
                    type="tel"
                    inputMode="numeric"
                    maxLength="19"
                    value={formData.laborales.telefono_empresa}
                    onChange={(e) => setFormData({
                      ...formData,
                      laborales: { ...formData.laborales, telefono_empresa: formatPhoneNumber(e.target.value) }
                    })}
                    placeholder="809-555-4000"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección de la Empresa</label>
                  <ValidatedField rule="text" externalError={fieldErrors["laborales.direccion_empresa"]}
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
                    <span className="text-xs font-bold text-emerald-700 uppercase">Referencia #{idx + 1} *</span>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nombre Completo *</label>
                      <ValidatedField rule="name" externalError={fieldErrors['referencias.' + idx + '.nombre']}
                        type="text"
                        required
                        value={ref.nombre}
                        onChange={(e) => {
                          const updated = [...formData.referencias];
                          updated[idx].nombre = sanitizePersonName(e.target.value);
                          setFormData({ ...formData, referencias: updated });
                        }}
                        placeholder={`Nombre de referencia #${idx + 1}`}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Teléfono de Contacto *</label>
                      <ValidatedField rule="phone" externalError={fieldErrors['referencias.' + idx + '.telefono']}
                        type="tel"
                        inputMode="numeric"
                        maxLength="19"
                        required
                        value={ref.telefono}
                        onChange={(e) => {
                          const updated = [...formData.referencias];
                          updated[idx].telefono = formatPhoneNumber(e.target.value);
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
                      <ValidatedField rule="name" externalError={fieldErrors['familiares.' + idx + '.nombre']}
                        type="text"
                        value={fam.nombre}
                        onChange={(e) => {
                          const updated = [...formData.familiares];
                          updated[idx].nombre = sanitizePersonName(e.target.value);
                          setFormData({ ...formData, familiares: updated });
                        }}
                        placeholder="Nombre del familiar"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Parentesco</label>
                        <ValidatedField rule="text" externalError={fieldErrors['familiares.' + idx + '.parentesco']}
                          type="text"
                          value={fam.parentesco}
                          onChange={(e) => {
                            const updated = [...formData.familiares];
                            updated[idx].parentesco = sanitizePersonName(e.target.value);
                            setFormData({ ...formData, familiares: updated });
                          }}
                          placeholder="Ej. Esposa, Madre, Hermano"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Teléfono</label>
                        <ValidatedField rule="phone" externalError={fieldErrors['familiares.' + idx + '.telefono']}
                          type="tel"
                          inputMode="numeric"
                          maxLength="19"
                          value={fam.telefono}
                          onChange={(e) => {
                            const updated = [...formData.familiares];
                            updated[idx].telefono = formatPhoneNumber(e.target.value);
                            setFormData({ ...formData, familiares: updated });
                          }}
                          placeholder="809-555-0000"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Dirección</label>
                      <ValidatedField rule="text" externalError={fieldErrors['familiares.' + idx + '.direccion']}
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
          </ValidatedForm>
        </div>

      </Modal>
    </div>
  );
};
