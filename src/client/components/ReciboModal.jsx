import React, { useState } from 'react';
import { Modal } from './Modal';
import { Printer, Share2, Mail, MessageSquare, Check, Copy } from 'lucide-react';
import { api } from '../services/api';

export function ReciboModal({ isOpen, onClose, recibo, onNotify }) {
  const [formato, setFormato] = useState('POS80'); // 'POS80' o 'A4'
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailDestino, setEmailDestino] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  if (!recibo) return null;

  const fechaFormateada = new Date(recibo.fecha || Date.now()).toLocaleString('es-DO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handlePrint = () => {
    window.print();
  };

  const generarTextoRecibo = () => {
    return `*RECIBO DE INGRESO - SISTEMA DE GESTIÓN DE PRÉSTAMOS*
📄 Recibo No: #${recibo.numero}
📅 Fecha: ${fechaFormateada}
👤 Cliente: ${recibo.cliente_nombre_completo} (Doc: ${recibo.cliente_documento})
💳 Préstamo: #${recibo.prestamo_numero}
------------------------------------------
💵 Monto Recibido: ${formatMoneda(recibo.monto_recibido)}
🔹 Tipo de Pago: ${recibo.tipo_pago.toUpperCase()}
🔹 Método: ${recibo.metodo_pago || 'Efectivo'}

*DESGLOSE APLICADO:*
• Seguro: ${formatMoneda(recibo.total_seguro)}
• Mora: ${formatMoneda(recibo.total_mora)}
• Interés: ${formatMoneda(recibo.total_interes)}
• Gasto Cierre: ${formatMoneda(recibo.total_gasto_cierre)}
• Capital: ${formatMoneda(recibo.total_capital)}

*BALANCE RESTANTE:* ${formatMoneda(recibo.balance_posterior)}
------------------------------------------
Cajero: ${recibo.usuario_creacion || 'admin'}
¡Gracias por su pago puntal!`;
  };

  const handleWhatsApp = () => {
    const texto = encodeURIComponent(generarTextoRecibo());
    const tel = (recibo.cliente_telefono || '').replace(/\D/g, '');
    let url = `https://wa.me/?text=${texto}`;
    if (tel.length >= 10) {
      // Si tiene código de país o dominicano (1)
      const phoneNum = tel.startsWith('1') ? tel : `1${tel}`;
      url = `https://wa.me/${phoneNum}?text=${texto}`;
    }
    window.open(url, '_blank');
  };

  const handleShare = async () => {
    const texto = generarTextoRecibo();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Recibo #${recibo.numero} - ${recibo.cliente_nombre_completo}`,
          text: texto
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          copyToClipboard(texto);
        }
      }
    } else {
      copyToClipboard(texto);
    }
  };

  const copyToClipboard = (texto) => {
    navigator.clipboard.writeText(texto);
    setCopiedText(true);
    if (onNotify) onNotify('Recibo copiado al portapapeles.', 'success');
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleOpenEmail = () => {
    setEmailDestino(recibo.cliente_correo || '');
    setShowEmailModal(true);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!emailDestino.trim()) return;
    setIsSendingEmail(true);
    try {
      const res = await api.enviarReciboEmail(recibo.id, { correo_destino: emailDestino.trim() });
      if (onNotify) onNotify(res.message, 'success');
      setShowEmailModal(false);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title={`Comprobante de Ingreso #${recibo.numero}`} maxWidth={formato === 'A4' ? 'max-w-4xl' : 'max-w-xl'}>
        <div className="flex flex-col">
          {/* Action Toolbar (Fijo en el tope del modal para fácil acceso) */}
          <div className="sticky -top-4 -mt-2 pt-2 bg-white/95 backdrop-blur-md z-10 flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100 no-print">
            {/* Format Switcher */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFormato('POS80')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  formato === 'POS80'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ticket POS (80mm)
              </button>
              <button
                type="button"
                onClick={() => setFormato('A4')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  formato === 'A4'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Documento Formal (A4)
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
                title="Imprimir Recibo"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <button
                type="button"
                onClick={handleWhatsApp}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer"
                title="Compartir por WhatsApp"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
                title="Compartir / Copiar"
              >
                {copiedText ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedText ? 'Copiado' : 'Compartir'}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenEmail}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
                title="Enviar por Correo"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>
            </div>
          </div>

          {/* Printable Area Container (Superficie completa sin recortes de altura) */}
          <div className="w-full bg-slate-100/70 p-3 sm:p-6 rounded-2xl">
            {formato === 'POS80' ? (
              /* POS 80mm Format */
              <div className="printable-document print-pos80 bg-white p-6 shadow-md border border-slate-200/90 rounded-2xl w-[330px] max-w-full mx-auto font-mono text-xs text-slate-800 leading-tight">
                <div className="text-center pb-3 border-b border-dashed border-slate-300">
                  <h2 className="font-bold text-sm tracking-tight text-slate-900">SISTEMA DE GESTIÓN DE PRÉSTAMOS</h2>
                  <p className="text-[10px] text-slate-500">RNC: 1-01-99999-1</p>
                  <p className="text-[10px] text-slate-500">Av. 27 de Febrero, Sto Dgo</p>
                  <p className="text-[10px] text-slate-500">Tel: (809) 555-0000</p>
                  <div className="mt-2 py-1 bg-slate-100 font-bold text-center text-xs">
                    COMPROBANTE DE PAGO
                  </div>
                </div>

                <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Recibo No:</span>
                    <span className="font-bold text-slate-900">{recibo.numero}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fecha:</span>
                    <span>{fechaFormateada}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Préstamo:</span>
                    <span className="font-bold">{recibo.prestamo_numero}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cliente:</span>
                    <span className="font-bold text-right">{recibo.cliente_nombre_completo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Documento:</span>
                    <span>{recibo.cliente_documento}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tipo Pago:</span>
                    <span className="uppercase font-semibold text-indigo-700">{recibo.tipo_pago}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Método:</span>
                    <span>{recibo.metodo_pago || 'Efectivo'}</span>
                  </div>
                </div>

                {/* Desglose */}
                <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1.5 text-[11px]">
                  <p className="font-bold text-slate-700 text-[10px] uppercase">Desglose Aplicado</p>
                  <div className="flex justify-between">
                    <span>Seguro:</span>
                    <span>{formatMoneda(recibo.total_seguro)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mora:</span>
                    <span>{formatMoneda(recibo.total_mora)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Interés:</span>
                    <span>{formatMoneda(recibo.total_interes)}</span>
                  </div>
                  {recibo.total_gasto_cierre > 0 && (
                    <div className="flex justify-between">
                      <span>Gasto Cierre:</span>
                      <span>{formatMoneda(recibo.total_gasto_cierre)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold">
                    <span>Capital:</span>
                    <span>{formatMoneda(recibo.total_capital)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-sm text-slate-900">
                    <span>TOTAL PAGADO:</span>
                    <span>{formatMoneda(recibo.monto_recibido)}</span>
                  </div>
                </div>

                {/* Cuotas Afectadas */}
                {recibo.detalles && recibo.detalles.length > 0 && (
                  <div className="py-2 border-b border-dashed border-slate-300 text-[10px]">
                    <p className="font-bold text-slate-700 uppercase mb-1">Cuotas Afectadas</p>
                    {recibo.detalles.map((d, i) => (
                      <div key={i} className="flex justify-between text-slate-600">
                        <span>Cuota #{d.numero_cuota} (Vence: {d.fecha_pago})</span>
                        <span className="font-mono">{formatMoneda((d.capital_aplicado || 0) + (d.interes_aplicado || 0) + (d.seguro_aplicado || 0) + (d.mora_aplicada || 0))}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Balances */}
                <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span>Balance Anterior:</span>
                    <span>{formatMoneda(recibo.balance_anterior)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-indigo-900">
                    <span>Balance Restante:</span>
                    <span>{formatMoneda(recibo.balance_posterior)}</span>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-3 text-center text-[10px] text-slate-500 space-y-1">
                  <p>Cajero: {recibo.usuario_creacion || 'admin'}</p>
                  <p className="font-semibold text-slate-700">¡Gracias por preferir nuestros servicios!</p>
                  <p className="text-[9px] text-slate-400">Conserve este recibo como constancia de su pago.</p>
                </div>
              </div>
            ) : (
              /* A4 Corporate Format */
              <div className="printable-document print-a4 bg-white p-8 sm:p-10 shadow-md border border-slate-200/90 rounded-2xl w-full max-w-3xl mx-auto text-slate-800 font-sans text-sm">
                {/* Header */}
                <div className="flex justify-between items-start pb-6 border-b-2 border-indigo-600">
                  <div>
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-base">
                        SGP
                      </div>
                      <h1 className="text-xl font-extrabold text-slate-900">SISTEMA DE GESTIÓN DE PRÉSTAMOS</h1>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Servicios Financieros y Soluciones de Crédito Personal</p>
                    <p className="text-xs text-slate-500">RNC: 1-01-99999-1 | Santo Domingo, República Dominicana</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-md uppercase tracking-wider mb-1">
                      Recibo Oficial de Ingreso
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">#{recibo.numero}</h2>
                    <p className="text-xs text-slate-500">Fecha: {fechaFormateada}</p>
                  </div>
                </div>

                {/* Client and Loan Info Cards */}
                <div className="grid grid-cols-2 gap-6 my-6">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Datos del Cliente</h3>
                    <p className="text-base font-bold text-slate-900">{recibo.cliente_nombre_completo}</p>
                    <p className="text-xs text-slate-600 mt-0.5"><span className="font-medium text-slate-500">Documento:</span> {recibo.cliente_documento}</p>
                    <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Teléfono:</span> {recibo.cliente_telefono || 'No registrado'}</p>
                    <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Correo:</span> {recibo.cliente_correo || 'No registrado'}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Datos de la Transacción</h3>
                    <p className="text-base font-bold text-indigo-700">Préstamo #{recibo.prestamo_numero}</p>
                    <p className="text-xs text-slate-600 mt-0.5"><span className="font-medium text-slate-500">Tipo de Pago:</span> <span className="uppercase font-semibold">{recibo.tipo_pago}</span></p>
                    <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Método de Pago:</span> {recibo.metodo_pago || 'Efectivo'}</p>
                    <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Cajero:</span> {recibo.usuario_creacion || 'admin'}</p>
                  </div>
                </div>

                {/* Payment Breakdown Table */}
                <div className="my-6">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Distribución del Pago Aplicado</h3>
                  <table className="w-full text-left text-sm border-collapse border border-slate-200 rounded-lg overflow-hidden bg-white">
                    <thead className="bg-slate-100 text-xs font-semibold text-slate-700 uppercase">
                      <tr>
                        <th className="py-2.5 px-3 border-b border-slate-200">Concepto</th>
                        <th className="py-2.5 px-3 border-b border-slate-200 text-right">Monto Aplicado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="py-2 px-3 text-slate-700">Seguro de Préstamo</td>
                        <td className="py-2 px-3 text-right font-mono">{formatMoneda(recibo.total_seguro)}</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 text-slate-700">Mora y Penalidades</td>
                        <td className="py-2 px-3 text-right font-mono">{formatMoneda(recibo.total_mora)}</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 text-slate-700">Interés Corriente</td>
                        <td className="py-2 px-3 text-right font-mono">{formatMoneda(recibo.total_interes)}</td>
                      </tr>
                      {recibo.total_gasto_cierre > 0 && (
                        <tr>
                          <td className="py-2 px-3 text-slate-700">Gasto de Cierre Financiado</td>
                          <td className="py-2 px-3 text-right font-mono">{formatMoneda(recibo.total_gasto_cierre)}</td>
                        </tr>
                      )}
                      <tr>
                        <td className="py-2 px-3 text-slate-700 font-semibold">Amortización a Capital</td>
                        <td className="py-2 px-3 text-right font-mono font-semibold">{formatMoneda(recibo.total_capital)}</td>
                      </tr>
                      <tr className="bg-indigo-50/70 font-bold text-indigo-950">
                        <td className="py-3 px-3">TOTAL MONTO RECIBIDO</td>
                        <td className="py-3 px-3 text-right text-base font-mono text-indigo-700">{formatMoneda(recibo.monto_recibido)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Balances Summary */}
                <div className="flex justify-between items-center p-4 bg-slate-900 text-white rounded-xl my-6">
                  <div>
                    <p className="text-xs text-slate-400">Balance Anterior de Capital</p>
                    <p className="text-sm font-semibold">{formatMoneda(recibo.balance_anterior)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-indigo-300">Nuevo Balance Pendiente</p>
                    <p className="text-lg font-bold text-indigo-200">{formatMoneda(recibo.balance_posterior)}</p>
                  </div>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-12 mt-14 pt-6 border-t border-slate-200 text-center text-xs text-slate-500">
                  <div>
                    <div className="border-b border-slate-400 w-48 mx-auto mb-1"></div>
                    <p className="font-semibold text-slate-700">Firma del Cliente</p>
                    <p className="text-[11px]">{recibo.cliente_nombre_completo}</p>
                  </div>
                  <div>
                    <div className="border-b border-slate-400 w-48 mx-auto mb-1"></div>
                    <p className="font-semibold text-slate-700">Cajero Autorizado</p>
                    <p className="text-[11px]">{recibo.usuario_creacion || 'admin'}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Email Modal Dialog */}
      <Modal isOpen={showEmailModal} onClose={() => setShowEmailModal(false)} title="Enviar Recibo por Correo Electrónico" maxWidth="max-w-md">
        <form onSubmit={handleSendEmail} className="space-y-4">
          <p className="text-sm text-slate-600">
            Se enviará el comprobante del recibo <span className="font-bold">#{recibo.numero}</span> al siguiente destinatario:
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
            <input
              type="email"
              required
              value={emailDestino}
              onChange={(e) => setEmailDestino(e.target.value)}
              placeholder="cliente@ejemplo.com"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowEmailModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSendingEmail}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center space-x-1.5 disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              <span>{isSendingEmail ? 'Enviando...' : 'Enviar Recibo'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
