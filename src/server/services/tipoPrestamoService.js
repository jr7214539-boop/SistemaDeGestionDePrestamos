import { db } from '../db/database.js';

export const tipoPrestamoService = {
  async getAll({ includeInactive = false } = {}) {
    let sql = 'SELECT * FROM tipos_prestamo';
    if (!includeInactive) {
      sql += " WHERE estado = 'Activo'";
    }
    sql += ' ORDER BY id ASC';
    return await db.prepare(sql).all();
  },

  async getById(id) {
    return await db.prepare('SELECT * FROM tipos_prestamo WHERE id = ?').get(id);
  },

  async create({ nombre, descripcion, estado = 'Activo', usuario = 'admin' }) {
    if (!nombre || !nombre.trim()) {
      throw new Error('El nombre del tipo de préstamo es obligatorio.');
    }
    const cleanNombre = nombre.trim();
    const existing = await db.prepare('SELECT id FROM tipos_prestamo WHERE LOWER(nombre) = LOWER(?)').get(cleanNombre);
    if (existing) {
      throw new Error(`Ya existe un tipo de préstamo llamado "${cleanNombre}".`);
    }

    const stmt = await db.prepare(`
      INSERT INTO tipos_prestamo (nombre, descripcion, estado, usuario_creacion)
      VALUES (?, ?, ?, ?)
    `);
    const res = await stmt.run(cleanNombre, descripcion ? descripcion.trim() : null, estado, usuario);
    return await this.getById(res.lastInsertRowid);
  },

  async update(id, { nombre, descripcion, estado }) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error('Tipo de préstamo no encontrado.');
    }

    if (nombre && nombre.trim()) {
      const dup = await db.prepare('SELECT id FROM tipos_prestamo WHERE LOWER(nombre) = LOWER(?) AND id != ?').get(nombre.trim(), id);
      if (dup) {
        throw new Error(`Ya existe otro tipo de préstamo llamado "${nombre.trim()}".`);
      }
    }

    const stmt = await db.prepare(`
      UPDATE tipos_prestamo SET
        nombre = COALESCE(?, nombre),
        descripcion = COALESCE(?, descripcion),
        estado = COALESCE(?, estado)
      WHERE id = ?
    `);

    await stmt.run(nombre ? nombre.trim() : null, descripcion !== undefined ? descripcion : null, estado || null, id);
    return await this.getById(id);
  },

  async setEstado(id, estado) {
    if (!['Activo', 'Inactivo'].includes(estado)) {
      throw new Error('Estado inválido.');
    }
    await db.prepare('UPDATE tipos_prestamo SET estado = ? WHERE id = ?').run(estado, id);
    return { success: true, id, estado };
  }
};
