import nodemailer from 'nodemailer';

const requiredEnv = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];

const assertSmtpConfigured = () => {
  const missing = requiredEnv.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    const error = new Error(`El correo no está configurado. Faltan las variables: ${missing.join(', ')}.`);
    error.statusCode = 503;
    throw error;
  }
};

const createTransport = () => {
  assertSmtpConfigured();
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

export const emailService = {
  async enviarRecibo({ destino, recibo, pdfBuffer, pdfNombre, formato }) {
    const transporter = createTransport();
    const remitente = process.env.SMTP_FROM || process.env.SMTP_USER;
    const institucion = process.env.CREDITOR_NOMBRE || 'Nexo Crédito';

    const info = await transporter.sendMail({
      from: remitente,
      to: destino,
      subject: `Recibo de ingreso #${recibo.numero} - ${institucion}`,
      text: `Adjuntamos el comprobante oficial de ingreso #${recibo.numero} en formato ${formato}.`,
      html: `<p>Adjuntamos el comprobante oficial de ingreso <strong>#${recibo.numero}</strong> emitido por ${institucion}.</p><p>Formato seleccionado: <strong>${formato}</strong>.</p>`,
      attachments: [{
        filename: pdfNombre,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }]
    });

    return { messageId: info.messageId };
  }
};
