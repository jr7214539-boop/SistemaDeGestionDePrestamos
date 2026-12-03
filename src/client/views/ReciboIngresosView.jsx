import RecordTable from '../components/RecordTable';
import { Modal } from '../components/Modal';
import ValidatedForm from '../components/ValidatedForm';
import ValidatedField from '../components/ValidatedField';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  DollarSign,
  Search,
  Receipt,
  CreditCard,
  AlertTriangle,
  History,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { ModalDeConsulta } from '../components/ModalDeConsulta';
import { ReciboModal } from '../components/ReciboModal';
import { displayDate } from '../../shared/displayDate.js';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import { preventInvalidPositiveNumberKey } from '../utils/inputValidation';
import { notifyQueryResult } from '../utils/feedback';

const paymentMethodTone = method => {
  const value = String(method || '').toLowerCase();
  if (value.includes('transfer')) return 'is-transfer';
  if (value.includes('cheque')) return 'is-check';
  if (value.includes('tarjeta') || value.includes('crédito') || value.includes('debito') || value.includes('débito')) return 'is-card';
  return 'is-cash';
};

export const ReciboIngresosView = ({ onNotify, initialLoanId }) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [receiptRows, setReceiptRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(true);
  const refreshRows = useCallback(async () => {
    setLoadingRows(true);
    try { const res = await api.getRecibos({ limit: 500 }); setReceiptRows(res.data || []); }
    catch (error) { onNotify?.(error.message, 'error'); }
    finally { setLoadingRows(false); }
  }, [onNotify]);
  useEffect(() => {
    const timer = setTimeout(() => refreshRows(), 0);
    return () => clearTimeout(timer);
  }, [refreshRows]);
  const showReceipt = async row => { try { const res = await api.getReciboById(row.id); setReciboGenerado(res.data); setIsReciboModalOpen(true); } catch (error) { onNotify?.(error.message, 'error'); } };
  const [prestamoSeleccionado, setPrestamoSeleccionado] = useState(null);
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [prestamosLista, setPrestamosLista] = useState([]);
  const [isConsultLoading, setIsConsultLoading] = useState(false);

  // Active Tab: cobro, cuotas, historial
  const [activeTab, setActiveTab] = useState('cobro');

  // Formulario de Cobro
  const [tipoPago, setTipoPago] = useState('normal'); // 'normal', 'abono_capital', 'solo_mora'
  const [montoRecibido, setMontoRecibido] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [detallesPago, setDetallesPago] = useState('');
  const [modalidadAbono, setModalidadAbono] = useState('reducir_cuota'); // 'reducir_cuota' o 'reducir_plazo'
  const [isApplyingPayment, setIsApplyingPayment] = useState(false);
  const paymentInFlight = useRef(false);
  const pendingPayment = useRef(null);
  const detailRequest = useRef(0);
  const [isConfirmPaymentOpen, setIsConfirmPaymentOpen] = useState(false);

  // Modal de Recibo generado
  const [reciboGenerado, setReciboGenerado] = useState(null);
  const [isReciboModalOpen, setIsReciboModalOpen] = useState(false);

  const loadPrestamoDetalle = useCallback(async (id) => {
    const request = ++detailRequest.current;
    try {
      const res = await api.getPrestamoById(id);
      if (request !== detailRequest.current) return;
      setPrestamoSeleccionado(res.data); setEditorOpen(true);
      // Auto sugerir monto según tipo
      if (tipoPago === 'normal') {
        const proxCuota = res.data.cuotas.find(c => c.estado !== 'Pagada');
        if (proxCuota) {
          const pendiente = Math.max(0, proxCuota.valor_cuota - (proxCuota.capital_pagado + proxCuota.interes_pagado + proxCuota.seguro_pagado + (proxCuota.gasto_cierre_pagado || 0))) + (proxCuota.mora_pendiente || 0);
          setMontoRecibido(pendiente.toFixed(2));
        }
      } else if (tipoPago === 'solo_mora') {
        setMontoRecibido((res.data.mora_pendiente || 0).toFixed(2));
      }
      return res.data;
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
      return null;
    }
  }, [onNotify, setEditorOpen, setMontoRecibido, setPrestamoSeleccionado, tipoPago]);

  useEffect(() => {
    if (!initialLoanId) return undefined;
    const timer = setTimeout(() => loadPrestamoDetalle(initialLoanId), 0);
    return () => clearTimeout(timer);
  }, [initialLoanId, loadPrestamoDetalle]);

  // Abrir Modal de Consulta de Préstamos
  const handleOpenConsultModal = async () => {
    setIsConsultLoading(true);
    setIsConsultModalOpen(true);
    try {
      const res = await api.getPrestamos({ estado: 'Activo' });
      const prestamos = res.data || [];
      setPrestamosLista(prestamos);
      notifyQueryResult(onNotify, 'préstamos registrados', prestamos.length);
    } catch {
      if (onNotify) onNotify('Error cargando lista de préstamos.', 'error');
    } finally {
      setIsConsultLoading(false);
    }
  };

  const handleSelectPrestamo = async (p) => {
    const detalle = await loadPrestamoDetalle(p.id);
    if (detalle && onNotify) onNotify(`Préstamo #${p.numero} consultado y cargado.`, 'query');
  };

  // Cambiar tipo de pago ajusta la sugerencia de monto
  const handleCambiarTipoPago = (tipo) => {
    setTipoPago(tipo);
    if (!prestamoSeleccionado) return;

    if (tipo === 'normal') {
      const proxCuota = prestamoSeleccionado.cuotas.find(c => c.estado !== 'Pagada');
      if (proxCuota) {
        const pendiente = Math.max(0, proxCuota.valor_cuota - (proxCuota.capital_pagado + proxCuota.interes_pagado + proxCuota.seguro_pagado + (proxCuota.gasto_cierre_pagado || 0))) + (proxCuota.mora_pendiente || 0);
        setMontoRecibido(pendiente.toFixed(2));
      }
    } else if (tipo === 'solo_mora') {
      setMontoRecibido((prestamoSeleccionado.mora_pendiente || 0).toFixed(2));
    } else if (tipo === 'abono_capital') {
      setMontoRecibido('');
    }
  };

  const handleSubmitPago = (e) => {
    e.preventDefault();
    if (paymentInFlight.current) return;
    if (!prestamoSeleccionado) {
      if (onNotify) onNotify('Seleccione un préstamo primero.', 'error');
      return;
    }
    const monto = Number(montoRecibido);
    if (!monto || monto <= 0) {
      if (onNotify) onNotify('Ingrese un monto válido mayor a 0.', 'error');
      return;
    }

    const fingerprint = JSON.stringify([prestamoSeleccionado.id, tipoPago, monto, metodoPago, detallesPago, modalidadAbono]);
    if (pendingPayment.current?.fingerprint !== fingerprint) pendingPayment.current = { fingerprint, key: crypto.randomUUID() };
    setIsConfirmPaymentOpen(true);
  };

  // Aplicar Pago
  const handleConfirmarPago = async () => {
    if (paymentInFlight.current) return;
    const monto = Number(montoRecibido);
    setIsConfirmPaymentOpen(false);
    paymentInFlight.current = true;
    setIsApplyingPayment(true);
    try {
      const res = await api.aplicarPago({
        idempotency_key: pendingPayment.current?.key,
        prestamo_id: prestamoSeleccionado.id,
        tipo_pago: tipoPago,
        monto_recibido: monto,
        metodo_pago: metodoPago,
        detalles_pago: detallesPago,
        modalidad_abono: modalidadAbono
      });

      pendingPayment.current = null;
      if (onNotify) onNotify(`¡Pago aplicado exitosamente! Recibo #${res.data.numero}`, 'success');
      setReciboGenerado(res.data); setEditorOpen(false); refreshRows();
      setIsReciboModalOpen(true);
      // Recargar detalle del préstamo actualizado
      loadPrestamoDetalle(prestamoSeleccionado.id);
      setMontoRecibido('');
      setDetallesPago('');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      paymentInFlight.current = false;
      setIsApplyingPayment(false);
    }
  };

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const consultColumns = [
    { header: 'No. Préstamo', accessor: 'numero', className: 'font-mono text-xs font-bold text-emerald-700 whitespace-nowrap' },
    {
      header: 'Cliente',
      render: (p) => (
        <div>
          <span className="nc-person-name">{p.cliente_nombre_completo}</span>
          <p className="text-[11px] text-slate-500 font-mono">{p.cliente_documento}</p>
        </div>
      )
    },
    {
      header: 'Monto Original',
      render: (p) => <span className="font-mono text-xs whitespace-nowrap">{formatMoneda(p.monto)}</span>
    },
    {
      header: 'Capital Pendiente',
      render: (p) => <span className="font-mono text-xs font-bold text-slate-900 whitespace-nowrap">{formatMoneda(p.capital_pendiente)}</span>
    },
    { header: 'Tipo', accessor: 'tipo_prestamo_nombre', className: 'text-xs text-slate-600' },
    {
      header: 'Estado',
      render: (p) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.estado === 'Activo' ? 'bg-emerald-50 text-emerald-700' :
            p.estado === 'Saldado' ? 'bg-emerald-50 text-emerald-700' : 'bg-emerald-50 text-emerald-700'
          }`}>
          {p.estado}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="nc-module-header bg-white p-5 rounded-2xl border border-slate-200 flex justify-between flex-wrap gap-3"><div><h2 className="text-xl font-bold">Cobranza</h2><p className="text-sm">Consulte los recibos o registre un nuevo cobro.</p></div><button className="nc-record-button" onClick={() => { setPrestamoSeleccionado(null); setMontoRecibido(''); setEditorOpen(true); }}>Nuevo cobro</button></div>
      <RecordTable rows={receiptRows} loading={loadingRows} onRefresh={refreshRows} onOpen={showReceipt} placeholder="Buscar recibo, cliente o préstamo" columns={[
        { header: 'Recibo', accessor: 'numero', className: 'font-mono' }, { header: 'Fecha', render: r => displayDate(r.fecha) }, { header: 'Cliente', render: r => <strong className="nc-person-name">{r.cliente_nombre_completo}</strong> }, { header: 'Préstamo', accessor: 'prestamo_numero', className: 'font-mono' }, { header: 'Monto', render: r => <strong className="font-mono">{formatMoneda(r.monto_recibido)}</strong> }, { header: 'Método', render: r => <span className={`nc-payment-method ${paymentMethodTone(r.metodo_pago)}`}>{r.metodo_pago}</span> }, { header: 'Acciones', render: r => <div className="nc-record-row-actions"><button type="button" className="nc-record-icon-button" onClick={() => showReceipt(r)} title="Ver recibo" aria-label={`Ver recibo ${r.numero}`}><Receipt size={16} aria-hidden="true" /></button><button type="button" className="nc-record-icon-button" onClick={() => loadPrestamoDetalle(r.prestamo_id)} title="Ver préstamo y cobrar" aria-label={`Ver préstamo ${r.prestamo_numero} y cobrar`}><CreditCard size={16} aria-hidden="true" /></button></div> }
      ]} />
      <Modal isOpen={editorOpen} onClose={() => { if (!isApplyingPayment) setEditorOpen(false); }} title="Registrar cobro" maxWidth="max-w-6xl">
        <div className="nc-payment-editor-layout">
        {/* Header Bar */}
        <div className="nc-payment-editor-header nc-module-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <DollarSign className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Recibo de Ingresos (Cobros)</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Recepción de pagos normales, abono extraordinario a capital y cobro exclusivo de mora.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenConsultModal}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md shadow-emerald-600/20"
          >
            <Search className="w-4 h-4" />
            <span>{prestamoSeleccionado ? 'Cambiar Préstamo' : 'Seleccionar Préstamo (Modal)'}</span>
          </button>
        </div>

        {/* Selected Loan Overview Card */}
        {prestamoSeleccionado ? (
          <div className="nc-payment-loan-panel bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-extrabold text-lg text-emerald-700 font-mono">
                    #{prestamoSeleccionado.numero}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${prestamoSeleccionado.estado === 'Activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                    {prestamoSeleccionado.estado}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {prestamoSeleccionado.tipo_prestamo_nombre} • {prestamoSeleccionado.tipo_amortizacion_nombre}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  {prestamoSeleccionado.cliente_nombres} {prestamoSeleccionado.cliente_apellidos}
                  <span className="text-xs font-normal text-slate-500 ml-2 font-mono">
                    (Doc: {prestamoSeleccionado.cliente_documento})
                  </span>
                </p>
              </div>

              {/* Balances Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Capital Pendiente</span>
                  <span className="font-mono font-extrabold text-sm text-slate-900">
                    {formatMoneda(prestamoSeleccionado.capital_pendiente)}
                  </span>
                </div>

                <div className="nc-loan-mora-summary p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-amber-800 block text-[10px] uppercase font-bold">Mora Acumulada</span>
                  <span className={`font-mono font-extrabold text-sm ${prestamoSeleccionado.mora_pendiente > 0 ? 'text-amber-700' : 'text-slate-600'
                    }`}>
                    {formatMoneda(prestamoSeleccionado.mora_pendiente)}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Progreso de Cuotas</span>
                  <span className="font-sans font-bold text-slate-800">
                    {prestamoSeleccionado.cuotas.filter(c => c.estado === 'Pagada').length} de {prestamoSeleccionado.plazo} pagadas
                  </span>
                </div>
              </div>
            </div>

            {/* Sub Navigation Tabs */}
            <div className="flex space-x-2 border-b border-slate-100 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('cobro')}
                className={`px-4 py-2 border-b-2 transition-all flex items-center space-x-1.5 ${activeTab === 'cobro'
                    ? 'border-emerald-700 text-emerald-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Aplicar Pago</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cuotas')}
                className={`px-4 py-2 border-b-2 transition-all flex items-center space-x-1.5 ${activeTab === 'cuotas'
                    ? 'border-emerald-700 text-emerald-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Detalle de Cuotas</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('historial')}
                className={`px-4 py-2 border-b-2 transition-all flex items-center space-x-1.5 ${activeTab === 'historial'
                    ? 'border-emerald-700 text-emerald-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Historial de Recibos ({prestamoSeleccionado.recibos ? prestamoSeleccionado.recibos.length : 0})</span>
              </button>
            </div>

            {/* TAB 1: COBRO */}
            {activeTab === 'cobro' && (
              <ValidatedForm onSubmit={handleSubmitPago} className="space-y-6 pt-2">
                {/* Selector de los 3 tipos de pago */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Seleccione el Tipo de Pago *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Normal */}
                    <div
                      onClick={() => handleCambiarTipoPago('normal')}
                      className={`nc-payment-option cursor-pointer p-4 rounded-xl border transition-all ${tipoPago === 'normal'
                          ? 'is-selected border-emerald-700 bg-emerald-50/60 ring-2 ring-emerald-600/15 shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">Pago Normal</span>
                        {tipoPago === 'normal' && <Check className="w-4 h-4 text-emerald-700" />}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Abona a cuotas más antiguas. Cascada: Seguro → Mora → Interés → Capital.
                      </p>
                    </div>

                    {/* Abono a Capital */}
                    <div
                      onClick={() => handleCambiarTipoPago('abono_capital')}
                      className={`nc-payment-option cursor-pointer p-4 rounded-xl border transition-all ${tipoPago === 'abono_capital'
                          ? 'is-selected border-emerald-700 bg-emerald-50/60 ring-2 ring-emerald-600/15 shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">Abono a Capital</span>
                        {tipoPago === 'abono_capital' && <Check className="w-4 h-4 text-emerald-700" />}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Reduce el capital pendiente y recalcula los intereses de cuotas futuras no vencidas.
                      </p>
                    </div>

                    {/* Solo Mora */}
                    <div
                      onClick={() => handleCambiarTipoPago('solo_mora')}
                      className={`nc-payment-option cursor-pointer p-4 rounded-xl border transition-all ${tipoPago === 'solo_mora'
                          ? 'is-selected border-emerald-700 bg-emerald-50/60 ring-2 ring-emerald-600/15 shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">Gestión de Mora</span>
                        {tipoPago === 'solo_mora' && <Check className="w-4 h-4 text-emerald-700" />}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Afecta exclusivamente la mora acumulada por atraso sin tocar cuota corriente.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sub-opciones de Abono a Capital */}
                {tipoPago === 'abono_capital' && (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <span className="text-xs font-bold text-slate-700 block">Modalidad de Recálculo del Abono</span>
                    <div className="flex flex-col sm:flex-row gap-4 text-xs">
                      <label className="flex items-center space-x-2 cursor-pointer font-medium">
                        <input
                          type="radio"
                          name="modalidadAbono"
                          value="reducir_cuota"
                          checked={modalidadAbono === 'reducir_cuota'}
                          onChange={(e) => setModalidadAbono(e.target.value)}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>(Recomendado) Reducir valor de la cuota (mantiene cantidad de cuotas restantes)</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer font-medium">
                        <input
                          type="radio"
                          name="modalidadAbono"
                          value="reducir_plazo"
                          checked={modalidadAbono === 'reducir_plazo'}
                          onChange={(e) => setModalidadAbono(e.target.value)}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>Reducir plazo (mantiene el valor de la cuota y reduce cantidad de pagos)</span>
                      </label>
                    </div>

                    {prestamoSeleccionado.mora_pendiente > 0 && (
                      <div className="flex items-center space-x-2 text-rose-700 text-xs font-bold pt-1">
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                        <span>Atención: El abono a capital no puede aplicarse si existe mora pendiente sin saldar.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Importes y Datos del Pago */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Monto a Cobrar (RD$) *</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">$</span>
                      <ValidatedField rule="money"
                        type="number"
                        onKeyDown={preventInvalidPositiveNumberKey}
                        step="0.01"
                        min="1"
                        required
                        value={montoRecibido}
                        onChange={(e) => setMontoRecibido(e.target.value)}
                        placeholder="0.00"
                        className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-emerald-700 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Método de Pago *</label>
                    <ValidatedField rule="select" as="select"
                      value={metodoPago}
                      onChange={(e) => setMetodoPago(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    >
                      <option value="Efectivo">Efectivo</option>
                      <option value="Transferencia">Transferencia Bancaria</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Tarjeta">Tarjeta de Débito / Crédito</option>
                    </ValidatedField>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Detalles / Referencia</label>
                    <ValidatedField rule="text"
                      type="text"
                      value={detallesPago}
                      onChange={(e) => setDetallesPago(e.target.value)}
                      placeholder="Ej. Depósito Banco BHD #12345"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    />
                  </div>
                </div>

                {/* Botón de Confirmación */}
                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isApplyingPayment || (tipoPago === 'abono_capital' && prestamoSeleccionado.mora_pendiente > 0)}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-2 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>{isApplyingPayment ? 'Procesando Cobro...' : 'Generar Recibo de Ingreso'}</span>
                  </button>
                </div>
              </ValidatedForm>
            )}

            {/* TAB 2: DETALLE DE CUOTAS */}
            {activeTab === 'cuotas' && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[400px] overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 font-semibold text-slate-600 z-10">
                    <tr>
                      <th className="py-2.5 px-3 text-center">#</th>
                      <th className="py-2.5 px-3">Fecha Venc.</th>
                      <th className="py-2.5 px-3 text-right">Capital</th>
                      <th className="py-2.5 px-3 text-right">Interés</th>
                      <th className="py-2.5 px-3 text-right">Seguro</th>
                      <th className="py-2.5 px-3 text-right">Mora</th>
                      <th className="py-2.5 px-3 text-right font-bold text-slate-900">Total Cuota</th>
                      <th className="py-2.5 px-3 text-right font-bold text-emerald-700">Pagado</th>
                      <th className="py-2.5 px-3 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white font-mono">
                    {prestamoSeleccionado.cuotas.map((c) => {
                      const pagado = (c.capital_pagado || 0) + (c.interes_pagado || 0) + (c.seguro_pagado || 0) + (c.mora_pagada || 0);
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-3 text-center text-slate-400 font-sans">{c.numero_cuota}</td>
                          <td className="py-2 px-3 font-sans font-medium text-slate-700">{c.fecha_pago}</td>
                          <td className="py-2 px-3 text-right text-slate-700">{formatMoneda(c.capital)}</td>
                          <td className="py-2 px-3 text-right text-slate-700">{formatMoneda(c.interes)}</td>
                          <td className="py-2 px-3 text-right text-slate-500">{formatMoneda(c.seguro)}</td>
                          <td className="py-2 px-3 text-right text-amber-700">{formatMoneda(c.mora_acumulada)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">{formatMoneda(c.valor_cuota)}</td>
                          <td className="py-2 px-3 text-right font-bold text-emerald-600">{formatMoneda(pagado)}</td>
                          <td className="py-2 px-3 text-center font-sans">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.estado === 'Pagada' ? 'bg-emerald-50 text-emerald-700' :
                                c.estado === 'Vencida' ? 'bg-rose-50 text-rose-700' :
                                  c.estado === 'Parcial' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
                              }`}>
                              {c.estado}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 3: HISTORIAL DE RECIBOS */}
            {activeTab === 'historial' && (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Recibo No.</th>
                      <th className="py-2.5 px-3">Fecha</th>
                      <th className="py-2.5 px-3">Tipo</th>
                      <th className="py-2.5 px-3 text-right">Monto Recibido</th>
                      <th className="py-2.5 px-3 text-right">Balance Post.</th>
                      <th className="py-2.5 px-3 text-center">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {prestamoSeleccionado.recibos && prestamoSeleccionado.recibos.length > 0 ? (
                      prestamoSeleccionado.recibos.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">#{r.numero}</td>
                          <td className="py-2.5 px-3 text-slate-600">{displayDate(r.fecha)}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                              {r.tipo_pago}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600">{formatMoneda(r.monto_recibido)}</td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-600">{formatMoneda(r.balance_posterior)}</td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                api.getReciboById(r.id).then(res => {
                                  setReciboGenerado(res.data);
                                  setIsReciboModalOpen(true);
                                });
                              }}
                              className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-semibold"
                            >
                              Ver Recibo
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-6 text-center text-slate-400">
                          No hay recibos cobrados para este préstamo aún.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="nc-empty-selection bg-white p-12 rounded-2xl text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Seleccione un préstamo para cobrar</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Utilice el modal de consulta para buscar préstamos activos por número de contrato, nombre del cliente o documento de identidad.
            </p>
            <button
              type="button"
              onClick={handleOpenConsultModal}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl inline-flex items-center space-x-1.5 shadow-sm"
            >
              <Search className="w-4 h-4" />
              <span>Abrir Modal de Consulta</span>
            </button>
          </div>
        )}
        </div>
      </Modal>
      {/* Modal de Consulta de Préstamos */}
      <ModalDeConsulta
        isOpen={isConsultModalOpen}
        onClose={() => setIsConsultModalOpen(false)}
        title="Consultar Préstamos Activos para Cobranza"
        data={prestamosLista}
        columns={consultColumns}
        onSelect={handleSelectPrestamo}
        searchPlaceholder="Buscar por número de préstamo, nombre o cédula..."
        isLoading={isConsultLoading}
      />

      {/* Modal de Recibo (POS 80mm & A4) */}
      <ReciboModal
        isOpen={isReciboModalOpen}
        onClose={() => setIsReciboModalOpen(false)}
        recibo={reciboGenerado}
        onNotify={onNotify}
      />

      <ConfirmActionModal
        isOpen={isConfirmPaymentOpen}
        onClose={() => setIsConfirmPaymentOpen(false)}
        onConfirm={handleConfirmarPago}
        title="Confirmar aplicación del pago"
        description="El pago se distribuirá según la modalidad seleccionada y generará un recibo oficial."
        details={[
          { label: 'Préstamo', value: prestamoSeleccionado ? `#${prestamoSeleccionado.numero}` : '—' },
          { label: 'Tipo de pago', value: tipoPago === 'normal' ? 'Pago normal' : tipoPago === 'abono_capital' ? 'Abono a capital' : 'Gestión de mora' },
          { label: 'Monto recibido', value: formatMoneda(montoRecibido) },
          { label: 'Método', value: metodoPago }
        ]}
        confirmLabel="Aplicar pago"
        isProcessing={isApplyingPayment}
      />
    </div>
  );
};
