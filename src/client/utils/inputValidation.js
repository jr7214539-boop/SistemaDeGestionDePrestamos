const INVALID_NUMBER_KEYS = new Set(['e', 'E', '+', '-']);

/**
 * Conserva letras de cualquier idioma, tildes, espacios y separadores
 * habituales de nombres como O'Connor, María-José o J. Pérez.
 */
export const sanitizePersonName = (value = '') => value
  .replace(/[^\p{L}\p{M}\s.'’-]/gu, '')
  .replace(/^[^\p{L}]+/gu, '')
  .replace(/([.'’-])[.'’-]+/g, '$1')
  .replace(/(\s)[.'’-]+(?=\s|$)/gu, '$1')
  .replace(/\s{2,}/g, ' ');

/** Conserva únicamente dígitos. Útil para teléfonos y códigos numéricos. */
export const sanitizeDigits = (value = '', maxLength = Infinity) => value
  .replace(/\D/g, '')
  .slice(0, maxLength);

/**
 * Formatea teléfonos nacionales como 809-555-0101. Si incluye código de país,
 * conserva el prefijo: 1-809-555-0101. Admite hasta 15 dígitos.
 */
export const formatPhoneNumber = (value = '') => {
  const digits = sanitizeDigits(value, 15);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length <= 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  const countryCode = digits.slice(0, -10);
  const nationalNumber = digits.slice(-10);
  return `${countryCode}-${nationalNumber.slice(0, 3)}-${nationalNumber.slice(3, 6)}-${nationalNumber.slice(6)}`;
};

/** Usuario técnico: letras, números, punto, guion y guion bajo, sin espacios. */
export const sanitizeUsername = (value = '') => value
  .replace(/[^\p{L}\p{M}\d._-]/gu, '');

/** Documentos alfanuméricos (por ejemplo, pasaportes) con guiones permitidos. */
export const sanitizeDocumentId = (value = '', maxLength = 30) => value
  .replace(/[^\p{L}\p{M}\d-]/gu, '')
  .replace(/-+/g, '-')
  .slice(0, maxLength)
  .toUpperCase();

/** Cédulas y RNC durante la captura: únicamente dígitos y guiones. */
export const sanitizeNumericDocumentId = (value = '', maxLength = 20) => value
  .replace(/[^\d-]/g, '')
  .replace(/-+/g, '-')
  .slice(0, maxLength);

/**
 * type="number" todavía permite e, + y - en varios navegadores. Esta
 * protección evita esas teclas en importes que solo admiten valores positivos.
 */
export const preventInvalidPositiveNumberKey = (event) => {
  if (INVALID_NUMBER_KEYS.has(event.key)) event.preventDefault();
};
