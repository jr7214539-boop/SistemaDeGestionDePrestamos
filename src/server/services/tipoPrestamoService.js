import { db } from '../db/database.js';

export const tipoPrestamoService = {
  getAll({ includeInactive = false } = {}) {
    let sql = 'SELECT * FROM tipos_prestamo';
    if (!includeInactive) {
      sql += " WHERE estado = 'Activo'";
    }
    sql += ' ORDER BY id ASC';
    return db.prepare(sql).all();
  },

  getById(id) {
    return db.prepare('SELECT * FROM tipos_prestamo WHERE id = ?').get(id);
  },

  create({ nombre, descripcion, estado = 'Activo', usuario = 'admin' }) {
    if (!nombre || !nombre.trim()) {
      throw new Error('El nombre del tipo de préstamo es obligatorio.');
    }
    const cleanNombre = nombre.trim();
    const existing = db.prepare('SELECT id FROM tipos_prestamo WHERE LOWER(nombre) = LOWER(?)').get(cleanNombre);
    if (existing) {
      throw new Error(`Ya existe un tipo de préstamo llamado "${cleanNombre}".`);
    }

    const stmt = db.prepare(`
      INSERT INTO tipos_prestamo (nombre, descripcion, estado, usuario_creacion)
      VALUES (?, ?, ?, ?)
    `);
    const res = stmt.run(cleanNombre, descripcion ? descripcion.trim() : null, estado, usuario);
    return this.getById(res.lastInsertRowid);
  },

  update(id, { nombre, descripcion, estado }) {
    const existing = this.getById(id);
    if (!existing) {
      throw new Error('Tipo de préstamo no encontrado.');
    }

    if (nombre && nombre.trim()) {
      const dup = db.prepare('SELECT id FROM tipos_prestamo WHERE LOWER(nombre) = LOWER(?) AND id != ?').get(nombre.trim(), id);
      if (dup) {
        throw new Error(`Ya existe otro tipo de préstamo llamado "${nombre.trim()}".`);
      }
    }

    const stmt = db.prepare(`
      UPDATE tipos_prestamo SET
        nombre = COALESCE(?, nombre),
        descripcion = COALESCE(?, descripcion),
        estado = COALESCE(?, estado)
      WHERE id = ?
    `);

    stmt.run(nombre ? nombre.trim() : null, descripcion !== undefined ? descripcion : null, estado || null, id);
    return this.getById(id);
  },

  setEstado(id, estado) {
    if (!['Activo', 'Inactivo'].includes(estado)) {
      throw new Error('Estado inválido.');
    }
    db.prepare('UPDATE tipos_prestamo SET estado = ? WHERE id = ?').run(estado, id);
    return { success: true, id, estado };
  }
};
