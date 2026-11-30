/**
 * Validaciones y formateo de datos para el sistema de préstamos
 */

/**
 * Valida la estructura de un número de documento según su tipo
 * Tipos:
 * 1 = Cédula: 000-0000000-0 (11 dígitos numéricos)
 * 2 = RNC: 0-00-00000-0 o 9 a 11 dígitos
 * 3 = Pasaporte: Alfanumérico de 6 a 12 caracteres
 */
export function validarDocumento(tipoId, numero) {
  if (!numero || typeof numero !== 'string') {
    return { valido: false, error: 'El número de documento es obligatorio.' };
  }

  const cleanNum = numero.trim();
  const digitsOnly = cleanNum.replace(/\D/g, '');

  const id = Number(tipoId);
  if (id === 1) { // Cédula
    // Formato estándar dominicano: 000-0000000-0 (11 dígitos)
    const cedulaRegex = /^\d{3}-\d{7}-\d{1}$/;
    if (!cedulaRegex.test(cleanNum) && digitsOnly.length !== 11) {
      return { valido: false, error: 'La Cédula debe cumplir el formato 000-0000000-0 (11 dígitos).' };
    }
    return { 
      valido: true, 
      formateado: formatCedula(digitsOnly)
    };
  } else if (id === 2) { // RNC
    // Formato RNC: 9 u 11 dígitos (ej. 1-01-87654-2 o 9 dígitos seguidos)
    if (digitsOnly.length !== 9 && digitsOnly.length !== 11) {
      return { valido: false, error: 'El RNC debe tener 9 u 11 dígitos numéricos.' };
    }
    return { 
      valido: true, 
      formateado: formatRNC(digitsOnly)
    };
  } else if (id === 3) { // Pasaporte
    const passportRegex = /^(?=.*[A-Za-z0-9])[A-Za-z0-9-]{6,30}$/;
    if (!passportRegex.test(cleanNum.replace(/\s/g, ''))) {
      return { valido: false, error: 'El Pasaporte debe tener entre 6 y 30 caracteres; se permiten letras, números y guiones.' };
    }
    return { 
      valido: true, 
      formateado: cleanNum.toUpperCase().replace(/-+/g, '-')
    };
  }

  return { valido: true, formateado: cleanNum };
}

export function formatCedula(digits) {
  if (digits.length !== 11) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3, 10)}-${digits.slice(10, 11)}`;
}

export function formatRNC(digits) {
  if (digits.length === 9) {
    return `${digits.slice(0, 1)}-${digits.slice(1, 3)}-${digits.slice(3, 8)}-${digits.slice(8, 9)}`;
  }
  return digits;
}

/**
 * Valida un teléfono en formato dominicano/internacional
 */
export function validarTelefono(tel) {
  if (!tel) return false;
  const digits = tel.replace(/\D/g, '');
  return digits.length >= 10;
}
