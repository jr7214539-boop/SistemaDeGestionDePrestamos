import { clientErrors } from '../../shared/fieldValidation.js';
import { db, runInTransaction } from '../db/database.js';
import { validarDocumento, validarTelefono } from '../utils/validators.js';

export const clienteService = {
  /**
   * Obtiene todos los clientes (con filtros opcionales de búsqueda y estado)
   */
  async getAll({ search = '', estado = '', limit = 100 } = {}) {
    let query = `
      SELECT c.*, 
             CASE WHEN c.tipo_documento_id = 1 THEN CASE c.nacionalidad_id
               WHEN 1 THEN 'Cédula dominicana' WHEN 2 THEN 'DNI español'
               WHEN 3 THEN 'ID estatal / licencia' WHEN 4 THEN 'Cédula venezolana'
               WHEN 5 THEN 'Cédula colombiana' ELSE 'Documento nacional' END
               ELSE td.nombre END as tipo_documento_nombre,
             n.nombre as nacionalidad_nombre,
             g.nombres as garante_nombres,
             g.apellidos as garante_apellidos,
             g.numero_documento as garante_documento,
             (SELECT numero FROM clientes_telefonos WHERE cliente_id = c.id AND principal = 1 LIMIT 1) as telefono_principal,
             (SELECT COUNT(*) FROM prestamos WHERE cliente_id = c.id AND estado = 'Activo') as prestamos_activos,
             (SELECT COALESCE(SUM(capital_pendiente), 0) FROM prestamos WHERE cliente_id = c.id AND estado = 'Activo') as deuda_actual
      FROM clientes c
      JOIN tipos_documento td ON c.tipo_documento_id = td.id
      JOIN nacionalidades n ON c.nacionalidad_id = n.id
      LEFT JOIN clientes g ON c.id_garante = g.id
      WHERE 1=1
    `;
    const params = [];

    if (search.trim()) {
      const term = `%${search.trim()}%`;
      query += ` AND (c.numero_documento LIKE ? OR c.nombres LIKE ? OR c.apellidos LIKE ? OR c.correo LIKE ?)`;
      params.push(term, term, term, term);
    }

    if (estado) {
      query += ` AND c.estado = ?`;
      params.push(estado);
    }

    query += ` ORDER BY c.id DESC LIMIT ?`;
    params.push(limit);

    return await db.prepare(query).all(...params);
  },

  /**
   * Obtiene un cliente por su ID con todas sus relaciones
   */
  async getById(id, { includeGarante = true } = {}) {
    const cliente = await db.prepare(`
      SELECT c.*, 
             CASE WHEN c.tipo_documento_id = 1 THEN CASE c.nacionalidad_id
               WHEN 1 THEN 'Cédula dominicana' WHEN 2 THEN 'DNI español'
               WHEN 3 THEN 'ID estatal / licencia' WHEN 4 THEN 'Cédula venezolana'
               WHEN 5 THEN 'Cédula colombiana' ELSE 'Documento nacional' END
               ELSE td.nombre END as tipo_documento_nombre,
             n.nombre as nacionalidad_nombre
      FROM clientes c
      JOIN tipos_documento td ON c.tipo_documento_id = td.id
      JOIN nacionalidades n ON c.nacionalidad_id = n.id
      WHERE c.id = ?
    `).get(id);

    if (!cliente) return null;

    // Calcular disponible crediticio
    const deuda = await db.prepare(`
      SELECT COALESCE(SUM(capital_pendiente), 0) as total_deuda
      FROM prestamos 
      WHERE cliente_id = ? AND estado = 'Activo'
    `).get(id);

    cliente.credito_utilizado = deuda ? deuda.total_deuda : 0;
    cliente.credito_disponible = Math.max(0, cliente.limite_credito - cliente.credito_utilizado);

    // Relaciones
    cliente.telefonos = await db.prepare('SELECT * FROM clientes_telefonos WHERE cliente_id = ?').all(id);
    cliente.familiares = await db.prepare('SELECT * FROM clientes_familiares WHERE cliente_id = ?').all(id);
    cliente.laborales = await db.prepare('SELECT * FROM clientes_laborales WHERE cliente_id = ?').get(id) || null;
    cliente.referencias = await db.prepare('SELECT * FROM clientes_referencias WHERE cliente_id = ?').all(id);

    // Garante actual si tiene
    if (cliente.id_garante && includeGarante) {
      cliente.garante = await this.getById(cliente.id_garante, { includeGarante: false });
    } else {
      cliente.garante = null;
    }

    return cliente;
  },

  /**
   * Búsqueda por número de documento (para búsqueda en tiempo real e inversa)
   */
  async findByDocumento(numeroDocumento) {
    if (!numeroDocumento) return null;
    const cleanDoc = numeroDocumento.trim();

    // Búsqueda directa o por dígitos
    const row = await db.prepare(`
      SELECT id FROM clientes WHERE numero_documento = ? OR REPLACE(REPLACE(numero_documento, '-', ''), ' ', '') = ?
    `).get(cleanDoc, cleanDoc.replace(/\D/g, ''));

    if (!row) return null;
    return await this.getById(row.id);
  },

  /**
   * Guarda o actualiza un cliente con todas sus sub-entidades de manera atómica
   */
  async save(data, usuario = 'admin') {
    const errors = clientErrors(data);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    return runInTransaction(async () => {
      const tieneLatitud = data.latitud !== null && data.latitud !== undefined && data.latitud !== '';
      const tieneLongitud = data.longitud !== null && data.longitud !== undefined && data.longitud !== '';
      if (tieneLatitud !== tieneLongitud) {
        throw new Error('La geolocalización debe incluir latitud y longitud.');
      }

      const latitud = tieneLatitud ? Number(data.latitud) : null;
      const longitud = tieneLongitud ? Number(data.longitud) : null;
      const precisionRecibida = data.precision_ubicacion;
      const esEtiquetaVisual = typeof precisionRecibida === 'string'
        && ['manual', 'direccion', 'calle', 'sector', 'guardada'].includes(precisionRecibida.toLocaleLowerCase('es'));
      const precisionUbicacion = precisionRecibida !== null
        && precisionRecibida !== undefined
        && precisionRecibida !== ''
        && !esEtiquetaVisual
        ? Number(precisionRecibida)
        : null;

      if (tieneLatitud && (!Number.isFinite(latitud) || latitud < -90 || latitud > 90)) {
        throw new Error('La latitud debe estar entre -90 y 90.');
      }
      if (tieneLongitud && (!Number.isFinite(longitud) || longitud < -180 || longitud > 180)) {
        throw new Error('La longitud debe estar entre -180 y 180.');
      }
      if (precisionUbicacion !== null && (!Number.isFinite(precisionUbicacion) || precisionUbicacion < 0)) {
        throw new Error('La precisión de la ubicación no es válida.');
      }

      // 1. Validar documento
      const validDoc = validarDocumento(data.tipo_documento_id, data.numero_documento, data.nacionalidad_id);
      if (!validDoc.valido) {
        throw new Error(validDoc.error);
      }
      const numDoc = validDoc.formateado;

      const telefonos = Array.isArray(data.telefonos)
        ? data.telefonos.filter((telefono) => typeof telefono?.numero === 'string' && telefono.numero.trim())
        : [];
      if (telefonos.length === 0) {
        throw new Error('Debe registrar al menos un teléfono de contacto.');
      }
      telefonos.forEach((telefono) => {
        if (!validarTelefono(telefono.numero)) {
          throw new Error('Cada teléfono debe contener al menos 10 dígitos.');
        }
        if (!['celular', 'casa', 'trabajo'].includes(telefono.tipo || 'celular')) {
          throw new Error('El tipo de teléfono no es válido.');
        }
      });

      const referencias = Array.isArray(data.referencias) ? data.referencias : [];
      referencias.forEach((referencia) => {
        const nombre = typeof referencia?.nombre === 'string' ? referencia.nombre.trim() : '';
        const telefono = typeof referencia?.telefono === 'string' ? referencia.telefono.trim() : '';
        if ((nombre || telefono) && (!nombre || !telefono)) {
          throw new Error('Cada referencia debe incluir nombre y teléfono.');
        }
        if (telefono && !validarTelefono(telefono)) {
          throw new Error('Cada teléfono de referencia debe contener al menos 10 dígitos.');
        }
      });

      // 2. Verificar unicidad de documento si es nuevo o si cambió
      const existing = await db.prepare('SELECT id FROM clientes WHERE numero_documento = ?').get(numDoc);
      if (existing && (!data.id || existing.id !== Number(data.id))) {
        throw new Error(`Ya existe un cliente o garante registrado con el documento ${numDoc}.`);
      }

      // 3. Validar garante
      let garanteId = data.id_garante ? Number(data.id_garante) : null;
      if (garanteId) {
        const garante = await db.prepare('SELECT id, estado FROM clientes WHERE id = ?').get(garanteId);
        if (!garante || garante.estado !== 'Activo') throw new Error('Seleccione un garante activo y existente.');
      }
      if (data.garante_datos && !garanteId) {
        // Si se enviaron datos completos de un nuevo garante
        const gDoc = validarDocumento(data.garante_datos.tipo_documento_id, data.garante_datos.numero_documento);
        if (!gDoc.valido) {
          throw new Error(`Documento del garante inválido: ${gDoc.error}`);
        }
        if (gDoc.formateado === numDoc) {
          throw new Error('El garante no puede tener el mismo documento del cliente.');
        }

        const existingGarante = await db.prepare('SELECT id FROM clientes WHERE numero_documento = ?').get(gDoc.formateado);
        if (existingGarante) {
          garanteId = existingGarante.id;
        } else {
          // Crear al garante como registro de cliente/persona
          const insertGarante = await db.prepare(`
            INSERT INTO clientes (
              tipo_documento_id, numero_documento, nombres, apellidos, nacionalidad_id,
              fecha_nacimiento, estado_civil, correo, direccion, referencia_direccion,
              limite_credito, clasificacion, estado, usuario_creacion
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Activo', ?)
          `);
          const resG = await insertGarante.run(
            data.garante_datos.tipo_documento_id || 1,
            gDoc.formateado,
            data.garante_datos.nombres,
            data.garante_datos.apellidos,
            data.garante_datos.nacionalidad_id || 1,
            data.garante_datos.fecha_nacimiento || '1990-01-01',
            data.garante_datos.estado_civil || 'Soltero',
            data.garante_datos.correo || null,
            data.garante_datos.direccion || 'Dirección registrada por garante',
            data.garante_datos.referencia_direccion || '',
            data.garante_datos.limite_credito || 50000,
            data.garante_datos.clasificacion || 'Bueno',
            usuario
          );
          garanteId = Number(resG.lastInsertRowid);

          // Si el garante trajo teléfono
          if (data.garante_datos.telefono) {
            await db.prepare(`
              INSERT INTO clientes_telefonos (cliente_id, tipo, numero, principal)
              VALUES (?, 'celular', ?, 1)
            `).run(garanteId, data.garante_datos.telefono);
          }
        }
      }

      if (data.id && garanteId && Number(data.id) === garanteId) {
        throw new Error('Un cliente no puede ser su propio garante.');
      }

      let clienteId = data.id ? Number(data.id) : null;

      if (!clienteId) {
        // INSERT
        const insertStmt = await db.prepare(`
          INSERT INTO clientes (
            tipo_documento_id, numero_documento, nombres, apellidos, nacionalidad_id,
            fecha_nacimiento, estado_civil, correo, direccion, referencia_direccion,
            latitud, longitud, precision_ubicacion, fecha_ubicacion,
            limite_credito, clasificacion, id_garante, estado, usuario_creacion
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = await insertStmt.run(
          data.tipo_documento_id,
          numDoc,
          data.nombres.trim(),
          data.apellidos.trim(),
          data.nacionalidad_id,
          data.fecha_nacimiento,
          data.estado_civil,
          data.correo ? data.correo.trim() : null,
          data.direccion.trim(),
          data.referencia_direccion ? data.referencia_direccion.trim() : null,
          latitud,
          longitud,
          precisionUbicacion,
          tieneLatitud ? (data.fecha_ubicacion || new Date().toISOString()) : null,
          Number(data.limite_credito) || 0,
          data.clasificacion || 'Bueno',
          garanteId,
          data.estado || 'Activo',
          usuario
        );
        clienteId = Number(result.lastInsertRowid);
      } else {
        // UPDATE
        const updateStmt = db.prepare(`
          UPDATE clientes SET
            tipo_documento_id = ?,
            numero_documento = ?,
            nombres = ?,
            apellidos = ?,
            nacionalidad_id = ?,
            fecha_nacimiento = ?,
            estado_civil = ?,
            correo = ?,
            direccion = ?,
            referencia_direccion = ?,
            latitud = ?,
            longitud = ?,
            precision_ubicacion = ?,
            fecha_ubicacion = ?,
            limite_credito = ?,
            clasificacion = ?,
            id_garante = ?,
            estado = ?
          WHERE id = ?
        `);

        await updateStmt.run(
          data.tipo_documento_id,
          numDoc,
          data.nombres.trim(),
          data.apellidos.trim(),
          data.nacionalidad_id,
          data.fecha_nacimiento,
          data.estado_civil,
          data.correo ? data.correo.trim() : null,
          data.direccion.trim(),
          data.referencia_direccion ? data.referencia_direccion.trim() : null,
          latitud,
          longitud,
          precisionUbicacion,
          tieneLatitud ? (data.fecha_ubicacion || new Date().toISOString()) : null,
          Number(data.limite_credito) || 0,
          data.clasificacion || 'Bueno',
          garanteId,
          data.estado || 'Activo',
          clienteId
        );
      }

      // Reemplazar la relación anterior también cuando se quite el garante.
      await db.prepare('DELETE FROM clientes_garantes WHERE cliente_id = ?').run(clienteId);
      if (garanteId) {
        await db.prepare(`
          INSERT INTO clientes_garantes (cliente_id, garante_id)
          VALUES (?, ?)
        `).run(clienteId, garanteId);
      }

      // Guardar Teléfonos
      if (Array.isArray(data.telefonos)) {
        await db.prepare('DELETE FROM clientes_telefonos WHERE cliente_id = ?').run(clienteId);
        const insertTel = await db.prepare(`
          INSERT INTO clientes_telefonos (cliente_id, tipo, numero, principal)
          VALUES (?, ?, ?, ?)
        `);
        const principalMarcado = data.telefonos.findIndex((tel) => Number(tel?.principal) === 1 || tel?.principal === true);
        const primerTelefonoRegistrado = data.telefonos.findIndex((tel) => typeof tel?.numero === 'string' && tel.numero.trim());
        const indicePrincipal = principalMarcado >= 0 ? principalMarcado : primerTelefonoRegistrado;
        for (const [idx, tel] of data.telefonos.entries()) {
          if (tel.numero && tel.numero.trim()) {
            await insertTel.run(
              clienteId,
              tel.tipo || 'celular',
              tel.numero.trim(),
              idx === indicePrincipal ? 1 : 0
            );
          }
        }
      }

      // Guardar Datos Laborales
      if (data.laborales !== undefined) {
        await db.prepare('DELETE FROM clientes_laborales WHERE cliente_id = ?').run(clienteId);
        if (typeof data.laborales?.empresa === 'string' && data.laborales.empresa.trim()) {
          await db.prepare(`
          INSERT INTO clientes_laborales (
            cliente_id, empresa, cargo_ocupacion, tiempo_laborando, sueldo, telefono_empresa, direccion_empresa
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(
            clienteId,
            data.laborales.empresa.trim(),
            data.laborales.cargo_ocupacion ? data.laborales.cargo_ocupacion.trim() : '',
            data.laborales.tiempo_laborando ? data.laborales.tiempo_laborando.trim() : '',
            Number(data.laborales.sueldo) || 0,
            data.laborales.telefono_empresa ? data.laborales.telefono_empresa.trim() : '',
            data.laborales.direccion_empresa ? data.laborales.direccion_empresa.trim() : ''
          );
        }
      }

      // Guardar Referencias Personales (3 referencias)
      if (Array.isArray(data.referencias)) {
        await db.prepare('DELETE FROM clientes_referencias WHERE cliente_id = ?').run(clienteId);
        const insertRef = await db.prepare(`
          INSERT INTO clientes_referencias (cliente_id, nombre, telefono)
          VALUES (?, ?, ?)
        `);
        for (const ref of data.referencias) {
          if (ref.nombre && ref.nombre.trim()) {
            await insertRef.run(clienteId, ref.nombre.trim(), ref.telefono ? ref.telefono.trim() : '');
          }
        }
      }

      // Guardar Familiares
      if (Array.isArray(data.familiares)) {
        await db.prepare('DELETE FROM clientes_familiares WHERE cliente_id = ?').run(clienteId);
        const insertFam = await db.prepare(`
          INSERT INTO clientes_familiares (cliente_id, tipo, nombre, parentesco, telefono, direccion)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        for (const fam of data.familiares) {
          if (fam.nombre && fam.nombre.trim()) {
            await insertFam.run(
              clienteId,
              fam.tipo || 'cercano',
              fam.nombre.trim(),
              fam.parentesco ? fam.parentesco.trim() : '',
              fam.telefono ? fam.telefono.trim() : '',
              fam.direccion ? fam.direccion.trim() : ''
            );
          }
        }
      }

      return await this.getById(clienteId);
    });
  },

  /**
   * Cambia el estado de un cliente (Inactivación lógica - Nunca se elimina)
   */
  async setEstado(id, estado) {
    if (!['Activo', 'Inactivo'].includes(estado)) {
      throw new Error('Estado inválido.');
    }
    await db.prepare('UPDATE clientes SET estado = ? WHERE id = ?').run(estado, id);
    return { success: true, id, estado };
  }
};
