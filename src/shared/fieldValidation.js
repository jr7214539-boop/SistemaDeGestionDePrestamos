// Reglas compartidas por los formularios y la API. No consultan el padrón JCE/DGII.
export const digits = value => String(value ?? '').replace(/\D/g, '');
export const todayISO = (value = new Date()) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'America/Santo_Domingo' });
export function documentProfile(type = 1, nationalityId = 1) {
  if (Number(type) !== 1) return Number(type) === 3 ? 'passport' : Number(type) === 2 ? 'rnc' : 'unknown';
  return ({ 1: 'dominican-id', 2: 'spanish-dni', 3: 'us-state-id', 4: 'venezuelan-id', 5: 'colombian-id' })[Number(nationalityId)] || 'dominican-id';
}

export function formatDocument(value, type = 1, nationalityId = 1) {
  const id = Number(type);
  if (id === 3) return String(value).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 30).toUpperCase();
  const profile = documentProfile(id, nationalityId);
  if (profile === 'spanish-dni') return String(value).replace(/[^a-zA-Z0-9]/g, '').slice(0, 9).toUpperCase();
  if (profile === 'us-state-id') return String(value).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 30).toUpperCase();
  if (profile === 'venezuelan-id') {
    const number = digits(value).slice(0, 9);
    return number ? `V-${number}` : '';
  }
  if (profile === 'colombian-id') return digits(value).slice(0, 10);
  const number = digits(value).slice(0, 11);
  const groups = id === 2 && number.length <= 9 ? [1, 2, 5, 1] : [3, 7, 1];
  let offset = 0;
  return groups.map(length => { const part = number.slice(offset, offset + length); offset += length; return part; }).filter(Boolean).join('-');
}
export function documentError(value, type, nationalityId = 1) {
  const text = String(value ?? '').trim();
  if (!text) return 'Ingrese el número de documento.';
  const id = Number(type);
  if (id === 3) return /^[A-Za-z0-9][A-Za-z0-9-]{5,29}$/.test(text) ? '' : 'Pasaporte: entre 6 y 30 letras o números; solo se admite el guion como separador.';
  const profile = documentProfile(id, nationalityId);
  if (id === 1 && profile === 'spanish-dni') {
    const match = /^(\d{8})([A-Z])$/.exec(text.toUpperCase());
    if (!match) return 'DNI español: escriba 8 números y una letra, por ejemplo 12345678Z.';
    const control = 'TRWAGMYFPDXBNJZSQVHLCKE'[Number(match[1]) % 23];
    return match[2] === control ? '' : 'La letra de control del DNI no corresponde al número.';
  }
  if (id === 1 && profile === 'us-state-id') {
    return /^[A-Za-z0-9][A-Za-z0-9-]{3,29}$/.test(text) ? '' : 'ID estatal o licencia: ingrese entre 4 y 30 letras o números tal como aparece en el documento.';
  }
  if (id === 1 && profile === 'venezuelan-id') {
    return /^V-?\d{6,9}$/i.test(text) ? '' : 'Cédula venezolana: use V seguida de 6 a 9 números, por ejemplo V-34586317.';
  }
  if (id === 1 && profile === 'colombian-id') {
    return /^\d{6,10}$/.test(text) ? '' : 'Cédula colombiana: ingrese entre 6 y 10 números, sin separadores.';
  }
  const valid = id === 1 ? /^(\d{11}|\d{3}-\d{7}-\d)$/ : /^(\d{9}|\d-\d{2}-\d{5}-\d|\d{11}|\d{3}-\d{7}-\d)$/;
  if (![1, 2].includes(id)) return 'Seleccione un tipo de documento válido.';
  if (!valid.test(text)) return id === 1 ? 'La cédula debe tener 11 dígitos: 000-0000000-0.' : 'RNC: 9 dígitos; para personas físicas, la cédula de 11 dígitos.';
  if (/^(\d)\1+$/.test(digits(text))) return 'El documento no puede estar formado por un solo dígito repetido.';
  return '';
}
export function phoneError(value) {
  return /^(809|829|849)-?[2-9]\d{2}-?\d{4}$/.test(String(value ?? '').trim())
    ? '' : 'Teléfono inválido: use 10 dígitos, código 809, 829 o 849 y formato 809-984-0062.';
}
export function formatPhone(value) {
  const number = digits(value).slice(0, 10);
  return [number.slice(0, 3), number.slice(3, 6), number.slice(6, 10)].filter(Boolean).join('-');
}
export function fieldError(value, rule = 'text', { required = false, min, max, minLength, maxLength, documentType, documentNationality } = {}) {
  const text = String(value ?? '').trim();
  if (!text) return required ? 'Este campo es obligatorio.' : '';
  if (rule === 'document') return documentError(text, documentType, documentNationality);
  if (rule === 'phone') return phoneError(text);
  if (rule === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Ingrese un correo válido, por ejemplo nombre@dominio.com.';
  if (rule === 'name' && !/^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u.test(text)) return 'Solo se admiten letras, espacios, tildes, apóstrofos, puntos y guiones.';
  if (rule === 'username' && !/^[\p{L}\p{M}\d._-]+$/u.test(text)) return 'El usuario admite letras, números, punto, guion y guion bajo, sin espacios.';
  if (rule === 'newPassword' && (text.length < 10 || !/[a-z]/.test(text) || !/[A-Z]/.test(text) || !/\d/.test(text))) {
    return 'Use 10 caracteres o más e incluya mayúscula, minúscula y número.';
  }
  if (['money', 'number', 'integer', 'percent'].includes(rule)) {
    const number = Number(text);
    if (!/^\d+(\.\d+)?$/.test(text) || !Number.isFinite(number)) return 'Ingrese un número válido, sin signos negativos ni notación exponencial.';
    if (rule === 'integer' && !Number.isInteger(number)) return 'Ingrese una cantidad entera.';
    if (rule === 'money' && (text.split('.')[1]?.length || 0) > 2) return 'Los importes admiten como máximo dos decimales.';
    const lower = min === undefined ? 0 : Number(min);
    const upper = max === undefined ? (rule === 'percent' ? 100 : 999999999999.99) : Number(max);
    if (number < lower) return `El valor mínimo permitido es ${lower}.`;
    if (number > upper) return `El valor máximo permitido es ${upper}.`;
  }
  if (rule === 'date' || rule === 'birthDate') {
    const date = new Date(text + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== text || Number(text.slice(0, 4)) < 1900) return 'Ingrese una fecha válida desde el año 1900.';
    if (rule === 'birthDate' && text > todayISO()) return 'La fecha de nacimiento no puede ser futura.';
    if (min && text < min) return `La fecha debe ser igual o posterior a ${min}.`;
    if (max && text > max) return `La fecha debe ser igual o anterior a ${max}.`;
  }
  if (minLength && text.length < Number(minLength)) return `Ingrese al menos ${minLength} caracteres.`;
  if (maxLength && text.length > Number(maxLength)) return `Se permiten como máximo ${maxLength} caracteres.`;
  return '';
}

export function clientErrors(data) {
  const errors = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { datos: 'Los datos del cliente no son válidos.' };
  for (const key of ['telefonos', 'referencias', 'familiares']) {
    if (data[key] !== undefined && (!Array.isArray(data[key]) || data[key].some(item => !item || typeof item !== 'object' || Array.isArray(item)))) return { [key]: 'La lista de datos no tiene un formato válido.' };
  }
  const add = (path, value, rule, options) => { const error = fieldError(value, rule, options); if (error) errors[path] = error; };
  add('numero_documento', data.numero_documento, 'document', { required: true, documentType: data.tipo_documento_id, documentNationality: data.nacionalidad_id });
  for (const key of ['nombres', 'apellidos']) add(key, data[key], 'name', { required: true, maxLength: 100 });
  add('fecha_nacimiento', data.fecha_nacimiento, 'birthDate', { required: true });
  add('direccion', data.direccion, 'text', { required: true, maxLength: 1000 });
  add('correo', data.correo, 'email', { maxLength: 254 });
  add('limite_credito', data.limite_credito, 'money', { required: true });
  if (!Array.isArray(data.telefonos) || !data.telefonos.length) errors.telefonos = 'Ingrese al menos un teléfono.';
  data.telefonos?.forEach((item, index) => add(`telefonos.${index}.numero`, item.numero, 'phone', { required: true }));
  const guarantor = data.garante_datos;
  if (!data.id_garante) {
    if (!guarantor) errors.garante_datos = 'Ingrese el garante.';
    else {
      add('garante_datos.numero_documento', guarantor.numero_documento, 'document', { required: true, documentType: guarantor.tipo_documento_id });
      for (const key of ['nombres', 'apellidos']) add(`garante_datos.${key}`, guarantor[key], 'name', { required: true, maxLength: 100 });
      add('garante_datos.telefono', guarantor.telefono, 'phone', { required: true });
      add('garante_datos.correo', guarantor.correo, 'email', { maxLength: 254 });
      add('garante_datos.direccion', guarantor.direccion, 'text', { required: true, maxLength: 1000 });
      if (digits(guarantor.numero_documento) === digits(data.numero_documento)) errors['garante_datos.numero_documento'] = 'El cliente no puede ser su propio garante.';
    }
  }
  if (!Array.isArray(data.referencias) || data.referencias.length < 3) errors.referencias = 'Ingrese tres referencias completas.';
  data.referencias?.forEach((item, index) => {
    add(`referencias.${index}.nombre`, item.nombre, 'name', { required: true, maxLength: 100 });
    add(`referencias.${index}.telefono`, item.telefono, 'phone', { required: true });
  });
  data.familiares?.forEach((item, index) => {
    if (![item.nombre, item.parentesco, item.telefono, item.direccion].some(value => String(value || '').trim())) return;
    add(`familiares.${index}.nombre`, item.nombre, 'name', { required: true, maxLength: 100 });
    add(`familiares.${index}.parentesco`, item.parentesco, 'text', { required: true, maxLength: 100 });
    add(`familiares.${index}.telefono`, item.telefono, 'phone', { required: true });
  });
  const work = data.laborales;
  if (work && Object.values(work).some(value => value !== '' && value != null)) {
    for (const key of ['empresa', 'cargo_ocupacion', 'tiempo_laborando']) add(`laborales.${key}`, work[key], 'text', { required: true, maxLength: 200 });
    add('laborales.sueldo', work.sueldo, 'money', { required: true });
    add('laborales.telefono_empresa', work.telefono_empresa, 'phone');
  }
  return errors;
}

export function payloadError(payload, path = '', depth = 0) {
  if (!payload || typeof payload !== 'object') return '';
  if (depth > 8) return 'La estructura enviada es demasiado profunda.';
  if (Array.isArray(payload) && payload.length > 100) return 'Se permiten como máximo 100 elementos por lista.';
  for (const [key, value] of Object.entries(payload)) {
    if (key === 'foto' || key === 'pdf_base64') continue; // Archivos: sus rutas validan formato y tamaño binario.
    if (value && typeof value === 'object') { const nested = payloadError(value, path + key + '.', depth + 1); if (nested) return nested; continue; }
    let rule = 'text'; let options = { maxLength: 5000 };
    if (['nombre', 'nombres', 'apellidos'].includes(key)) { rule = 'name'; options.maxLength = 100; }
    if (key === 'correo' || key === 'email') { rule = 'email'; options.maxLength = 254; }
    if (key.includes('telefono') && value) rule = 'phone';
    if (key === 'plazo') { rule = 'integer'; options = { required: true, min: 1, max: 120 }; }
    if (['monto', 'monto_recibido', 'sueldo', 'limite_credito', 'seguro_monto', 'gasto_cierre', 'valor_mora', 'tasa'].includes(key)) {
      rule = key === 'tasa' || (key === 'valor_mora' && payload.tipo_mora === 'porcentaje') ? 'percent' : 'money';
      options = { min: ['monto', 'monto_recibido'].includes(key) ? 0.01 : 0 };
    }
    if (['fecha', 'fecha_apertura', 'fecha_primer_pago', 'fecha_nacimiento'].includes(key)) rule = key === 'fecha_nacimiento' ? 'birthDate' : 'date';
    const error = fieldError(value, rule, options);
    if (error) return `${path}${key}: ${error}`;
  }
  if (payload.fecha_apertura && payload.fecha_primer_pago && payload.fecha_primer_pago < payload.fecha_apertura) return 'El primer pago no puede ser anterior a la apertura.';
  return '';
}
