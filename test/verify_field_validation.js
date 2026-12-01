import assert from 'node:assert/strict';
import { db, runInTransaction } from '../src/server/db/database.js';
import { documentError, formatDocument, formatPhone, phoneError, fieldError, payloadError } from '../src/shared/fieldValidation.js';

assert.equal(formatDocument('001123456789999', 1), '001-1234567-8');
assert.equal(formatDocument('001-1234567-8', 1), '001-1234567-8');
assert.equal(formatDocument('001-1234567', 1), '001-1234567');
assert.notEqual(documentError('001-1234567-89', 1), '');
assert.notEqual(documentError('abc00112345678', 1), '');
assert.equal(formatPhone('8099840062999'), '809-984-0062');
for (const value of ['809-984-0062', '829-234-5678', '849-555-1234']) assert.equal(phoneError(value), '');
for (const value of ['809984006299', '123-456-7890', '809-084-0062', '809abcdefgh']) assert.notEqual(phoneError(value), '');
assert.notEqual(fieldError('Ana123', 'name'), '');
assert.equal(fieldError("María-José O’Connor", 'name'), '');
assert.notEqual(fieldError('a@@correo.com', 'email'), '');
assert.notEqual(fieldError('-1', 'money'), '');
assert.notEqual(fieldError('1e3', 'money'), '');
assert.notEqual(fieldError('12.001', 'money'), '');
assert.notEqual(fieldError('2.5', 'integer'), '');
assert.notEqual(fieldError('2026-02-30', 'date'), '');
assert.notEqual(fieldError('2999-01-01', 'birthDate'), '');
assert.notEqual(payloadError({ fecha_apertura: '2026-12-01', fecha_primer_pago: '2026-11-01' }), '');

// Escrituras directas, fuera de la API. Cada intento se revierte en su transacción.
for (const sql of [
  "UPDATE clientes SET numero_documento='001-1234567-89' WHERE id=1",
  "UPDATE clientes SET nombres='Ana123' WHERE id=1",
  "UPDATE clientes SET correo='correo-invalido' WHERE id=1",
  "UPDATE clientes SET fecha_nacimiento='2999-01-01' WHERE id=1",
  "UPDATE clientes SET limite_credito=-1 WHERE id=1",
  "UPDATE usuarios SET nombre='Administrador123' WHERE id=1",
  "UPDATE clientes_telefonos SET numero='809-984-006299' WHERE id=(SELECT MIN(id) FROM clientes_telefonos)",
  "UPDATE clientes_referencias SET telefono='1234567890123' WHERE id=(SELECT MIN(id) FROM clientes_referencias)",
  "UPDATE clientes_laborales SET sueldo=-100 WHERE id=(SELECT MIN(id) FROM clientes_laborales)",
  "UPDATE prestamos SET plazo=121 WHERE id=(SELECT MIN(id) FROM prestamos)",
  "UPDATE prestamos SET monto='NaN'::numeric WHERE id=(SELECT MIN(id) FROM prestamos)"
]) {
  await assert.rejects(() => runInTransaction(() => db.exec(sql)), error => error.code === '23514');
}
console.log('[VALIDACIONES] Formato, exceso de dígitos, nombres, correo, importes, fechas y 11 escrituras directas inválidas: OK.');
