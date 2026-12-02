import ValidatedForm from './ValidatedForm';
import ValidatedField from './ValidatedField';
import React, { useRef, useState } from 'react';
import { Modal } from './Modal';
import { Printer, Share2, Mail, MessageSquare, Check, Copy, Download } from 'lucide-react';
import { api } from '../services/api';
import NexoLogo from './NexoLogo';
import { displayDate } from '../../shared/displayDate.js';
import { preparePdfColors } from '../utils/pdfColors.js';

const INSTITUCION = {
  nombre: import.meta.env.VITE_CREDITOR_NOMBRE || 'Nexo Crédito',
  rnc: import.meta.env.VITE_CREDITOR_RNC || '',
  domicilio: import.meta.env.VITE_CREDITOR_DOMICILIO || '',
  telefono: import.meta.env.VITE_CREDITOR_TELEFONO || ''
};

export function ReciboModal({ isOpen, onClose, recibo, onNotify }) {
  const [formato, setFormato] = useState('POS80'); // 'POS80' o 'A4'
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailDestino, setEmailDestino] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const documentoRef = useRef(null);

  if (!recibo) return null;

  const fechaFormateada = displayDate(recibo.fecha);

  const formatMoneda = (val) => {
    return `RD$ ${Number(val || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const generarPdf = async () => {
    if (!documentoRef.current) throw new Error('No se encontró el comprobante para generar el PDF.');
    setIsGeneratingPdf(true);
    document.body.classList.add('exporting-receipt-pdf');
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const canvas = await html2canvas(documentoRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        onclone: preparePdfColors
      });
      const imagen = canvas.toDataURL('image/jpeg', 0.96);
      let pdf;
      if (formato === 'A4') {
        pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
        pdf.addImage(imagen, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      } else {
        const anchoUtil = 72;
        const altoImagen = (canvas.height * anchoUtil) / canvas.width;
        const altoPagina = Math.max(80, altoImagen + 8);
        pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, altoPagina], compress: true });
        pdf.addImage(imagen, 'JPEG', 4, 4, anchoUtil, altoImagen, undefined, 'FAST');
      }
      const nombre = `Recibo-${recibo.numero}-${formato}.pdf`;
      return new File([pdf.output('blob')], nombre, { type: 'application/pdf' });
    } finally {
      document.body.classList.remove('exporting-receipt-pdf');
      setIsGeneratingPdf(false);
    }
  };

  const descargarArchivo = (archivo) => {
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = archivo.name;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  };

  const archivoABase64 = (archivo) => new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result).split(',')[1]);
    lector.onerror = () => reject(new Error('No se pudo preparar el PDF para enviarlo.'));
    lector.readAsDataURL(archivo);
  });

  const handleDownload = async () => {
    try {
      descargarArchivo(await generarPdf());
      if (onNotify) onNotify('Comprobante PDF descargado.', 'success');
    } catch (error) {
      if (onNotify) onNotify(error.message, 'error');
    }
  };

  const handlePrint = () => {
    const limpiar = () => document.body.classList.remove('printing-receipt');
    document.body.classList.add('printing-receipt');
    window.addEventListener('afterprint', limpiar, { once: true });
    try { window.print(); } catch (error) { limpiar(); throw error; }
  };

  const generarTextoRecibo = () => {
    return `*RECIBO DE INGRESO - ${INSTITUCION.nombre.toUpperCase()}*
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

  const handleWhatsApp = async () => {
    try {
      const archivo = await generarPdf();
      const datosCompartidos = {
        title: `Recibo #${recibo.numero}`,
        text: `Comprobante de pago #${recibo.numero} de ${INSTITUCION.nombre}.`,
        files: [archivo]
      };
      if (navigator.share && navigator.canShare?.({ files: [archivo] })) {
        await navigator.share(datosCompartidos);
        return;
      }
      descargarArchivo(archivo);
      if (onNotify) onNotify('PDF descargado. Adjunte el archivo en la conversación de WhatsApp.', 'success');
    } catch (error) {
      if (error.name !== 'AbortError' && onNotify) onNotify(error.message, 'error');
      return;
    }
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
    try {
      const archivo = await generarPdf();
      if (navigator.share && navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({
          title: `Recibo #${recibo.numero} - ${recibo.cliente_nombre_completo}`,
          text: `Comprobante oficial emitido por ${INSTITUCION.nombre}.`,
          files: [archivo]
        });
      } else {
        descargarArchivo(archivo);
        if (onNotify) onNotify('El navegador no permite compartir archivos directamente. El PDF fue descargado.', 'success');
      }
    } catch (error) {
      if (error.name !== 'AbortError' && onNotify) onNotify(error.message, 'error');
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
      const archivo = await generarPdf();
      const pdfBase64 = await archivoABase64(archivo);
      const res = await api.enviarReciboEmail(recibo.id, {
        correo_destino: emailDestino.trim(),
        formato,
        pdf_nombre: archivo.name,
        pdf_base64: pdfBase64
      });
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
      <Modal isOpen={isOpen} onClose={onClose} title={`Comprobante de Ingreso #${recibo.numero}`} maxWidth={formato === 'A4' ? 'max-w-5xl' : 'max-w-xl'} printable>
        <div className="nc-receipt-modal flex flex-col">
          {/* Action Toolbar (Fijo en el tope del modal para fácil acceso) */}
          <div className="nc-receipt-toolbar sticky -top-4 -mt-2 pt-2 bg-white/95 backdrop-blur-md z-10 flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100 no-print">
            {/* Format Switcher */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFormato('POS80')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  formato === 'POS80'
                    ? 'bg-white text-emerald-800 shadow-xs'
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
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Documento Formal (A4)
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center space-x-2">
              <button type="button" onClick={handleDownload} disabled={isGeneratingPdf}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer disabled:cursor-wait disabled:opacity-60"
                title="Descargar PDF" aria-label="Descargar PDF">
                <Download className="w-3.5 h-3.5" /><span>PDF</span>
              </button>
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
                disabled={isGeneratingPdf}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer disabled:cursor-wait disabled:opacity-60"
                title="Compartir por WhatsApp"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                disabled={isGeneratingPdf}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer disabled:cursor-wait disabled:opacity-60"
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
          <div className="nc-receipt-preview w-full p-2 sm:p-4 rounded-2xl">
            {formato === 'POS80' ? (
              /* POS 80mm Format */
              <div ref={documentoRef} className="nc-receipt-pos printable-document print-pos80 bg-white p-6 shadow-md border border-slate-200/90 rounded-2xl w-[80mm] max-w-full mx-auto font-mono text-xs text-slate-800 leading-tight">
                <div className="text-center pb-3 border-b border-dashed border-slate-300">
                  <div className="flex justify-center mb-1"><NexoLogo size={38} /></div>
                  <h2 className="font-bold text-sm tracking-tight text-slate-900">{INSTITUCION.nombre.toUpperCase()}</h2>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-800">Gestión financiera y de cartera</p>
                  {INSTITUCION.rnc && <p className="text-[10px] text-slate-500">RNC: {INSTITUCION.rnc}</p>}
                  {INSTITUCION.domicilio && <p className="text-[10px] text-slate-500">{INSTITUCION.domicilio}</p>}
                  {INSTITUCION.telefono && <p className="text-[10px] text-slate-500">Tel: {INSTITUCION.telefono}</p>}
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
                    <span className="uppercase font-semibold text-emerald-800">{recibo.tipo_pago}</span>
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
                  <div className="flex justify-between font-bold text-emerald-900">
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
              /* A4 Formal Minimalista */
              <div ref={documentoRef} className="nc-receipt-a4 nc-receipt-a4-minimal printable-document print-a4 w-full max-w-4xl mx-auto">
                <header className="nc-a4-receipt-header">
                  <div className="nc-a4-receipt-brand"><NexoLogo size={40} /><div><h1>{INSTITUCION.nombre}</h1><p>Gestión financiera y de cartera</p></div></div>
                  <div className="nc-a4-receipt-reference"><span>RECIBO DE INGRESO</span><strong>#{recibo.numero}</strong><small>{fechaFormateada}</small></div>
                </header>
                {(INSTITUCION.rnc || INSTITUCION.domicilio || INSTITUCION.telefono) && <p className="nc-a4-institution-line">{[INSTITUCION.rnc && `RNC ${INSTITUCION.rnc}`, INSTITUCION.domicilio, INSTITUCION.telefono && `Tel. ${INSTITUCION.telefono}`].filter(Boolean).join(' · ')}</p>}

                <section className="nc-a4-receipt-meta">
                  <div><h2>RECIBIDO DE</h2><strong>{recibo.cliente_nombre_completo}</strong><dl><div><dt>Documento</dt><dd>{recibo.cliente_documento}</dd></div><div><dt>Teléfono</dt><dd>{recibo.cliente_telefono || 'No registrado'}</dd></div><div><dt>Correo</dt><dd>{recibo.cliente_correo || 'No registrado'}</dd></div></dl></div>
                  <div><h2>REFERENCIA DEL PAGO</h2><strong>Préstamo #{recibo.prestamo_numero}</strong><dl><div><dt>Tipo de pago</dt><dd>{String(recibo.tipo_pago || '').replaceAll('_', ' ')}</dd></div><div><dt>Método</dt><dd>{recibo.metodo_pago || 'Efectivo'}</dd></div><div><dt>Recibido por</dt><dd>{recibo.usuario_creacion || 'admin'}</dd></div></dl></div>
                </section>

                <section className="nc-a4-payment-section">
                  <h2>APLICACIÓN DEL PAGO</h2>
                  <table><thead><tr><th>Concepto</th><th>Monto aplicado</th></tr></thead><tbody>
                    <tr><td>Seguro de préstamo</td><td>{formatMoneda(recibo.total_seguro)}</td></tr>
                    <tr><td>Mora y penalidades</td><td>{formatMoneda(recibo.total_mora)}</td></tr>
                    <tr><td>Interés corriente</td><td>{formatMoneda(recibo.total_interes)}</td></tr>
                    {recibo.total_gasto_cierre > 0 && <tr><td>Gasto de cierre financiado</td><td>{formatMoneda(recibo.total_gasto_cierre)}</td></tr>}
                    <tr><td>Amortización a capital</td><td>{formatMoneda(recibo.total_capital)}</td></tr>
                  </tbody><tfoot><tr><th>TOTAL RECIBIDO</th><td>{formatMoneda(recibo.monto_recibido)}</td></tr></tfoot></table>
                </section>

                <section className="nc-a4-receipt-balances"><div><span>Balance anterior</span><strong>{formatMoneda(recibo.balance_anterior)}</strong></div><div><span>Balance pendiente</span><strong>{formatMoneda(recibo.balance_posterior)}</strong></div></section>

                {/* Signatures */}
                <div className="nc-receipt-signatures nc-a4-receipt-signatures grid grid-cols-2 gap-12 text-center">
                  <div>
                    <div></div><strong>Firma del cliente</strong><small>{recibo.cliente_nombre_completo}</small>
                  </div>
                  <div>
                    <div></div><strong>Cajero autorizado</strong><small>{recibo.usuario_creacion || 'admin'}</small>
                  </div>
                </div>

                <footer className="nc-receipt-document-footer nc-a4-receipt-footer">
                  <span>{INSTITUCION.nombre} · Recibo #{recibo.numero}</span>
                </footer>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Email Modal Dialog */}
      <Modal isOpen={showEmailModal} onClose={() => setShowEmailModal(false)} title="Enviar Recibo por Correo Electrónico" maxWidth="max-w-md">
        <ValidatedForm onSubmit={handleSendEmail} className="space-y-4">
          <p className="text-sm text-slate-600">
            Se enviará el comprobante del recibo <span className="font-bold">#{recibo.numero}</span> al siguiente destinatario:
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
            <ValidatedField rule="email"
              type="email"
              required
              value={emailDestino}
              onChange={(e) => setEmailDestino(e.target.value)}
              placeholder="cliente@ejemplo.com"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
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
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center space-x-1.5 disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              <span>{isSendingEmail ? 'Enviando...' : 'Enviar Recibo'}</span>
            </button>
          </div>
        </ValidatedForm>
      </Modal>
    </>
  );
}
