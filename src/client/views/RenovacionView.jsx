import ValidatedField from '../components/ValidatedField';
import { todayISO } from '../../shared/fieldValidation.js';
import { useState, useEffect, useCallback } from 'react';
import {
  RefreshCcw,
  Search,
  Save
} from 'lucide-react';
import { api } from '../services/api';
import { ModalDeConsulta } from '../components/ModalDeConsulta';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import { preventInvalidPositiveNumberKey } from '../utils/inputValidation';
import { notifyQueryResult } from '../utils/feedback';

export const RenovacionView = ({ onNotify, initialClientId }) => {
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [clientesLista, setClientesLista] = useState([]);
  const [isClientLoading, setIsClientLoading] = useState(false);

  // Préstamos activos del cliente con sus 3 bases calculadas
  const [prestamosActivos, setPrestamosActivos] = useState([]);
  const [selectedLoansMap, setSelectedLoansMap] = useState({}); // { [prestamoId]: { selected: boolean, base_saldo: 'capital_pendiente' | 'balance_fecha' | 'balance_general' } }

  // Catálogos para el nuevo préstamo
  const [catalogos, setCatalogos] = useState({ tiposPrestamo: [], tiposPlazo: [], tiposAmortizacion: [] });

  // Parámetros del nuevo préstamo
  const initialNewLoanParams = {
    monto: 100000,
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
    seguro_monto: 1000,
    gasto_cierre: 1500,
    gasto_cierre_financiado: false,
    fecha_apertura: todayISO(),
    fecha_primer_pago: ''
  };

  const [newLoanData, setNewLoanData] = useState(initialNewLoanParams);
  const [proyeccion, setProyeccion] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isConfirmRenewalOpen, setIsConfirmRenewalOpen] = useState(false);

  // Cargar catálogos
  useEffect(() => {
    api.getCatalogos().then(res => {
      setCatalogos({
        tiposPrestamo: res.data.tiposPrestamo || [],
        tiposPlazo: res.data.tiposPlazo || [],
        tiposAmortizacion: res.data.tiposAmortizacion || []
      });
    }).catch((err) => {
      if (onNotify) onNotify(err.message || 'No fue posible cargar los catálogos de renovación.', 'error');
    });
  }, [onNotify]);

  // Cargar préstamos activos del cliente
  const loadClientePrestamos = useCallback(async (clienteId) => {
    try {
      const res = await api.getPrestamosParaRenovar(clienteId);
      const prestamos = res.data || [];
      setPrestamosActivos(prestamos);
      // Reset selección
      const map = {};
      prestamos.forEach(p => {
        map[p.id] = { selected: false, base_saldo: 'capital_pendiente' };
      });
      setSelectedLoansMap(map);
      notifyQueryResult(onNotify, 'préstamos activos para renovar', prestamos.length);
      return true;
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
      return false;
    }
  }, [onNotify]);

  // Abrir Modal de Clientes
  const handleOpenClientModal = async () => {
    setIsClientLoading(true);
    setIsClientModalOpen(true);
    try {
      const res = await api.getClientes({ estado: 'Activo' });
      const clientes = res.data || [];
      setClientesLista(clientes);
      notifyQueryResult(onNotify, 'clientes activos', clientes.length);
    } catch {
      if (onNotify) onNotify('Error cargando clientes.', 'error');
    } finally {
      setIsClientLoading(false);
    }
  };

  const handleSelectClient = useCallback(async (cli) => {
    setClienteSeleccionado(cli);
    setProyeccion(null);
    const loaded = await loadClientePrestamos(cli.id);
    if (!loaded) setClienteSeleccionado(null);
  }, [loadClientePrestamos]);

  useEffect(() => {
    if (!initialClientId) return;
    let active = true;
    api.getClienteById(initialClientId).then(res => { if (active) handleSelectClient(res.data); }).catch(error => onNotify?.(error.message, 'error'));
    return () => { active = false; };
  }, [initialClientId, handleSelectClient, onNotify]);
  // Toggle selección de préstamo a renovar (máximo 3)
  const handleToggleLoanSelection = (loanId) => {
    const current = selectedLoansMap[loanId] || { selected: false, base_saldo: 'capital_pendiente' };
    const selectedCount = Object.values(selectedLoansMap).filter(x => x.selected).length;

    if (!current.selected && selectedCount >= 3) {
      if (onNotify) onNotify('Solo puede seleccionar un máximo de tres (3) préstamos para renovar.', 'error');
      return;
    }

    setSelectedLoansMap(prev => ({
      ...prev,
      [loanId]: {
        ...current,
        selected: !current.selected
      }
    }));
    setProyeccion(null);
  };

  // Cambiar base de saldo por préstamo
  const handleChangeLoanBase = (loanId, base) => {
    setSelectedLoansMap(prev => ({
      ...prev,
      [loanId]: {
        ...(prev[loanId] || {}),
        base_saldo: base
      }
    }));
    setProyeccion(null);
  };

  // Calcular totales seleccionados a cancelar
  const calcularTotalesCancelacion = () => {
    let totalCancelacion = 0;
    let totalCondonacion = 0;
    const listaSeleccionada = [];

    Object.keys(selectedLoansMap).forEach(idStr => {
      const item = selectedLoansMap[idStr];
      if (item && item.selected) {
        const p = prestamosActivos.find(x => x.id === Number(idStr));
        if (p) {
          const montoCancelado = p.bases_saldo[item.base_saldo];
          const descuento = Math.max(0, p.bases_saldo.balance_general - montoCancelado);
          totalCancelacion += montoCancelado;
          totalCondonacion += descuento;
          listaSeleccionada.push({
            prestamo_id: p.id,
            prestamo_numero: p.numero,
            base_saldo: item.base_saldo,
            monto_cancelado: montoCancelado,
            descuento
          });
        }
      }
    });

    return {
      totalCancelacion: Number(totalCancelacion.toFixed(2)),
      totalCondonacion: Number(totalCondonacion.toFixed(2)),
      listaSeleccionada
    };
  };

  const { totalCancelacion, totalCondonacion, listaSeleccionada } = calcularTotalesCancelacion();

  // Calcular simulación del nuevo préstamo
  const handleCalcularNuevo = async () => {
    if (listaSeleccionada.length === 0) {
      if (onNotify) onNotify('Debe seleccionar al menos un préstamo para renovar.', 'error');
      return;
    }

    if (Number(newLoanData.monto) < totalCancelacion) {
      if (onNotify) onNotify(`El monto del nuevo préstamo no puede ser menor a la suma de los saldos a cancelar (Mínimo: RD$ ${totalCancelacion.toLocaleString()}).`, 'error');
      return;
    }

    setIsCalculating(true);
    try {
      const res = await api.calcularPrestamo({
        ...newLoanData,
        cliente_id: clienteSeleccionado.id
      });
      setProyeccion(res.data);
      if (onNotify) onNotify('Simulación calculada. Verifique el desembolso final neto.', 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSolicitarRenovacion = () => {
    if (listaSeleccionada.length === 0) {
      if (onNotify) onNotify('Seleccione al menos un préstamo para renovar.', 'error');
      return;
    }
    if (!proyeccion) {
      if (onNotify) onNotify('Presione "Calcular Simulación" antes de procesar la renovación.', 'error');
      return;
    }
    if (Number(newLoanData.monto) < totalCancelacion) {
      if (onNotify) onNotify('El monto del nuevo préstamo no puede ser menor a los saldos cancelados.', 'error');
      return;
    }

    setIsConfirmRenewalOpen(true);
  };

  // Procesar Renovación en 1 Transacción Atómica
  const handleProcesarRenovacion = async () => {
    setIsConfirmRenewalOpen(false);

    setIsProcessing(true);
    try {
      const res = await api.procesarRenovacion({
        cliente_id: clienteSeleccionado.id,
        prestamos_a_renovar: listaSeleccionada.map(x => ({
          prestamo_id: x.prestamo_id,
          base_saldo: x.base_saldo
        })),
        nuevo_prestamo_params: newLoanData
      });

      if (onNotify) onNotify(`¡Renovación procesada con éxito! Nuevo Préstamo #${res.data.prestamo_nuevo.numero}. Desembolso neto: RD$ ${res.data.desembolso_final.toLocaleString()}`, 'success');
      // Reset
      setClienteSeleccionado(null);
      setPrestamosActivos([]);
      setProyeccion(null);
      setNewLoanData(initialNewLoanParams);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const clientModalColumns = [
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
    {
      header: 'Préstamos Activos',
      render: (c) => (
        <span className="font-bold text-xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
          {c.prestamos_activos || 0} activos
        </span>
      )
    },
    {
      header: 'Deuda Actual',
      render: (c) => <span className="font-mono text-xs font-semibold text-rose-600">{formatMoneda(c.deuda_actual)}</span>
    }
  ];

  const desembolsoFinalEstimado = proyeccion
    ? Number((proyeccion.desembolso - totalCancelacion).toFixed(2))
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="nc-module-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-xl">
              <RefreshCcw className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Renovación de Préstamos</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Consolidación y apertura de nuevo crédito cancelando hasta 3 préstamos activos en una sola transacción.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleCalcularNuevo}
            disabled={isCalculating || listaSeleccionada.length === 0}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <RefreshCcw className={`w-3.5 h-3.5 text-emerald-100 ${isCalculating ? 'animate-spin' : ''}`} />
            <span>{isCalculating ? 'Calculando...' : 'Calcular Simulación'}</span>
          </button>

          <button
            type="button"
            onClick={handleSolicitarRenovacion}
            disabled={isProcessing || !proyeccion || listaSeleccionada.length === 0}
            className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md ${proyeccion && listaSeleccionada.length > 0
                ? 'bg-emerald-800 hover:bg-emerald-900 text-white shadow-emerald-900/15'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
          >
            <Save className="w-4 h-4" />
            <span>{isProcessing ? 'Procesando Transacción...' : 'Procesar Renovación'}</span>
          </button>
        </div>
      </div>

      {/* Step 1: Client Selection */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={handleOpenClientModal}
              className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center space-x-2 transition-colors border border-emerald-200"
            >
              <Search className="w-4 h-4" />
              <span>{clienteSeleccionado ? 'Cambiar Cliente' : 'Seleccionar Cliente Obligatorio'}</span>
            </button>

            {clienteSeleccionado ? (
              <div>
                <span className="font-extrabold text-sm text-slate-900">
                  {clienteSeleccionado.nombres} {clienteSeleccionado.apellidos}
                </span>
                <span className="text-xs font-mono text-slate-500 ml-2 bg-slate-100 px-2 py-0.5 rounded-md">
                  {clienteSeleccionado.numero_documento}
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-400 italic">
                Paso 1: Es indispensable seleccionar primero al cliente para consultar sus préstamos vigentes.
              </span>
            )}
          </div>

          {clienteSeleccionado && (
            <div className="text-right text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Préstamos Activos</span>
              <span className="font-bold text-slate-800">{prestamosActivos.length} disponibles para renovar</span>
            </div>
          )}
        </div>
      </div>

      {/* Step 2: Active Loans Selection with 3 Balance Bases */}
      {clienteSeleccionado && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Paso 2: Seleccione los Préstamos a Renovar (Máximo 3)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Elija la base de saldo a cancelar por cada préstamo.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full">
              {listaSeleccionada.length} de 3 seleccionados
            </span>
          </div>

          {prestamosActivos.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              Este cliente no posee préstamos activos para renovar.
            </div>
          ) : (
            <div className="space-y-3">
              {prestamosActivos.map((p) => {
                const isSelected = selectedLoansMap[p.id]?.selected || false;
                const baseActual = selectedLoansMap[p.id]?.base_saldo || 'capital_pendiente';

                return (
                  <div
                    key={p.id}
                    className={`nc-renewal-loan-row p-4 rounded-xl border transition-all ${isSelected
                        ? 'is-selected border-emerald-700 bg-emerald-50 ring-1 ring-emerald-600/15'
                        : 'border-slate-200 hover:bg-slate-50/60'
                      }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Checkbox & Loan Info */}
                      <div className="flex items-start space-x-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleLoanSelection(p.id)}
                          className="mt-1 rounded text-emerald-800 focus:ring-emerald-600 w-4 h-4 cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-extrabold text-sm text-slate-900 font-mono">#{p.numero}</span>
                            <span className="text-xs text-slate-500">({p.tipo_prestamo_nombre} • {p.tipo_amortizacion_nombre})</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Monto Original: {formatMoneda(p.monto)} | Plazo: {p.plazo} cuotas | Tasa: {p.tasa}%
                          </p>
                        </div>
                      </div>

                      {/* 3 Balance Bases Selector */}
                      {isSelected ? (
                        <div className="nc-renewal-balance-options flex flex-wrap items-center gap-3 text-xs">
                          {/* Base 1: Solo Capital */}
                          <label className={`nc-renewal-balance-option cursor-pointer p-2.5 rounded-lg border transition-all ${baseActual === 'capital_pendiente'
                              ? 'is-selected border-emerald-700 bg-white font-bold text-emerald-950 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-600'
                            }`}>
                            <input
                              type="radio"
                              name={`base_${p.id}`}
                              value="capital_pendiente"
                              checked={baseActual === 'capital_pendiente'}
                              onChange={() => handleChangeLoanBase(p.id, 'capital_pendiente')}
                              className="sr-only"
                            />
                            <span className="nc-renewal-balance-label block text-[10px] text-slate-400 font-normal">Base 1: Capital Pendiente</span>
                            <span className="font-mono">{formatMoneda(p.bases_saldo.capital_pendiente)}</span>
                          </label>

                          {/* Base 2: Balance a la Fecha */}
                          <label className={`nc-renewal-balance-option cursor-pointer p-2.5 rounded-lg border transition-all ${baseActual === 'balance_fecha'
                              ? 'is-selected border-emerald-700 bg-white font-bold text-emerald-950 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-600'
                            }`}>
                            <input
                              type="radio"
                              name={`base_${p.id}`}
                              value="balance_fecha"
                              checked={baseActual === 'balance_fecha'}
                              onChange={() => handleChangeLoanBase(p.id, 'balance_fecha')}
                              className="sr-only"
                            />
                            <span className="nc-renewal-balance-label block text-[10px] text-slate-400 font-normal">Base 2: Exigible a la Fecha</span>
                            <span className="font-mono">{formatMoneda(p.bases_saldo.balance_fecha)}</span>
                          </label>

                          {/* Base 3: Balance General */}
                          <label className={`nc-renewal-balance-option cursor-pointer p-2.5 rounded-lg border transition-all ${baseActual === 'balance_general'
                              ? 'is-selected border-emerald-700 bg-white font-bold text-emerald-950 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-600'
                            }`}>
                            <input
                              type="radio"
                              name={`base_${p.id}`}
                              value="balance_general"
                              checked={baseActual === 'balance_general'}
                              onChange={() => handleChangeLoanBase(p.id, 'balance_general')}
                              className="sr-only"
                            />
                            <span className="nc-renewal-balance-label block text-[10px] text-slate-400 font-normal">Base 3: Balance General</span>
                            <span className="font-mono">{formatMoneda(p.bases_saldo.balance_general)}</span>
                          </label>
                        </div>
                      ) : (
                        <div className="text-right text-xs">
                          <span className="text-slate-400 block text-[10px]">Capital Pendiente</span>
                          <span className="font-mono font-bold text-slate-700">{formatMoneda(p.bases_saldo.capital_pendiente)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Cancellation Summary Ribbon */}
          {listaSeleccionada.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-emerald-950 text-white rounded-xl text-xs gap-3">
              <div>
                <span className="text-emerald-100 block text-[10px] uppercase font-bold">Total Saldo a Cancelar de Préstamos Anteriores</span>
                <span className="font-mono font-extrabold text-base text-white">{formatMoneda(totalCancelacion)}</span>
              </div>
              {totalCondonacion > 0 && (
                <div>
                  <span className="text-emerald-200 block text-[10px] uppercase font-bold">Intereses Futuros Condonados / Descuento</span>
                  <span className="font-mono font-bold text-emerald-100">{formatMoneda(totalCondonacion)}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 3: New Loan Configuration */}
      {clienteSeleccionado && listaSeleccionada.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            Paso 3: Parámetros del Nuevo Préstamo
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monto Nuevo Préstamo (RD$) *</label>
              <ValidatedField rule="money"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min={totalCancelacion}
                step="500"
                required
                value={newLoanData.monto}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, monto: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-emerald-800 bg-white"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Mínimo: {formatMoneda(totalCancelacion)}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Plazo (Cuotas) *</label>
              <ValidatedField rule="integer" max={120}
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="1"
                required
                value={newLoanData.plazo}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, plazo: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tasa Interés (% Mensual) *</label>
              <ValidatedField rule="percent" max={100}
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                step="0.1"
                required
                value={newLoanData.tasa}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, tasa: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Préstamo *</label>
              <ValidatedField rule="select" as="select"
                value={newLoanData.tipo_prestamo_id}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, tipo_prestamo_id: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {catalogos.tiposPrestamo.map(tp => (
                  <option key={tp.id} value={tp.id}>{tp.nombre}</option>
                ))}
              </ValidatedField>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Plazo *</label>
              <ValidatedField rule="select" as="select"
                value={newLoanData.tipo_plazo_id}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, tipo_plazo_id: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                {catalogos.tiposPlazo.map(tpl => (
                  <option key={tpl.id} value={tpl.id}>{tpl.nombre} ({tpl.dias} días)</option>
                ))}
              </ValidatedField>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Amortización *</label>
              <ValidatedField rule="select" as="select"
                value={newLoanData.tipo_amortizacion_id}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, tipo_amortizacion_id: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                {catalogos.tiposAmortizacion.map(ta => (
                  <option key={ta.id} value={ta.id}>{ta.nombre}</option>
                ))}
              </ValidatedField>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gasto de Cierre Legal</label>
              <ValidatedField rule="money"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="0"
                value={newLoanData.gasto_cierre}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, gasto_cierre: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Seguro de Préstamo</label>
              <ValidatedField rule="money"
                type="number"
                onKeyDown={preventInvalidPositiveNumberKey}
                min="0"
                value={newLoanData.seguro_monto}
                onChange={(e) => {
                  setNewLoanData({ ...newLoanData, seguro_monto: Number(e.target.value) });
                  setProyeccion(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
              />
            </div>
          </div>

          {/* Net Disbursement Breakdown Alert */}
          {proyeccion && (
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Desembolso Bruto Nuevo Préstamo</span>
                  <span className="font-mono text-sm font-semibold">{formatMoneda(proyeccion.desembolso)}</span>
                </div>
                <div className="text-emerald-200 font-bold">
                  − Saldo Cancelado: {formatMoneda(totalCancelacion)}
                </div>
                <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-700 pt-2 sm:pt-0 sm:pl-4">
                  <span className="text-emerald-400 block text-[10px] uppercase font-bold">DESEMBOLSO FINAL NETO A ENTREGAR</span>
                  <span className="font-mono text-lg font-extrabold text-emerald-300">{formatMoneda(desembolsoFinalEstimado)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Client Consultation Modal */}
      <ModalDeConsulta
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        title="Seleccionar Cliente para Renovación"
        data={clientesLista}
        columns={clientModalColumns}
        onSelect={handleSelectClient}
        searchPlaceholder="Buscar por cédula o nombre del cliente..."
        isLoading={isClientLoading}
      />

      <ConfirmActionModal
        isOpen={isConfirmRenewalOpen}
        onClose={() => setIsConfirmRenewalOpen(false)}
        onConfirm={handleProcesarRenovacion}
        title="Confirmar renovación de préstamos"
        description="Los préstamos seleccionados se cancelarán y se creará el nuevo contrato en una sola transacción."
        details={[
          { label: 'Cliente', value: clienteSeleccionado ? `${clienteSeleccionado.nombres} ${clienteSeleccionado.apellidos}` : '—' },
          { label: 'Préstamos a renovar', value: listaSeleccionada.length },
          { label: 'Saldo a cancelar', value: formatMoneda(totalCancelacion) },
          { label: 'Nuevo préstamo', value: formatMoneda(newLoanData.monto) },
          { label: 'Desembolso final', value: formatMoneda(desembolsoFinalEstimado) }
        ]}
        confirmLabel="Procesar renovación"
        isProcessing={isProcessing}
      />
    </div>
  );
};
