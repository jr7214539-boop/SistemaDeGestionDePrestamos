import ValidatedField from '../components/ValidatedField';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  BadgeDollarSign,
  Calendar,
  User,
  Printer,
  RefreshCw,
  DollarSign,
  Building,
  ArrowDownRight
} from 'lucide-react';
import { api } from '../services/api';
import NexoLogo from '../components/NexoLogo';
import { ConfirmActionModal } from '../components/ConfirmActionModal';
import { obtenerFechaSantoDomingo } from '../../shared/fechas.js';

const INSTITUCION = import.meta.env.VITE_CREDITOR_NOMBRE?.trim() || 'Nexo Crédito';

const DENOMINACIONES = [2000, 1000, 500, 200, 100, 50, 25, 10, 5, 1];

export const CajaView = ({ onNotify, currentUser }) => {
  const [fecha, setFecha] = useState(obtenerFechaSantoDomingo());
  const requestSequence = useRef(0);
  const [usuarioFiltro, setUsuarioFiltro] = useState(currentUser?.usuario || '');
  const [usuariosLista, setUsuariosLista] = useState([]);
  const [arqueoData, setArqueoData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [conteoDenominaciones, setConteoDenominaciones] = useState({});
  const [observacionesCierre, setObservacionesCierre] = useState('');
  const [isConfirmandoCierre, setIsConfirmandoCierre] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const efectivoContado = DENOMINACIONES.reduce((total, denominacion) => (
    total + denominacion * Number(conteoDenominaciones[denominacion] || 0)
  ), 0);
  const diferenciaEfectivo = Number((efectivoContado - Number(arqueoData?.porMetodoPago?.Efectivo || 0)).toFixed(2));
  const puedeCerrarCajaActual = Boolean(currentUser?.usuario && usuarioFiltro === currentUser.usuario);
  const esFechaActual = fecha === obtenerFechaSantoDomingo();

  // Cargar usuarios para el filtro
  useEffect(() => {
    if (currentUser?.rol !== 'Administrador') return;
    api.getUsuarios().then(res => {
      setUsuariosLista(res.data || []);
    }).catch((err) => {
      if (onNotify) onNotify(err.message || 'No fue posible cargar los usuarios de caja.', 'error');
    });
  }, [currentUser?.rol, onNotify]);

  const loadArqueo = useCallback(async (notifyResult = false) => {
    const sequence = ++requestSequence.current;
    setIsLoading(true);
    try {
      const res = await api.getArqueoCaja({ fecha, usuario: usuarioFiltro });
      if (sequence === requestSequence.current) {
        setArqueoData(res.data);
        if (notifyResult && onNotify) {
          onNotify(`Arqueo consultado: ${res.data?.cantidadRecibos || 0} transacciones encontradas.`, 'query');
        }
      }
    } catch (err) {
      if (sequence === requestSequence.current && onNotify) onNotify(err.message, 'error');
    } finally {
      if (sequence === requestSequence.current) setIsLoading(false);
    }
  }, [fecha, onNotify, usuarioFiltro]);

  useEffect(() => {
    // Actualiza el arqueo cuando cambian fecha o usuario seleccionados.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadArqueo();
  }, [loadArqueo]);

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handlePrint = () => {
    const limpiar = () => document.body.classList.remove('printing-cash-closing');
    document.body.classList.add('printing-cash-closing');
    window.addEventListener('afterprint', limpiar, { once: true });
    try { window.print(); } catch (error) { limpiar(); throw error; }
  };

  const handleCerrarCaja = async () => {
    setIsClosing(true);
    try {
      const res = await api.cerrarCaja({ fecha, denominaciones: conteoDenominaciones, observaciones: observacionesCierre });
      setArqueoData((actual) => actual ? { ...actual, cierreUsuario: res.data } : actual);
      setIsConfirmandoCierre(false);
      onNotify?.('Cierre de caja guardado y auditado.', 'success');
    } catch (error) {
      onNotify?.(error.message || 'No se pudo guardar el cierre de caja.', 'error');
    } finally {
      setIsClosing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="nc-module-header nc-caja-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs print:hidden">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <BadgeDollarSign className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Arqueo y Cierre de Caja</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Control de recaudaciones diarias, arqueo por método de pago y cuadre contable.
          </p>
        </div>

        <div className="nc-caja-filters flex items-center space-x-3">
          {/* Fecha Picker */}
          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <ValidatedField rule="date"
              type="date"
              value={fecha}
              max={obtenerFechaSantoDomingo()}
              onChange={(e) => setFecha(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
            />
          </div>

          {/* Usuario Filter */}
          {currentUser?.rol === 'Administrador' ? (
            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <User className="w-4 h-4 text-slate-400" />
              <ValidatedField rule="select" as="select"
                value={usuarioFiltro}
                onChange={(e) => setUsuarioFiltro(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="">Todos los Cajeros</option>
                {usuariosLista.map(u => (
                  <option key={u.id} value={u.usuario}>{u.nombre} ({u.usuario})</option>
                ))}
              </ValidatedField>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              <User className="h-4 w-4 text-slate-400" /> {currentUser?.usuario || 'Mi caja'}
            </div>
          )}

          <button
            type="button"
            onClick={() => loadArqueo(true)}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-all cursor-pointer"
            title="Refrescar"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-emerald-400" />
            <span>Imprimir Cuadre</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {arqueoData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print:hidden">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Recaudado</span>
              <DollarSign className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-slate-900 font-mono whitespace-nowrap">
              {formatMoneda(arqueoData.totalRecaudado)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {arqueoData.cantidadRecibos} transacciones cobradas
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Efectivo en Caja</span>
              <BadgeDollarSign className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-emerald-600 font-mono whitespace-nowrap">
              {formatMoneda(arqueoData.porMetodoPago.Efectivo)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Físico disponible para depósito
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Transferencias</span>
              <Building className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-emerald-600 font-mono whitespace-nowrap">
              {formatMoneda(arqueoData.porMetodoPago.Transferencia)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Depósitos bancarios validados
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Mora Cobrada</span>
              <ArrowDownRight className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-2xl font-black text-amber-600 font-mono whitespace-nowrap">
              {formatMoneda(arqueoData.desgloseContable.totalMora)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Recargos e indemnizaciones
            </p>
          </div>
        </div>
      )}

      {arqueoData && puedeCerrarCajaActual && esFechaActual && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
          {arqueoData.cierreUsuario ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-emerald-800">Caja cerrada</p>
                <p className="mt-1 text-xs text-slate-500">
                  {arqueoData.cierreUsuario.cantidad_recibos} recibos · cerrada por {arqueoData.cierreUsuario.cerrado_por} · {new Date(arqueoData.cierreUsuario.cerrado_en).toLocaleString('es-DO')}
                </p>
              </div>
              <div className="text-right text-sm">
                <p>Esperado: <strong>{formatMoneda(arqueoData.cierreUsuario.efectivo_esperado)}</strong></p>
                <p>Contado: <strong>{formatMoneda(arqueoData.cierreUsuario.efectivo_contado)}</strong></p>
                <p className={Number(arqueoData.cierreUsuario.diferencia_efectivo) === 0 ? 'text-emerald-700' : 'text-rose-700'}>
                  Diferencia: <strong>{formatMoneda(arqueoData.cierreUsuario.diferencia_efectivo)}</strong>
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Conteo de efectivo para cierre</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Efectivo esperado: {formatMoneda(arqueoData.porMetodoPago.Efectivo)} · El cierre impedirá registrar más recibos hoy para este usuario.
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Pendiente de cierre</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {DENOMINACIONES.map((denominacion) => (
                  <label key={denominacion} className="text-xs font-semibold text-slate-600">
                    RD${denominacion}
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={conteoDenominaciones[denominacion] ?? ''}
                      onChange={(event) => setConteoDenominaciones((actual) => ({
                        ...actual,
                        [denominacion]: event.target.value === '' ? '' : Math.max(0, Math.floor(Number(event.target.value)))
                      }))}
                      className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                <label className="text-xs font-semibold text-slate-600">
                  Observaciones {Math.abs(diferenciaEfectivo) >= 0.01 ? '(requeridas si hay diferencia)' : '(opcional)'}
                  <input
                    type="text"
                    maxLength="500"
                    value={observacionesCierre}
                    onChange={(event) => setObservacionesCierre(event.target.value)}
                    placeholder="Explique faltantes, sobrantes o incidencias"
                    className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <p className="text-sm text-slate-700">Contado: <strong>{formatMoneda(efectivoContado)}</strong></p>
                <button
                  type="button"
                  disabled={isClosing || isLoading || (Math.abs(diferenciaEfectivo) >= 0.01 && !observacionesCierre.trim())}
                  onClick={() => setIsConfirmandoCierre(true)}
                  className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cerrar caja del día
                </button>
              </div>
              <p className={`mt-3 text-xs font-semibold ${Math.abs(diferenciaEfectivo) < 0.01 ? 'text-emerald-700' : 'text-rose-700'}`}>
                Diferencia contra efectivo esperado: {formatMoneda(diferenciaEfectivo)}
              </p>
            </>
          )}
        </section>
      )}

      {/* Printable Sheet View */}
      {arqueoData && (
        <div className="nc-cash-closing-document bg-white rounded-2xl border border-slate-200 shadow-xs p-6 print:border-none print:shadow-none print:p-0">
          {/* Header en Impresión */}
          <div className="nc-cash-document-header border-b border-slate-200 pb-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="nc-cash-document-brand flex items-center gap-3">
                <NexoLogo size={42} />
                <div>
                  <strong>{INSTITUCION}</strong>
                  <span>Gestión financiera y de cartera</span>
                </div>
              </div>
              <div className="nc-cash-document-title">
                <h3 className="text-lg font-black text-slate-900">
                  {arqueoData.cierreUsuario ? 'HOJA DE CIERRE Y ARQUEO DE CAJA' : 'ARQUEO DE CAJA'}
                </h3>
                <p className="text-xs text-slate-500">
                  {arqueoData.cierreUsuario ? 'Cierre diario registrado' : 'Consulta provisional · cierre pendiente'}
                </p>
              </div>
              <div className="nc-cash-document-reference text-right text-xs text-slate-600">
                <p><span className="font-semibold">Fecha de Cuadre:</span> {arqueoData.fecha}</p>
                <p><span className="font-semibold">Cajero / Filtro:</span> {arqueoData.usuarioFiltro}</p>
              </div>
            </div>
          </div>

          {arqueoData.cierreUsuario && (
            <section className="nc-cash-finalized-summary mb-6 rounded-xl border border-slate-200 p-4">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider">Constancia de cierre</h4>
              <p>Estado: {arqueoData.cierreUsuario.estado} · Cajero: {arqueoData.cierreUsuario.usuario_cajero} · Autorizó: {arqueoData.cierreUsuario.cerrado_por}</p>
              <p>Efectivo esperado: {formatMoneda(arqueoData.cierreUsuario.efectivo_esperado)} · Efectivo contado: {formatMoneda(arqueoData.cierreUsuario.efectivo_contado)} · Diferencia: {formatMoneda(arqueoData.cierreUsuario.diferencia_efectivo)}</p>
              <p>Fecha y hora del cierre: {new Date(arqueoData.cierreUsuario.cerrado_en).toLocaleString('es-DO')}</p>
              {arqueoData.cierreUsuario.observaciones && <p>Observaciones: {arqueoData.cierreUsuario.observaciones}</p>}
              <p>Conteo: {arqueoData.cierreUsuario.denominaciones.map((item) => `${item.cantidad} × RD$${item.denominacion}`).join(' · ') || 'Sin efectivo contado'}</p>
            </section>
          )}

          {/* Desglose Contable */}
          <div className="nc-cash-summary-grid grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="nc-cash-summary-card p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Desglose por Concepto Contable
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Recuperación de Capital:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalCapital)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Intereses Cobrados:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalInteres)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Seguros Cobrados:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalSeguro)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Mora y Recargos:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.desgloseContable.totalMora)}</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-sm bg-slate-100 px-2 rounded-lg">
                  <span className="text-slate-900">Total Recaudado:</span>
                  <span className="font-mono text-emerald-700">{formatMoneda(arqueoData.totalRecaudado)}</span>
                </div>
              </div>
            </div>

            <div className="nc-cash-summary-card p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Arqueo por Canal / Método de Pago
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Efectivo (Billetes y Monedas):</span>
                  <span className="font-mono font-bold text-emerald-600">{formatMoneda(arqueoData.porMetodoPago.Efectivo)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Transferencias Bancarias:</span>
                  <span className="font-mono font-bold text-emerald-600">{formatMoneda(arqueoData.porMetodoPago.Transferencia)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Cheques:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.porMetodoPago.Cheque)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-600">Tarjetas de Débito/Crédito:</span>
                  <span className="font-mono font-bold text-slate-900">{formatMoneda(arqueoData.porMetodoPago.Tarjeta)}</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-sm bg-slate-100 px-2 rounded-lg">
                  <span className="text-slate-900">Total Arqueado:</span>
                  <span className="font-mono text-emerald-700">{formatMoneda(arqueoData.totalRecaudado)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabla de Recibos Emitidos */}
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            Detalle de Recibos del Período ({arqueoData.recibos.length})
          </h4>
          <div className="nc-cash-table-wrap overflow-x-auto rounded-xl border border-slate-200 mb-6">
            <table className="nc-cash-receipts-table w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Recibo</th>
                  <th className="py-2.5 px-3">Cliente</th>
                  <th className="py-2.5 px-3">Préstamo</th>
                  <th className="py-2.5 px-3">Tipo Pago</th>
                  <th className="py-2.5 px-3">Método</th>
                  <th className="py-2.5 px-3 text-right">Monto</th>
                  <th className="py-2.5 px-3 text-center">Cobrador</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {arqueoData.recibos.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900">{r.numero}</td>
                    <td className="py-2 px-3">
                      <span className="font-semibold text-slate-800">{r.cliente_nombre_completo}</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{r.prestamo_numero}</td>
                    <td className="py-2 px-3">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {r.tipo_pago.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-700">{r.metodo_pago}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                      {formatMoneda(r.monto_recibido)}
                    </td>
                    <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-500">
                      {r.usuario_creacion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Firmas de Arqueo */}
          {arqueoData.cierreUsuario && (
            <div className="nc-cash-signatures grid grid-cols-2 gap-12 mt-12 pt-6 border-t border-slate-200 text-center text-xs">
              <div>
                <div className="border-t border-slate-400 w-48 mx-auto mb-1.5"></div>
                <p className="font-bold text-slate-900">Firma del Cajero(a)</p>
                <p className="text-[11px] text-slate-500">{arqueoData.usuarioFiltro}</p>
              </div>
              <div>
                <div className="border-t border-slate-400 w-48 mx-auto mb-1.5"></div>
                <p className="font-bold text-slate-900">Firma del Supervisor / Auditor</p>
                <p className="text-[11px] text-slate-500">Administración General</p>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmActionModal
        isOpen={isConfirmandoCierre}
        onClose={() => setIsConfirmandoCierre(false)}
        onConfirm={handleCerrarCaja}
        title="Confirmar cierre de caja"
        description="Se guardará el arqueo de hoy con el conteo físico y no podrás registrar más recibos en esta caja para la fecha seleccionada."
        details={[
          { label: 'Fecha', value: fecha },
          { label: 'Cajero', value: currentUser?.usuario || '' },
          { label: 'Efectivo esperado', value: formatMoneda(arqueoData?.porMetodoPago?.Efectivo) },
          { label: 'Efectivo contado', value: formatMoneda(efectivoContado) },
          { label: 'Diferencia', value: formatMoneda(diferenciaEfectivo) }
        ]}
        confirmLabel="Cerrar caja"
        isProcessing={isClosing}
      />
    </div>
  );
};
