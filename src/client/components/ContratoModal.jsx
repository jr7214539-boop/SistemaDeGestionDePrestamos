import React from 'react';
import { Modal } from './Modal';
import { Printer, FileText, CheckCircle2 } from 'lucide-react';

export const ContratoModal = ({ isOpen, onClose, prestamo }) => {
  if (!prestamo) return null;

  const handlePrint = () => {
    window.print();
  };

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Contrato de Préstamo y Pagaré Notarial" maxWidth="max-w-4xl">
      <div className="space-y-4">
        {/* Print Toolbar */}
        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 print:hidden">
          <div className="flex items-center space-x-2 text-xs text-slate-600">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>Documento legal vinculante listo para firmas físicas.</span>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-indigo-400" />
            <span>Imprimir Contrato</span>
          </button>
        </div>

        {/* Printable Contract Body */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-slate-800 text-xs leading-relaxed space-y-5 print:border-none print:p-0 print:text-black">
          {/* Header */}
          <div className="text-center border-b border-slate-300 pb-4">
            <h1 className="text-base font-black uppercase tracking-wider text-slate-900">
              ACTO DE PRÉSTAMO DE CONSUMO CON GARANTÍA PERSONAL Y PAGARÉ NOTARIAL
            </h1>
            <p className="text-[11px] text-slate-500 font-mono mt-1">
              Contrato No: <strong>{prestamo.numero}</strong> | Fecha: <strong>{prestamo.fecha_apertura}</strong>
            </p>
          </div>

          {/* Partes */}
          <div>
            <p className="text-justify">
              ENTRE: De una parte, la entidad de intermediación financiera y crédito personal, en lo sucesivo denominada <strong>"LA ACREEDORA"</strong>; y de la otra parte, el señor(a) <strong>{prestamo.cliente_nombre_completo || prestamo.cliente_nombres}</strong>, titular del documento de identidad No. <strong>{prestamo.cliente_documento || prestamo.numero_documento}</strong>, domiciliado(a) en {prestamo.cliente_direccion || 'la dirección registrada'}, en lo sucesivo denominado <strong>"EL DEUDOR"</strong>;
              {prestamo.garante_nombres ? (
                <> y conjuntamente el señor(a) <strong>{prestamo.garante_nombres} {prestamo.garante_apellidos}</strong>, titular del documento de identidad No. <strong>{prestamo.garante_documento}</strong>, en calidad de <strong>"GARANTE SOLIDARIO E INDIVISIBLE"</strong>.</>
              ) : '.'}
            </p>
          </div>

          {/* Cláusulas */}
          <div className="space-y-3">
            <h3 className="font-bold uppercase text-[11px] text-slate-900 border-b border-slate-200 pb-1">
              CLÁUSULAS PRINCIPALES:
            </h3>

            <p className="text-justify">
              <strong>PRIMERO (OBJETO Y MONTO):</strong> LA ACREEDORA concede en calidad de préstamo a EL DEUDOR, quien acepta, la suma de <strong>{formatMoneda(prestamo.monto)}</strong> pesos dominicanos, reconociendo haber recibido a entera satisfacción el desembolso neto acordado.
            </p>

            <p className="text-justify">
              <strong>SEGUNDO (CONDICIONES DE AMORTIZACIÓN):</strong> Las partes convienen que la amortización del crédito se regirá por la modalidad de <strong>{prestamo.tipo_amortizacion_nombre || 'Saldo Insoluto / Francés'}</strong>, comprometiéndose EL DEUDOR a pagar la cantidad de <strong>{prestamo.plazo} cuotas</strong> periódicas bajo el plazo <strong>{prestamo.tipo_plazo_nombre || 'Mensual'}</strong>, a una tasa mensual de interés de <strong>{prestamo.tasa}%</strong>.
            </p>

            <p className="text-justify">
              <strong>TERCERO (MORA Y PENALIDAD):</strong> En caso de que EL DEUDOR incurra en retraso o vencimiento en el pago de cualquiera de las cuotas, se generará una mora de <strong>{prestamo.tipo_mora === 'porcentaje' ? `${prestamo.valor_mora}% sobre el balance vencido` : `RD$ ${prestamo.valor_mora} fijos por cuota`}</strong>, aplicándose en cascada prioritaria antes de los abonos a capital.
            </p>

            <p className="text-justify">
              <strong>CUARTO (PAGARÉ NOTARIAL Y EJECUCIÓN):</strong> Por medio del presente documento, EL DEUDOR y EL GARANTE SOLIDARIO se obligan de manera solidaria a pagar incondicionalmente a la orden de LA ACREEDORA el valor total de las cuotas acordadas. El incumplimiento de una (1) sola cuota conferirá a LA ACREEDORA el derecho de declarar vencido y exigible el saldo total insoluto.
            </p>
          </div>

          {/* Tabla Resumen de Cuotas */}
          {prestamo.cuotas && prestamo.cuotas.length > 0 && (
            <div className="pt-2">
              <h4 className="font-bold text-[11px] text-slate-900 uppercase mb-1.5">Cronograma de Amortización Resumido:</h4>
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="w-full text-left text-[10px]">
                  <thead className="bg-slate-100 border-b border-slate-300 font-bold">
                    <tr>
                      <th className="py-1 px-2">No.</th>
                      <th className="py-1 px-2">Vencimiento</th>
                      <th className="py-1 px-2 text-right">Capital</th>
                      <th className="py-1 px-2 text-right">Interés</th>
                      <th className="py-1 px-2 text-right">Cuota Total</th>
                      <th className="py-1 px-2 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {prestamo.cuotas.slice(0, 12).map(c => (
                      <tr key={c.numero_cuota}>
                        <td className="py-1 px-2 font-mono">{c.numero_cuota}</td>
                        <td className="py-1 px-2">{c.fecha_pago}</td>
                        <td className="py-1 px-2 text-right font-mono">{formatMoneda(c.capital)}</td>
                        <td className="py-1 px-2 text-right font-mono">{formatMoneda(c.interes)}</td>
                        <td className="py-1 px-2 text-right font-mono font-bold">{formatMoneda(c.valor_cuota)}</td>
                        <td className="py-1 px-2 text-right font-mono">{formatMoneda(c.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {prestamo.cuotas.length > 12 && (
                <p className="text-[9px] text-slate-500 italic mt-1">
                  * Mostrando las primeras 12 cuotas del cronograma integral.
                </p>
              )}
            </div>
          )}

          {/* Firmas */}
          <div className="grid grid-cols-3 gap-6 pt-12 text-center text-[10px]">
            <div>
              <div className="border-t border-slate-400 w-36 mx-auto mb-1"></div>
              <p className="font-bold text-slate-900">EL DEUDOR</p>
              <p className="text-slate-600">{prestamo.cliente_nombre_completo || prestamo.cliente_nombres}</p>
              <p className="text-slate-500 font-mono text-[9px]">{prestamo.cliente_documento || prestamo.numero_documento}</p>
            </div>

            <div>
              <div className="border-t border-slate-400 w-36 mx-auto mb-1"></div>
              <p className="font-bold text-slate-900">GARANTE SOLIDARIO</p>
              <p className="text-slate-600">{prestamo.garante_nombres ? `${prestamo.garante_nombres} ${prestamo.garante_apellidos}` : 'N/A'}</p>
              <p className="text-slate-500 font-mono text-[9px]">{prestamo.garante_documento || ''}</p>
            </div>

            <div>
              <div className="border-t border-slate-400 w-36 mx-auto mb-1"></div>
              <p className="font-bold text-slate-900">POR LA ACREEDORA</p>
              <p className="text-slate-600">Oficial de Crédito Autorizado</p>
              <p className="text-slate-500 font-mono text-[9px]">Sello y Firma Social</p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
