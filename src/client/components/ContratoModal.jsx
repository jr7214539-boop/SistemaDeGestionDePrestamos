import { FileText, Printer } from 'lucide-react';
import { Modal } from './Modal';
import NexoLogo from './NexoLogo';

const ACREEDOR = {
  nombre: import.meta.env.VITE_CREDITOR_NOMBRE || 'NEXO CRÉDITO',
  rnc: import.meta.env.VITE_CREDITOR_RNC || '',
  domicilio: import.meta.env.VITE_CREDITOR_DOMICILIO || 'República Dominicana',
  telefono: import.meta.env.VITE_CREDITOR_TELEFONO || '',
  correo: import.meta.env.VITE_CREDITOR_CORREO || ''
};

const moneda = (valor) => `RD$ ${Number(valor || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fecha = (valor) => {
  if (!valor) return '—';
  const [anio, mes, dia] = String(valor).split('T')[0].split('-');
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : String(valor);
};

const fechaLarga = (valor) => {
  if (!valor) return 'fecha no registrada';
  const [anio, mes, dia] = String(valor).split('T')[0].split('-').map(Number);
  if (!anio || !mes || !dia) return String(valor);
  return new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(anio, mes - 1, dia)));
};

const nombreCompleto = (...partes) => partes.filter(Boolean).join(' ').trim();

const calcularTasaAnualEfectiva = ({ desembolso, cuotas, fechaApertura }) => {
  const principal = Number(desembolso || 0);
  if (!(principal > 0) || !Array.isArray(cuotas) || cuotas.length === 0) return null;

  const fechaBase = new Date(`${String(fechaApertura || '').split('T')[0]}T00:00:00Z`);
  if (Number.isNaN(fechaBase.getTime())) return null;

  const flujos = cuotas.map((cuota) => {
    const fechaPago = new Date(`${String(cuota.fecha_pago || '').split('T')[0]}T00:00:00Z`);
    return {
      dias: Math.max(1, Math.round((fechaPago.getTime() - fechaBase.getTime()) / 86400000)),
      monto: Number(cuota.valor_cuota || 0)
    };
  }).filter((flujo) => Number.isFinite(flujo.dias) && flujo.monto > 0);

  if (flujos.length === 0) return null;
  const valorPresente = (tasa) => -principal + flujos.reduce(
    (total, flujo) => total + (flujo.monto / ((1 + tasa) ** (flujo.dias / 365))),
    0
  );

  let inferior = -0.9999;
  let superior = 10;
  let valorInferior = valorPresente(inferior);
  let valorSuperior = valorPresente(superior);
  while (valorInferior * valorSuperior > 0 && superior < 10000) {
    superior *= 2;
    valorSuperior = valorPresente(superior);
  }
  if (!Number.isFinite(valorInferior) || !Number.isFinite(valorSuperior) || valorInferior * valorSuperior > 0) return null;

  for (let intento = 0; intento < 100; intento += 1) {
    const medio = (inferior + superior) / 2;
    const valorMedio = valorPresente(medio);
    if (Math.abs(valorMedio) < 0.000001) return medio * 100;
    if (valorInferior * valorMedio <= 0) {
      superior = medio;
    } else {
      inferior = medio;
      valorInferior = valorMedio;
    }
  }
  return ((inferior + superior) / 2) * 100;
};

const dividirEnPaginas = (elementos, tamano = 24) => {
  if (!Array.isArray(elementos) || elementos.length === 0) return [[]];
  return Array.from({ length: Math.ceil(elementos.length / tamano) }, (_, indice) =>
    elementos.slice(indice * tamano, (indice + 1) * tamano)
  );
};

const enteroEnLetras = (numero) => {
  const n = Math.floor(Math.abs(Number(numero) || 0));
  if (n === 0) return 'cero';
  const unidades = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const especiales = ['diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const decenas = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const centenas = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  const menosMil = (valor) => {
    if (valor === 100) return 'cien';
    const c = Math.floor(valor / 100);
    const resto = valor % 100;
    let texto = c ? centenas[c] : '';
    if (resto) {
      if (texto) texto += ' ';
      if (resto < 10) texto += unidades[resto];
      else if (resto < 30) texto += especiales[resto - 10];
      else {
        texto += decenas[Math.floor(resto / 10)];
        if (resto % 10) texto += ` y ${unidades[resto % 10]}`;
      }
    }
    return texto;
  };
  const partes = [];
  const millones = Math.floor(n / 1000000);
  const miles = Math.floor((n % 1000000) / 1000);
  const resto = n % 1000;
  if (millones) partes.push(millones === 1 ? 'un millón' : `${menosMil(millones)} millones`);
  if (miles) partes.push(miles === 1 ? 'mil' : `${menosMil(miles)} mil`);
  if (resto) partes.push(menosMil(resto));
  return partes.join(' ');
};

const montoEnLetras = (valor) => {
  const numero = Number(valor || 0);
  const centavos = Math.round((numero - Math.floor(numero)) * 100);
  return `${enteroEnLetras(numero)} pesos dominicanos con ${String(centavos).padStart(2, '0')}/100`;
};

const EncabezadoDocumento = ({ prestamo, seccion }) => (
  <header className="legal-document-header">
    <div className="legal-document-brand"><NexoLogo size={42} /><div><strong>{ACREEDOR.nombre}</strong><span>Gestión financiera y de cartera</span></div></div>
    <div className="legal-document-reference"><span>{seccion}</span><strong>{prestamo.numero}</strong><small>Fecha: {fecha(prestamo.fecha_apertura)}</small></div>
  </header>
);

const PieDocumento = ({ prestamo, pagina }) => (
  <footer className="legal-document-footer"><span>{ACREEDOR.nombre} · {prestamo.numero}</span><span>{pagina}</span></footer>
);

export const ContratoModal = ({ isOpen, onClose, prestamo }) => {
  if (!prestamo) return null;
  const deudor = nombreCompleto(prestamo.cliente_nombres, prestamo.cliente_apellidos) || prestamo.cliente_nombre_completo || 'Cliente registrado';
  const garante = nombreCompleto(prestamo.garante_nombres, prestamo.garante_apellidos);
  const cuotas = Array.isArray(prestamo.cuotas) ? prestamo.cuotas : [];
  const primeraCuota = cuotas[0];
  const ultimaCuota = cuotas.at(-1);
  const totalCuotas = cuotas.reduce((total, cuota) => total + Number(cuota.valor_cuota || 0), 0);
  const totalIntereses = cuotas.reduce((total, cuota) => total + Number(cuota.interes || 0), 0);
  const totalSeguro = cuotas.reduce((total, cuota) => total + Number(cuota.seguro || 0), 0);
  const totalGastosFinanciados = cuotas.reduce((total, cuota) => total + Number(cuota.gasto_cierre || 0), 0);
  const tasaAnualNominal = Number(prestamo.tasa || 0) * 12;
  const costoTotalFinanciamiento = Math.max(0, totalCuotas - Number(prestamo.desembolso || 0));
  const tasaAnualEfectiva = calcularTasaAnualEfectiva({
    desembolso: prestamo.desembolso,
    cuotas,
    fechaApertura: prestamo.fecha_apertura
  });
  const moraDescripcion = prestamo.tipo_mora === 'porcentaje' ? `${Number(prestamo.valor_mora || 0).toFixed(2)}% sobre el monto vencido` : `${moneda(prestamo.valor_mora)} por cuota vencida`;
  const paginasCronograma = dividirEnPaginas(cuotas);
  const totalPaginas = 4 + paginasCronograma.length;

  const handlePrint = () => {
    const limpiar = () => document.body.classList.remove('printing-contract');
    document.body.classList.add('printing-contract');
    window.addEventListener('afterprint', limpiar, { once: true });
    try { window.print(); } catch (error) { limpiar(); throw error; }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Expediente contractual del préstamo" maxWidth="max-w-6xl" printable>
      <div className="space-y-4">
        <div className="contract-print-toolbar flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-2 text-xs text-slate-600"><FileText className="h-4 w-4 text-emerald-700" /><span>Expediente formal con resumen financiero, contrato, pagaré, aceptación y cronograma.</span></div>
          <button type="button" onClick={handlePrint} className="flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"><Printer className="h-4 w-4" /> Imprimir expediente</button>
        </div>

        <article className="contract-print-document formal-contract legal-document-stack">
          <section className="legal-document-page legal-summary-page">
            <EncabezadoDocumento prestamo={prestamo} seccion="RESUMEN DEL PRÉSTAMO" />
            <div className="legal-title-block">
              <p>INFORMACIÓN ESENCIAL ANTES DE FIRMAR</p>
              <h1>Hoja resumen del préstamo</h1>
              <span>Lea esta página junto con el contrato, el pagaré y el cronograma de amortización.</span>
            </div>

            <section className="legal-summary-section">
              <h2>1. Partes y producto contratado</h2>
              <table className="legal-summary-table"><tbody>
                <tr><th>Acreedor</th><td>{ACREEDOR.nombre}{ACREEDOR.rnc ? ` · RNC ${ACREEDOR.rnc}` : ''}</td><th>Contrato</th><td>{prestamo.numero}</td></tr>
                <tr><th>Deudor</th><td>{deudor} · {prestamo.cliente_documento || 'Documento no registrado'}</td><th>Producto</th><td>{prestamo.tipo_prestamo_nombre || 'Préstamo personal'}</td></tr>
                {garante && <tr><th>Fiador solidario</th><td>{garante} · {prestamo.garante_documento || 'Documento no registrado'}</td><th>Amortización</th><td>{prestamo.tipo_amortizacion_nombre || '—'}</td></tr>}
              </tbody></table>
            </section>

            <section className="legal-summary-section">
              <h2>2. Condiciones financieras</h2>
              <div className="legal-financial-grid">
                <div><span>Monto financiado</span><strong>{moneda(prestamo.monto)}</strong><small>Capital original del préstamo</small></div>
                <div><span>Desembolso neto</span><strong>{moneda(prestamo.desembolso)}</strong><small>Monto entregado al cliente</small></div>
                <div><span>Cuota de referencia</span><strong>{moneda(primeraCuota?.valor_cuota)}</strong><small>Según cronograma vigente</small></div>
                <div><span>Número y frecuencia</span><strong>{prestamo.plazo} · {prestamo.tipo_plazo_nombre || '—'}</strong><small>Fecha inicial: {fecha(prestamo.fecha_primer_pago)}</small></div>
                <div><span>Tasa nominal mensual</span><strong>{Number(prestamo.tasa || 0).toFixed(2)}%</strong><small>{tasaAnualNominal.toFixed(2)}% nominal anualizada</small></div>
                <div><span>Tasa anual efectiva estimada</span><strong>{tasaAnualEfectiva === null ? 'No disponible' : `${tasaAnualEfectiva.toFixed(2)}%`}</strong><small>Calculada con desembolso y pagos programados</small></div>
                <div><span>Intereses programados</span><strong>{moneda(totalIntereses)}</strong><small>Antes de mora o cambios posteriores</small></div>
                <div><span>Seguro programado</span><strong>{moneda(totalSeguro)}</strong><small>Modalidad: {prestamo.seguro_tipo || 'no especificada'}</small></div>
                <div><span>Gastos de cierre</span><strong>{moneda(prestamo.gasto_cierre)}</strong><small>{Number(prestamo.gasto_cierre_financiado) === 1 ? 'Financiados en las cuotas' : 'Descontados del desembolso'}</small></div>
                <div><span>Costo total estimado</span><strong>{moneda(costoTotalFinanciamiento)}</strong><small>Diferencia entre pagos y desembolso neto</small></div>
                <div><span>Total programado a pagar</span><strong>{moneda(totalCuotas || prestamo.balance_total)}</strong><small>No incluye mora futura</small></div>
                <div><span>Vencimiento final</span><strong>{fecha(ultimaCuota?.fecha_pago)}</strong><small>Sujeto al cumplimiento del cronograma</small></div>
              </div>
            </section>

            <div className="legal-summary-columns">
              <section className="legal-summary-section">
                <h2>3. Costos y consecuencias</h2>
                <dl className="legal-definition-list">
                  <div><dt>Mora por atraso</dt><dd>{moraDescripcion}</dd></div>
                  <div><dt>Gasto de cierre en cuotas</dt><dd>{moneda(totalGastosFinanciados)}</dd></div>
                  <div><dt>Pago anticipado</dt><dd>Permitido según el contrato</dd></div>
                  <div><dt>Cobranza legal</dt><dd>No incluida en esta proyección</dd></div>
                </dl>
              </section>
              <section className="legal-summary-section">
                <h2>4. Aplicación de cada pago</h2>
                <p>Los pagos ordinarios se aplican a las cuotas más antiguas pendientes y, dentro de cada cuota, respetan este orden:</p>
                <ol className="legal-priority-list"><li>Seguro</li><li>Mora</li><li>Gastos</li><li>Interés</li><li>Capital</li></ol>
              </section>
            </div>

            <section className="legal-summary-section legal-summary-notice">
              <h2>5. Advertencias importantes</h2>
              <ul>
                <li>El atraso genera mora y puede producir gestiones de cobro.</li>
                <li>Un abono a capital requiere que no existan obligaciones vencidas.</li>
                <li>La tasa anual efectiva mostrada es una estimación basada en el flujo contractual inicial.</li>
                <li>Todo pago debe respaldarse con un recibo oficial emitido por el sistema.</li>
              </ul>
            </section>

            <div className="legal-summary-acknowledgement"><p>Declaro haber recibido esta hoja resumen antes de la firma y haber podido revisar las condiciones esenciales del préstamo.</p><div><span /><strong>{deudor}</strong><small>Firma del deudor · Fecha</small></div></div>
            <PieDocumento prestamo={prestamo} pagina={`Página 1 de ${totalPaginas}`} />
          </section>

          <section className="legal-document-page legal-contract-page">
            <EncabezadoDocumento prestamo={prestamo} seccion="CONTRATO DE PRÉSTAMO" />
            <div className="legal-contract-title"><p>REPÚBLICA DOMINICANA</p><h1>CONTRATO DE PRÉSTAMO PERSONAL<br />CON FIADOR SOLIDARIO A SOLA FIRMA</h1></div>
            <div className="legal-contract-body">
              <p><strong>ENTRE:</strong> De una parte, <strong>{deudor}</strong>, {prestamo.cliente_nacionalidad || 'de nacionalidad registrada'}, mayor de edad, estado civil {String(prestamo.cliente_estado_civil || 'registrado').toLowerCase()}, titular del documento núm. <strong>{prestamo.cliente_documento || '—'}</strong>, domiciliado(a) en <strong>{prestamo.cliente_direccion || 'la dirección registrada en su expediente'}</strong>, quien en lo adelante se denominará <strong>EL DEUDOR</strong>.</p>
              {garante && <p>Comparece igualmente <strong>{garante}</strong>, {prestamo.garante_nacionalidad || 'de nacionalidad registrada'}, mayor de edad, estado civil {String(prestamo.garante_estado_civil || 'registrado').toLowerCase()}, titular del documento núm. <strong>{prestamo.garante_documento || '—'}</strong>, domiciliado(a) en <strong>{prestamo.garante_direccion || 'la dirección registrada en su expediente'}</strong>, quien se denominará <strong>EL FIADOR SOLIDARIO</strong>.</p>}
              <p>De la otra parte, <strong>{ACREEDOR.nombre}</strong>{ACREEDOR.rnc ? `, RNC ${ACREEDOR.rnc}` : ''}, con domicilio en {ACREEDOR.domicilio}, quien en lo adelante se denominará <strong>EL ACREEDOR</strong>. Cuando sean designados conjuntamente se denominarán <strong>LAS PARTES</strong>.</p>
              <h2>CONDICIONES PARTICULARES</h2>
              <div className="legal-financial-grid legal-contract-conditions-grid">
                <div><span>Monto financiado</span><strong>{moneda(prestamo.monto)}</strong><small>{montoEnLetras(prestamo.monto)}</small></div>
                <div><span>Desembolso neto</span><strong>{moneda(prestamo.desembolso)}</strong></div>
                <div><span>Valor de la cuota</span><strong>{moneda(primeraCuota?.valor_cuota)}</strong></div>
                <div><span>Plazo y periodicidad</span><strong>{prestamo.plazo} cuotas · {prestamo.tipo_plazo_nombre || '—'}</strong></div>
                <div><span>Tasa nominal</span><strong>{Number(prestamo.tasa || 0).toFixed(2)}% mensual</strong><small>{tasaAnualNominal.toFixed(2)}% nominal anualizada</small></div>
                <div><span>Seguro y gastos de cierre</span><strong>{moneda(Number(totalSeguro) + Number(prestamo.gasto_cierre || 0))}</strong></div>
                <div><span>Primer vencimiento</span><strong>{fecha(prestamo.fecha_primer_pago)}</strong></div>
                <div><span>Último vencimiento</span><strong>{fecha(ultimaCuota?.fecha_pago)}</strong></div>
                <div><span>Total a pagar</span><strong>{moneda(totalCuotas || prestamo.balance_total)}</strong></div>
              </div>
              <h2>CLÁUSULAS Y CONDICIONES</h2>
              <div className="legal-clause"><h3>PRIMERA: OBJETO.</h3><p>EL ACREEDOR concede a EL DEUDOR un préstamo por <strong>{moneda(prestamo.monto)} ({montoEnLetras(prestamo.monto)})</strong>. EL DEUDOR reconoce la obligación y se compromete a pagar capital, intereses y demás conceptos expresamente pactados.</p></div>
              <div className="legal-clause"><h3>SEGUNDA: DESTINO Y DESEMBOLSO.</h3><p>El préstamo corresponde al producto <strong>{prestamo.tipo_prestamo_nombre || 'personal'}</strong>. EL DEUDOR declara recibir un desembolso neto de <strong>{moneda(prestamo.desembolso)}</strong>, luego de aplicar, cuando corresponda, los gastos de cierre no financiados.</p></div>
              <div className="legal-clause"><h3>TERCERA: INTERESES Y MÉTODO DE CÁLCULO.</h3><p>El préstamo devengará una tasa nominal mensual de <strong>{Number(prestamo.tasa || 0).toFixed(2)}%</strong>, equivalente a una tasa nominal anualizada de <strong>{tasaAnualNominal.toFixed(2)}%</strong>. Los intereses se calcularán conforme al método <strong>{prestamo.tipo_amortizacion_nombre || 'contratado'}</strong> y al período indicado en el cronograma.</p></div>
              <div className="legal-clause"><h3>CUARTA: PLAZO Y CUOTAS.</h3><p>La obligación será pagada en <strong>{prestamo.plazo}</strong> cuotas de periodicidad <strong>{String(prestamo.tipo_plazo_nombre || '').toLowerCase()}</strong>, iniciando el {fechaLarga(prestamo.fecha_primer_pago)} y concluyendo, de no mediar modificaciones, el {fechaLarga(ultimaCuota?.fecha_pago)}. La composición de cada cuota figura en el Anexo A.</p></div>
              <div className="legal-clause"><h3>QUINTA: FORMA, FECHA Y CONSTANCIA DE PAGO.</h3><p>Los pagos deberán realizarse en las fechas pactadas mediante los canales habilitados por EL ACREEDOR. Todo pago será acreditado mediante recibo oficial que identifique capital, interés, seguro, mora, gasto de cierre y balance resultante.</p></div>
            </div>
            <PieDocumento prestamo={prestamo} pagina={`Página 2 de ${totalPaginas}`} />
          </section>

          <section className="legal-document-page legal-contract-page">
            <EncabezadoDocumento prestamo={prestamo} seccion="CONTRATO DE PRÉSTAMO" />
            <div className="legal-contract-body legal-contract-continuation"><h2>CLÁUSULAS Y CONDICIONES — CONTINUACIÓN</h2>
              <div className="legal-clause"><h3>SEXTA: IMPUTACIÓN DE PAGOS.</h3><p>Los pagos ordinarios se aplicarán a las cuotas más antiguas pendientes y, dentro de cada cuota, en el orden siguiente: seguro, mora, gasto de cierre, interés y capital. La aceptación de pagos parciales no constituye renuncia a exigir el saldo restante.</p></div>
              <div className="legal-clause"><h3>SÉPTIMA: SEGURO Y GASTOS DE CIERRE.</h3><p>El préstamo incorpora seguro bajo modalidad <strong>{prestamo.seguro_tipo || 'no especificada'}</strong> por un importe programado de <strong>{moneda(totalSeguro)}</strong>. Los gastos de cierre ascienden a <strong>{moneda(prestamo.gasto_cierre)}</strong> y han sido {Number(prestamo.gasto_cierre_financiado) === 1 ? 'financiados dentro de las cuotas' : 'descontados del desembolso'}.</p></div>
              <div className="legal-clause"><h3>OCTAVA: MORA.</h3><p>Las cuotas no pagadas a su vencimiento generarán <strong>{moraDescripcion}</strong>. La mora será exigible mientras permanezca el atraso y no sustituye el pago del capital, intereses ni demás obligaciones pendientes.</p></div>
              <div className="legal-clause"><h3>NOVENA: PAGOS ANTICIPADOS Y ABONOS A CAPITAL.</h3><p>EL DEUDOR podrá realizar pagos anticipados o abonos extraordinarios a capital siempre que no existan obligaciones vencidas. Según la modalidad elegida, el abono podrá reducir las cuotas futuras o el plazo pendiente, debiendo entregarse un cronograma actualizado.</p></div>
              <div className="legal-clause"><h3>DÉCIMA: INCUMPLIMIENTO Y PÉRDIDA DEL BENEFICIO DEL PLAZO.</h3><p>La falta de pago, la falsedad de las informaciones suministradas o el incumplimiento de obligaciones esenciales facultará a EL ACREEDOR, dentro de los límites de la normativa aplicable, a declarar vencido el término y exigir las sumas vencidas y exigibles.</p></div>
              {garante && <div className="legal-clause"><h3>DÉCIMA PRIMERA: FIANZA SOLIDARIA.</h3><p>EL FIADOR SOLIDARIO garantiza el cumplimiento de las obligaciones derivadas de este contrato y responde solidariamente con EL DEUDOR hasta la extinción de la deuda, sin perjuicio de los límites y defensas reconocidos por la legislación aplicable.</p></div>}
              <div className="legal-clause"><h3>{garante ? 'DÉCIMA SEGUNDA' : 'DÉCIMA PRIMERA'}: INFORMACIÓN CREDITICIA Y DATOS.</h3><p>EL DEUDOR y, cuando aplique, EL FIADOR autorizan el tratamiento de los datos suministrados para la evaluación, administración y cobro, así como la consulta y reporte a sociedades de información crediticia legalmente autorizadas, conforme a la normativa dominicana.</p></div>
              <div className="legal-clause"><h3>{garante ? 'DÉCIMA TERCERA' : 'DÉCIMA SEGUNDA'}: NOTIFICACIONES Y DOMICILIO.</h3><p>LAS PARTES eligen como domicilios los indicados en este contrato. Toda modificación de dirección, teléfono o correo deberá comunicarse por un medio verificable.</p></div>
              <div className="legal-clause"><h3>{garante ? 'DÉCIMA CUARTA' : 'DÉCIMA TERCERA'}: RECLAMACIONES.</h3><p>EL DEUDOR podrá presentar consultas o reclamaciones por los canales habilitados por EL ACREEDOR. La reclamación no suspende los pagos que no sean objeto de controversia.</p></div>
              <div className="legal-clause"><h3>{garante ? 'DÉCIMA QUINTA' : 'DÉCIMA CUARTA'}: LEY APLICABLE Y JURISDICCIÓN.</h3><p>Este contrato se regirá por las leyes de la República Dominicana. Las controversias serán conocidas por la jurisdicción competente, sin perjuicio de los mecanismos administrativos aplicables.</p></div>
              <div className="legal-clause"><h3>{garante ? 'DÉCIMA SEXTA' : 'DÉCIMA QUINTA'}: DOCUMENTOS INTEGRANTES.</h3><p>Forman parte integral las condiciones particulares, el pagaré, el cronograma, los comprobantes de desembolso y cualquier adenda suscrita posteriormente. Cuando legalmente proceda, las dudas se interpretarán de la manera más favorable al usuario.</p></div>
              <div className="legal-clause"><h3>{garante ? 'DÉCIMA SÉPTIMA' : 'DÉCIMA SEXTA'}: ACEPTACIÓN Y ENTREGA.</h3><p>LAS PARTES declaran haber leído y comprendido el contrato, recibir una copia íntegra y aceptar libremente sus condiciones. Se firma en tantos originales como partes comparecientes, a los {fechaLarga(prestamo.fecha_apertura)}.</p></div>
              <div className="legal-contact-box"><strong>Canales contractuales del acreedor</strong><span>Domicilio: {ACREEDOR.domicilio}</span>{ACREEDOR.telefono && <span>Teléfono: {ACREEDOR.telefono}</span>}{ACREEDOR.correo && <span>Correo: {ACREEDOR.correo}</span>}</div>
              <div className="formal-signature-grid legal-contract-signatures"><div><span /><strong>{deudor}</strong><small>EL DEUDOR</small></div>{garante && <div><span /><strong>{garante}</strong><small>EL FIADOR SOLIDARIO</small></div>}<div><span /><strong>{ACREEDOR.nombre}</strong><small>EL ACREEDOR</small></div></div>
            </div>
            <PieDocumento prestamo={prestamo} pagina={`Página 3 de ${totalPaginas}`} />
          </section>

          <section className="legal-document-page legal-promissory-page">
            <EncabezadoDocumento prestamo={prestamo} seccion="PAGARÉ Y FIRMAS" />
            <p className="legal-page-eyebrow">PAGARÉ NÚM. {prestamo.numero}</p><h1>PAGARÉ A LA ORDEN</h1>
            <div className="legal-note-summary"><span>Valor original</span><strong>{moneda(prestamo.monto)}</strong><span>Fecha de emisión</span><strong>{fecha(prestamo.fecha_apertura)}</strong><span>Vencimiento final</span><strong>{fecha(ultimaCuota?.fecha_pago)}</strong></div>
            <div className="legal-note-body"><p><strong>POR VALOR RECIBIDO</strong>, yo, <strong>{deudor}</strong>, titular del documento núm. <strong>{prestamo.cliente_documento || '—'}</strong>, reconozco adeudar y prometo pagar a la orden de <strong>{ACREEDOR.nombre}</strong> las sumas líquidas, vencidas y exigibles derivadas del contrato núm. <strong>{prestamo.numero}</strong>, cuyo capital original asciende a <strong>{moneda(prestamo.monto)} ({montoEnLetras(prestamo.monto)})</strong>.</p><p>El pago se realizará conforme a los vencimientos del Anexo A, junto con los intereses, seguros, gastos y penalidades expresamente pactados. Este pagaré forma parte integral del contrato y cada pago deberá constar en un recibo oficial.</p>{garante && <p><strong>{garante}</strong>, titular del documento núm. <strong>{prestamo.garante_documento || '—'}</strong>, firma como fiador solidario de las obligaciones válidamente exigibles derivadas del contrato.</p>}</div>
            <div className="legal-signing-declaration">HECHO, LEÍDO, APROBADO Y FIRMADO en originales de un mismo tenor y efecto, en la República Dominicana, a los {fechaLarga(prestamo.fecha_apertura)}.</div>
            <div className="formal-signature-grid legal-signature-grid"><div><span /><strong>{deudor}</strong><small>EL DEUDOR</small><small>Documento: {prestamo.cliente_documento || '—'}</small></div>{garante && <div><span /><strong>{garante}</strong><small>EL FIADOR SOLIDARIO</small><small>Documento: {prestamo.garante_documento || '—'}</small></div>}<div><span /><strong>{ACREEDOR.nombre}</strong><small>EL ACREEDOR</small><small>Representante autorizado y sello</small></div></div>
            <div className="legal-acceptance-record"><h3>CONSTANCIA DE ENTREGA Y ACEPTACIÓN</h3><div><span>Expediente</span><strong>{prestamo.numero}</strong></div><div><span>Fecha contractual</span><strong>{fecha(prestamo.fecha_apertura)}</strong></div><div><span>Usuario emisor</span><strong>{prestamo.usuario_creacion || 'Usuario autorizado'}</strong></div><p>Esta constancia identifica la emisión del expediente en el sistema. No sustituye las firmas manuscritas ni constituye por sí sola una firma electrónica certificada.</p></div>
            <div className="formal-notary-block legal-notary-block"><h3>LEGALIZACIÓN NOTARIAL</h3><p>YO, ______________________________________________________, Notario(a) Público(a) de los del número para ________________________________, matrícula núm. __________________, CERTIFICO Y DOY FE que las firmas que anteceden fueron puestas libre y voluntariamente en mi presencia por las personas indicadas, quienes declararon que son las firmas que acostumbran utilizar en todos sus actos públicos y privados.</p><p>En ________________________________, República Dominicana, a los ______ días del mes de __________________________ del año __________.</p><div className="formal-notary-signature"><span /><strong>NOTARIO(A) PÚBLICO(A)</strong><small>Firma, sello y matrícula</small></div></div>
            <PieDocumento prestamo={prestamo} pagina={`Página 4 de ${totalPaginas}`} />
          </section>

          {paginasCronograma.map((cuotasPagina, indicePagina) => {
            const esUltimaPagina = indicePagina === paginasCronograma.length - 1;
            const numeroPagina = 5 + indicePagina;
            return (
              <section className="legal-document-page legal-annex-page" key={`cronograma-${indicePagina}`}>
                <EncabezadoDocumento prestamo={prestamo} seccion="ANEXO A" />
                <div className="formal-annex-header legal-annex-header"><div><span>ANEXO A {paginasCronograma.length > 1 ? `· ${indicePagina + 1} DE ${paginasCronograma.length}` : ''}</span><h1>CRONOGRAMA DE AMORTIZACIÓN</h1></div><strong>{prestamo.numero}</strong></div>
                <div className="legal-annex-client"><span>Deudor: <strong>{deudor}</strong></span><span>Monto: <strong>{moneda(prestamo.monto)}</strong></span><span>Método: <strong>{prestamo.tipo_amortizacion_nombre || '—'}</strong></span></div>
                {cuotasPagina.length > 0 ? <table className="legal-schedule-table"><thead><tr><th>No.</th><th>Vencimiento</th><th>Capital</th><th>Interés</th><th>Seguro</th><th>Gastos</th><th>Cuota total</th><th>Balance</th></tr></thead><tbody>{cuotasPagina.map((cuota) => <tr key={cuota.id || cuota.numero_cuota}><td>{cuota.numero_cuota}</td><td>{fecha(cuota.fecha_pago)}</td><td>{moneda(cuota.capital)}</td><td>{moneda(cuota.interes)}</td><td>{moneda(cuota.seguro)}</td><td>{moneda(cuota.gasto_cierre)}</td><td><strong>{moneda(cuota.valor_cuota)}</strong></td><td>{moneda(cuota.balance)}</td></tr>)}</tbody>{esUltimaPagina && <tfoot><tr><th colSpan="2">Totales</th><td>{moneda(cuotas.reduce((s, c) => s + Number(c.capital || 0), 0))}</td><td>{moneda(totalIntereses)}</td><td>{moneda(totalSeguro)}</td><td>{moneda(totalGastosFinanciados)}</td><td>{moneda(totalCuotas)}</td><td>{moneda(ultimaCuota?.balance)}</td></tr></tfoot>}</table> : <div className="legal-empty-annex">No hay cuotas programadas para mostrar.</div>}
                {esUltimaPagina ? <div className="legal-annex-receipt"><div><span /><strong>{deudor}</strong><small>Firma del deudor · Fecha</small></div></div> : <p className="legal-annex-continuation">El cronograma continúa en la página siguiente.</p>}
                <PieDocumento prestamo={prestamo} pagina={`Página ${numeroPagina} de ${totalPaginas}`} />
              </section>
            );
          })}
        </article>
      </div>
    </Modal>
  );
};
