import ConsultasView from './ConsultasView';
import { Modal } from '../components/Modal';
import ValidatedField from '../components/ValidatedField';
import { useState, useEffect, useCallback } from 'react';
import {
  Calculator,
  Search,
  Plus,
  Save,
  RotateCcw
} from 'lucide-react';
import { api } from '../services/api';
import { calcularFechaPrimerPagoDefecto, obtenerFechaSantoDomingo } from '../../shared/fechas.js';
import { ModalDeConsulta } from '../components/ModalDeConsulta';
import { TiposPrestamoModal } from '../components/TiposPrestamoModal';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import { preventInvalidPositiveNumberKey } from '../utils/inputValidation';
import { notifyQueryResult } from '../utils/feedback';

export const AperturaPrestamosView = ({ onNotify, onNavigate, onOpenContrato, currentUser }) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [catalogos, setCatalogos] = useState({
    tiposPrestamo: [],
    tiposPlazo: [],
    tiposAmortizacion: []
  });

  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [clientesLista, setClientesLista] = useState([]);
  const [isClientLoading, setIsClientLoading] = useState(false);
  const [isTiposModalOpen, setIsTiposModalOpen] = useState(false);

  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [proyeccion, setProyeccion] = useState(null);

  // Form State
  const initialParams = {
    monto: 50000,
    plazo: 12,
    tasa: 3.0,
    tipo_prestamo_id: 1,
    tipo_plazo_id: 6, // Mensual
    tipo_amortizacion_id: 2, // Insoluto
    incluye_sabado: false,
    incluye_domingo: false,
    tipo_mora: 'porcentaje',
    valor_mora: 5,
    seguro_tipo: 'repartido',
    seguro_monto: 600,
    gasto_cierre: 1000,
    gasto_cierre_financiado: false,
    fecha_apertura: obtenerFechaSantoDomingo(),
    fecha_primer_pago: ''
  };

  const [formData, setFormData] = useState(initialParams);

  // Cargar catálogos
  const loadCatalogos = useCallback(async () => {
    try {
      const res = await api.getCatalogos();
      setCatalogos({
        tiposPrestamo: res.data.tiposPrestamo || [],
        tiposPlazo: res.data.tiposPlazo || [],
        tiposAmortizacion: res.data.tiposAmortizacion || []
      });
      if (res.data.tiposPrestamo.length > 0) {
        setFormData((prev) => prev.tipo_prestamo_id
          ? prev
          : { ...prev, tipo_prestamo_id: res.data.tiposPrestamo[0].id });
      }
    } catch {
      if (onNotify) onNotify('Error cargando catálogos.', 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    // Carga externa necesaria al montar la apertura de préstamos.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCatalogos();
  }, [loadCatalogos]);

  const tipoPlazoSeleccionado = catalogos.tiposPlazo.find(
    (tipo) => Number(tipo.id) === Number(formData.tipo_plazo_id)
  );
  const fechaPrimerPagoPorDefecto = tipoPlazoSeleccionado && formData.fecha_apertura
    ? calcularFechaPrimerPagoDefecto(
      formData.fecha_apertura,
      tipoPlazoSeleccionado.codigo,
      tipoPlazoSeleccionado.dias,
      Boolean(formData.incluye_sabado),
      Boolean(formData.incluye_domingo)
    )
    : '';

  // Al abrir modal de clientes
  const handleOpenClientModal = async () => {
    setIsClientLoading(true);
    setIsClientModalOpen(true);
    try {
      const res = await api.getClientes({ estado: 'Activo' });
      const clientes = res.data || [];
      setClientesLista(clientes);
      notifyQueryResult(onNotify, 'clientes activos', clientes.length);
    } catch {
      if (onNotify) onNotify('Error cargando lista de clientes.', 'error');
    } finally {
      setIsClientLoading(false);
    }
  };

  const handleSelectClient = (cli) => {
    api.getClienteById(cli.id).then(res => {
      setClienteSeleccionado(res.data);
      setProyeccion(null); // Reset simulación al cambiar cliente
      if (onNotify) onNotify(`Cliente seleccionado: ${res.data.nombres} ${res.data.apellidos}`, 'info');
    }).catch(err => {
      if (onNotify) onNotify(err.message, 'error');
    });
  };

  // Botón Calcular (Simulación y Tabla Virtual)
  const handleCalcular = async () => {
    if (!formData.monto || Number(formData.monto) <= 0) {
      if (onNotify) onNotify('Ingrese un monto válido mayor a 0.', 'error');
      return;
    }
    if (!formData.plazo || Number(formData.plazo) <= 0) {
      if (onNotify) onNotify('Ingrese un plazo válido (número de cuotas).', 'error');
      return;
    }
    if (formData.tasa === undefined || Number(formData.tasa) < 0) {
      if (onNotify) onNotify('Ingrese una tasa de interés válida.', 'error');
      return;
    }

    setIsCalculating(true);
    try {
      const res = await api.calcularPrestamo({
        ...formData,
        cliente_id: clienteSeleccionado ? clienteSeleccionado.id : null
      });
      setProyeccion(res.data);
      if (onNotify) onNotify('Tabla de amortización calculada con éxito.', 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSolicitarGuardar = () => {
    if (!clienteSeleccionado) {
      if (onNotify) onNotify('Debe seleccionar un cliente mediante el modal de consulta.', 'error');
      return;
    }
    if (!proyeccion) {
      if (onNotify) onNotify('Debe presionar "Calcular" antes de poder guardar el préstamo.', 'error');
      return;
    }
    if (proyeccion.creditoInfo && proyeccion.creditoInfo.superaLimite) {
      if (onNotify) onNotify(`El monto excede el crédito disponible del cliente (Disponible: RD$ ${proyeccion.creditoInfo.credito_disponible.toLocaleString()}).`, 'error');
      return;
    }

    setIsConfirmOpen(true);
  };

  // Guardar Préstamo
  const handleGuardar = async () => {
    setIsConfirmOpen(false);

    setIsSaving(true);
    try {
      const res = await api.crearPrestamo({
        ...formData,
        cliente_id: clienteSeleccionado.id,
        fecha_primer_pago: proyeccion.fechaPrimerPago
      });
      setEditorOpen(false); setRefreshKey(key => key + 1);
      if (onNotify) onNotify(`¡Préstamo aperturado exitosamente! Contrato #${res.data.numero}`, 'success');
      if (onOpenContrato) onOpenContrato(res.data);
      // Reset
      setFormData(initialParams);
      setClienteSeleccionado(null);
      setProyeccion(null);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForm = () => {
    setFormData(initialParams);
    setClienteSeleccionado(null);
    setProyeccion(null);
  };

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const tipoPlazoActual = catalogos.tiposPlazo.find(tp => tp.id === Number(formData.tipo_plazo_id));
  const esDiario = tipoPlazoActual && tipoPlazoActual.codigo === 'diario';

  const clientModalColumns = [
    { header: 'Documento', accessor: 'numero_documento', className: 'font-mono text-xs font-semibold whitespace-nowrap' },
    {
      header: 'Cliente',
      render: (c) => (
        <div>
          <span className="font-bold text-slate-900">{c.nombres} {c.apellidos}</span>
          <p className="text-[11px] text-slate-500">{c.correo || 'Sin correo'}</p>
        </div>
      )
    },
    {
      header: 'Límite de Crédito',
      render: (c) => <span className="font-mono text-xs font-semibold">{formatMoneda(c.limite_credito)}</span>
    },
    {
      header: 'Deuda Actual',
      render: (c) => <span className="font-mono text-xs font-semibold text-rose-600">{formatMoneda(c.deuda_actual)}</span>
    },
    {
      header: 'Clasificación',
      render: (c) => (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
          {c.clasificacion}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <ConsultasView title="Préstamos" refreshKey={refreshKey} currentUser={currentUser} onNotify={onNotify} onNavigate={onNavigate} onOpenContrato={onOpenContrato} headerActions={<div className="flex flex-wrap gap-2"><button className="nc-record-button" onClick={() => { setFormData(initialParams); setProyeccion(null); setClienteSeleccionado(null); setEditorOpen(true); }}>Nuevo préstamo</button><button className="nc-record-button" onClick={() => setIsTiposModalOpen(true)}>Tipos de préstamo</button></div>} />
      <Modal isOpen={editorOpen} onClose={() => { if (!isSaving) setEditorOpen(false); }} title="Nuevo préstamo" maxWidth="max-w-6xl">
        {/* Top Header */}
        <div className="nc-module-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <Calculator className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Apertura de Préstamos</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Simulación, cálculo de amortización y generación de tabla de cuotas.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center space-x-1.5 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>

            <button
              type="button"
              onClick={handleCalcular}
              disabled={isCalculating}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs disabled:opacity-50"
            >
              <Calculator className="w-4 h-4 text-emerald-400" />
              <span>{isCalculating ? 'Calculando...' : 'Calcular Simulación'}</span>
            </button>

            <button
              type="button"
              onClick={handleSolicitarGuardar}
              disabled={isSaving || !proyeccion}
              className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md ${proyeccion
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Aperturando...' : 'Guardar Préstamo'}</span>
            </button>
          </div>
        </div>

        {/* Client Selector & Credit Summary Bar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <button
                type="button"
                onClick={handleOpenClientModal}
                className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center space-x-2 transition-colors border border-emerald-200"
              >
                <Search className="w-4 h-4" />
                <span>{clienteSeleccionado ? 'Cambiar Cliente' : 'Seleccionar Cliente (Modal)'}</span>
              </button>

              {clienteSeleccionado ? (
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-sm text-slate-900">
                      {clienteSeleccionado.nombres} {clienteSeleccionado.apellidos}
                    </span>
                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {clienteSeleccionado.numero_documento}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      Clase: {clienteSeleccionado.clasificacion}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tel: {clienteSeleccionado.telefonos && clienteSeleccionado.telefonos[0] ? clienteSeleccionado.telefonos[0].numero : 'N/D'} | Garante: {clienteSeleccionado.garante ? `${clienteSeleccionado.garante.nombres} ${clienteSeleccionado.garante.apellidos}` : 'Sin garante'}
                  </p>
                </div>
              ) : (
                <span className="text-xs text-slate-400 italic">
                  Ningún cliente seleccionado. Haga clic para buscar y cargar datos.
                </span>
              )}
            </div>

            {/* Credit Limit Overview */}
            {clienteSeleccionado && (
              <div className="flex items-center space-x-6 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-6 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Límite Total</span>
                  <span className="font-mono font-bold text-slate-700">{formatMoneda(clienteSeleccionado.limite_credito)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Deuda Activa</span>
                  <span className="font-mono font-bold text-rose-600">{formatMoneda(clienteSeleccionado.credito_utilizado)}</span>
                </div>
                <div>
                  <span className="text-emerald-600 block text-[10px] uppercase font-bold">Disponible</span>
                  <span className={`font-mono font-extrabold text-sm ${clienteSeleccionado.credito_disponible < formData.monto ? 'text-rose-600' : 'text-emerald-600'
                    }`}>
                    {formatMoneda(clienteSeleccionado.credito_disponible)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Parameters Configuration Form */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
            <span>Parámetros Financieros del Préstamo</span>
            <span className="text-xs text-slate-400 font-normal">* Complete los campos y haga clic en "Calcular Simulación"</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Monto */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monto Solicitado (RD$) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">$</span>
                <ValidatedField rule="money"
                  type="number"
                  onKeyDown={preventInvalidPositiveNumberKey}
                  min="1000"
                  step="500"
                  required
                  value={formData.monto}
                  onChange={(e) => {
                    setFormData({ ...formData, monto: Number(e.target.value) });
                    setProyeccion(null);
                  }}
                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-emerald-700 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                />
              </div>
            </div>

            {/* Plazo */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Plazo (Cantidad de Cuotas) *</label>
              <ValidatedField rule="integer"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="1"
                max="120"
                required
                value={formData.plazo}
                onChange={(e) => {
                  setFormData({ ...formData, plazo: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              />
            </div>

            {/* Tasa de Interés */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tasa de Interés (% Mensual Nominal) *</label>
              <div className="relative">
                <ValidatedField rule="percent" max={100}
                  type="number"
                  onKeyDown={preventInvalidPositiveNumberKey}
                  min="0"
                  step="0.1"
                  required
                  value={formData.tasa}
                  onChange={(e) => {
                    setFormData({ ...formData, tasa: Number(e.target.value) });
                    setProyeccion(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">%</span>
              </div>
            </div>

            {/* Tipo de Préstamo con Botón de Creación Inline */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Tipo de Préstamo *</label>
                <button
                  type="button"
                  onClick={() => setIsTiposModalOpen(true)}
                  className="text-[10px] text-emerald-600 hover:text-emerald-800 font-bold flex items-center space-x-0.5"
                  title="Crear nuevo tipo de préstamo al vuelo"
                >
                  <Plus className="w-3 h-3" />
                  <span>Nuevo Tipo</span>
                </button>
              </div>
              <ValidatedField rule="select" as="select"
                value={formData.tipo_prestamo_id}
                onChange={(e) => {
                  setFormData({ ...formData, tipo_prestamo_id: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              >
                {catalogos.tiposPrestamo.map(tp => (
                  <option key={tp.id} value={tp.id}>{tp.nombre}</option>
                ))}
              </ValidatedField>
            </div>

            {/* Tipo de Plazo */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Frecuencia / Tipo de Plazo *</label>
              <ValidatedField rule="select" as="select"
                value={formData.tipo_plazo_id}
                onChange={(e) => {
                  setFormData({ ...formData, tipo_plazo_id: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white font-medium"
              >
                {catalogos.tiposPlazo.map(tpl => (
                  <option key={tpl.id} value={tpl.id}>{tpl.nombre} ({tpl.dias} días)</option>
                ))}
              </ValidatedField>
            </div>

            {/* Tipo de Amortización */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Amortización *</label>
              <ValidatedField rule="select" as="select"
                value={formData.tipo_amortizacion_id}
                onChange={(e) => {
                  setFormData({ ...formData, tipo_amortizacion_id: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white font-medium"
              >
                {catalogos.tiposAmortizacion.map(ta => (
                  <option key={ta.id} value={ta.id}>{ta.nombre}</option>
                ))}
              </ValidatedField>
            </div>

            {/* Fecha Apertura */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha de Apertura *</label>
              <ValidatedField rule="date"
                type="date"
                required
                value={formData.fecha_apertura}
                onChange={(e) => {
                  setFormData({ ...formData, fecha_apertura: e.target.value });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>

            {/* Fecha Primer Pago (Editable) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha Primer Pago (Editable)</label>
              <ValidatedField rule="date" min={formData.fecha_apertura}
                type="date"
                value={formData.fecha_primer_pago || fechaPrimerPagoPorDefecto}
                onChange={(e) => {
                  setFormData({ ...formData, fecha_primer_pago: e.target.value });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          </div>

          {/* Parámetros Adicionales: Exclusión Fines de Semana, Seguro, Gasto de Cierre y Mora */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
            {/* Exclusión fines de semana para préstamos diarios */}
            {esDiario && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2 col-span-1 sm:col-span-2">
                <span className="text-xs font-bold text-amber-900 block">Días no laborables (Préstamos Diarios)</span>
                <div className="flex items-center space-x-4 text-xs text-amber-950">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.incluye_sabado}
                      onChange={(e) => {
                        setFormData({ ...formData, incluye_sabado: e.target.checked });
                        setProyeccion(null);
                      }}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Cobrar Sábados</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.incluye_domingo}
                      onChange={(e) => {
                        setFormData({ ...formData, incluye_domingo: e.target.checked });
                        setProyeccion(null);
                      }}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Cobrar Domingos</span>
                  </label>
                </div>
                <p className="text-[10px] text-amber-700">Los días excluidos se saltan automáticamente al calcular las fechas de pago.</p>
              </div>
            )}

            {/* Gasto de Cierre */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gasto de Cierre Legal (RD$)</label>
              <ValidatedField rule="money"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="0"
                value={formData.gasto_cierre}
                onChange={(e) => {
                  setFormData({ ...formData, gasto_cierre: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
              <label className="flex items-center space-x-1.5 text-xs text-slate-600 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.gasto_cierre_financiado}
                  onChange={(e) => {
                    setFormData({ ...formData, gasto_cierre_financiado: e.target.checked });
                    setProyeccion(null);
                  }}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-medium">Financiar gasto en las cuotas</span>
              </label>
            </div>

            {/* Seguro */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Seguro del Préstamo</label>
                <ValidatedField rule="select" as="select"
                  value={formData.seguro_tipo}
                  onChange={(e) => {
                    setFormData({ ...formData, seguro_tipo: e.target.value });
                    setProyeccion(null);
                  }}
                  className="text-[10px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                >
                  <option value="fijo">Monto Fijo / Cuota</option>
                  <option value="repartido">Repartido en Plazo</option>
                </ValidatedField>
              </div>
              <ValidatedField rule="money"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="0"
                value={formData.seguro_monto}
                onChange={(e) => {
                  setFormData({ ...formData, seguro_monto: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
            </div>

            {/* Mora */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Mora por Atraso</label>
                <ValidatedField rule="select" as="select"
                  value={formData.tipo_mora}
                  onChange={(e) => {
                    setFormData({ ...formData, tipo_mora: e.target.value });
                    setProyeccion(null);
                  }}
                  className="text-[10px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                >
                  <option value="porcentaje">Porcentaje (%)</option>
                  <option value="monto">Monto Fijo (RD$)</option>
                </ValidatedField>
              </div>
              <ValidatedField rule="money"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="0"
                value={formData.valor_mora}
                onChange={(e) => {
                  setFormData({ ...formData, valor_mora: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
            </div>
          </div>
        </div>

        {/* Virtual Table & Calculation Output */}
        {proyeccion && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  Simulación Generada: {proyeccion.tipoAmortizacion.nombre}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-1">Tabla de Amortización Virtual</h3>
                <p className="text-xs text-slate-500">
                  Primer pago programado para: <span className="font-bold text-slate-700">{proyeccion.fechaPrimerPago}</span>
                </p>
              </div>

              {/* Financial Highlights */}
              <div className="flex items-center space-x-4 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Desembolso Neto</span>
                  <span className="font-mono font-extrabold text-emerald-600 text-sm">{formatMoneda(proyeccion.desembolso)}</span>
                </div>
                <div className="border-l border-slate-200 pl-4">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Intereses</span>
                  <span className="font-mono font-bold text-slate-800">{formatMoneda(proyeccion.totalInteres)}</span>
                </div>
                <div className="border-l border-slate-200 pl-4">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total a Pagar</span>
                  <span className="font-mono font-extrabold text-emerald-700 text-sm">{formatMoneda(proyeccion.totalPagar)}</span>
                </div>
              </div>
            </div>

            {/* Virtual Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[380px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 font-semibold text-slate-600 z-10">
                  <tr>
                    <th className="py-2.5 px-3 text-center">#</th>
                    <th className="py-2.5 px-3">Fecha Pago</th>
                    <th className="py-2.5 px-3 text-right">Capital</th>
                    <th className="py-2.5 px-3 text-right">Interés</th>
                    <th className="py-2.5 px-3 text-right">Seguro</th>
                    {formData.gasto_cierre_financiado && <th className="py-2.5 px-3 text-right">Gasto Cierre</th>}
                    <th className="py-2.5 px-3 text-right font-bold text-emerald-900">Cuota Total</th>
                    <th className="py-2.5 px-3 text-right">Balance</th>
                    <th className="py-2.5 px-3 text-center">Restantes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white font-mono">
                  {proyeccion.cuotas.map((c) => (
                    <tr key={c.numero_cuota} className="hover:bg-slate-50/80">
                      <td className="py-2 px-3 text-center text-slate-400 font-sans">{c.numero_cuota}</td>
                      <td className="py-2 px-3 font-sans font-medium text-slate-700">{c.fecha_pago}</td>
                      <td className="py-2 px-3 text-right text-slate-800">{formatMoneda(c.capital)}</td>
                      <td className="py-2 px-3 text-right text-slate-800">{formatMoneda(c.interes)}</td>
                      <td className="py-2 px-3 text-right text-slate-500">{formatMoneda(c.seguro)}</td>
                      {formData.gasto_cierre_financiado && (
                        <td className="py-2 px-3 text-right text-slate-500">{formatMoneda(c.gasto_cierre)}</td>
                      )}
                      <td className="py-2 px-3 text-right font-bold text-emerald-700">{formatMoneda(c.valor_cuota)}</td>
                      <td className="py-2 px-3 text-right text-slate-600">{formatMoneda(c.balance)}</td>
                      <td className="py-2 px-3 text-center font-sans text-slate-400">{c.cuotas_restantes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </Modal>
      {/* Client Consultation Modal */}
      <ModalDeConsulta
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        title="Seleccionar Cliente para Apertura"
        data={clientesLista}
        columns={clientModalColumns}
        onSelect={handleSelectClient}
        searchPlaceholder="Buscar cliente por documento, nombre o correo..."
        isLoading={isClientLoading}
      />

      {/* Auxiliary Loan Types Modal */}
      <TiposPrestamoModal
        isOpen={isTiposModalOpen}
        onClose={() => setIsTiposModalOpen(false)}
        onCreatedOrUpdated={(nuevoTipo) => {
          loadCatalogos();
          if (nuevoTipo) {
            setFormData(prev => ({ ...prev, tipo_prestamo_id: nuevoTipo.id }));
          }
        }}
        onNotify={onNotify}
      />

      <ConfirmActionModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleGuardar}
        title="Confirmar apertura del préstamo"
        description="Se creará el contrato y su cronograma de cuotas con los datos calculados."
        details={[
          { label: 'Cliente', value: clienteSeleccionado ? `${clienteSeleccionado.nombres} ${clienteSeleccionado.apellidos}` : '—' },
          { label: 'Monto financiado', value: formatMoneda(formData.monto) },
          { label: 'Número de cuotas', value: formData.plazo },
          { label: 'Desembolso neto', value: formatMoneda(proyeccion?.desembolso) }
        ]}
        confirmLabel="Aperturar préstamo"
        isProcessing={isSaving}
      />
    </div>
  );
};
