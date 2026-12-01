import { documentError, formatDocument, phoneError } from '../../shared/fieldValidation.js';
export function validarDocumento(tipoId, numero) { const error=documentError(numero,tipoId); return error ? {valido:false,error} : {valido:true,formateado:formatDocument(numero,tipoId)}; }
export const formatCedula = digits => digits.length === 11 ? formatDocument(digits,1) : digits;
export const formatRNC = digits => formatDocument(digits,2);
export const validarTelefono = tel => !phoneError(tel);
