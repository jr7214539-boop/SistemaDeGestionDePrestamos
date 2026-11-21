import crypto from 'node:crypto';
import { db } from '../db/database.js';

// Mapa de tokens activos en memoria: token -> { user, expiresAt }
const activeTokens = new Map();

export const authService = {
  /**
   * Genera un hash seguro para la contraseña
   */
  hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  },

  /**
   * Genera un salt aleatorio
   */
  generateSalt() {
    return crypto.randomBytes(16).toString('hex');
  },

  /**
   * Autentica a un usuario y genera un token de sesión
   */
  login(usernameOrEmail, password) {
    if (!usernameOrEmail || !password) {
      throw new Error('Debe ingresar usuario y contraseña.');
    }

    const cleanUser = usernameOrEmail.trim().toLowerCase();
    const user = db.prepare(`
      SELECT * FROM usuarios 
      WHERE (LOWER(usuario) = ? OR LOWER(correo) = ?) AND estado = 'Activo'
    `).get(cleanUser, cleanUser);

    if (!user) {
      throw new Error('Credenciales incorrectas o usuario inactivo.');
    }

    const checkHash = this.hashPassword(password, user.salt);
    if (checkHash !== user.password_hash) {
      throw new Error('Credenciales incorrectas o usuario inactivo.');
    }

    // Actualizar último login
    const now = new Date().toISOString();
    db.prepare('UPDATE usuarios SET ultimo_login = ? WHERE id = ?').run(now, user.id);

    // Generar token de sesión
    const token = crypto.randomBytes(32).toString('hex');
    const tokenData = {
      id: user.id,
      nombre: user.nombre,
      usuario: user.usuario,
      correo: user.correo,
      rol: user.rol,
      foto: user.foto || null,
      loginAt: now
    };

    activeTokens.set(token, {
      user: tokenData,
      expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24 horas
    });

    return {
      token,
      user: tokenData
    };
  },

  /**
   * Valida un token de sesión
   */
  verifyToken(token) {
    if (!token) return null;
    const session = activeTokens.get(token);
    if (!session) return null;

    if (Date.now() > session.expiresAt) {
      activeTokens.delete(token);
      return null;
    }

    return session.user;
  },

  /**
   * Cierra sesión invalidando el token
   */
  logout(token) {
    if (token) {
      activeTokens.delete(token);
    }
    return true;
  },

  /**
   * Listar todos los usuarios
   */
  getAll() {
    return db.prepare('SELECT id, nombre, usuario, correo, rol, estado, foto, ultimo_login, fecha_creacion FROM usuarios ORDER BY id ASC').all();
  },

  /**
   * Obtener un usuario por ID
   */
  getById(id) {
    return db.prepare('SELECT id, nombre, usuario, correo, rol, estado, foto, ultimo_login, fecha_creacion FROM usuarios WHERE id = ?').get(id);
  },

  /**
   * Crear un nuevo usuario
   */
  create({ nombre, usuario, correo, password, rol = 'Cajero' }) {
    if (!nombre || !usuario || !password) {
      throw new Error('Nombre, usuario y contraseña son obligatorios.');
    }

    const cleanUser = usuario.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM usuarios WHERE LOWER(usuario) = ?').get(cleanUser);
    if (existing) {
      throw new Error(`El nombre de usuario "${usuario}" ya está en uso.`);
    }

    if (correo && correo.trim()) {
      const existingEmail = db.prepare('SELECT id FROM usuarios WHERE LOWER(correo) = ?').get(correo.trim().toLowerCase());
      if (existingEmail) {
        throw new Error(`El correo "${correo}" ya está registrado.`);
      }
    }

    const salt = this.generateSalt();
    const hash = this.hashPassword(password, salt);

    const stmt = db.prepare(`
      INSERT INTO usuarios (nombre, usuario, correo, password_hash, salt, rol, estado)
      VALUES (?, ?, ?, ?, ?, ?, 'Activo')
    `);

    const res = stmt.run(nombre.trim(), cleanUser, correo ? correo.trim() : null, hash, salt, rol);
    return this.getById(res.lastInsertRowid);
  },

  /**
   * Actualizar usuario
   */
  update(id, { nombre, correo, password, rol, estado }) {
    const user = this.getById(id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    let updateSql = 'UPDATE usuarios SET nombre = COALESCE(?, nombre), correo = COALESCE(?, correo), rol = COALESCE(?, rol), estado = COALESCE(?, estado)';
    const params = [nombre ? nombre.trim() : null, correo ? correo.trim() : null, rol || null, estado || null];

    if (password && password.trim()) {
      const salt = this.generateSalt();
      const hash = this.hashPassword(password.trim(), salt);
      updateSql += ', password_hash = ?, salt = ?';
      params.push(hash, salt);
    }

    updateSql += ' WHERE id = ?';
    params.push(id);

    db.prepare(updateSql).run(...params);
    return this.getById(id);
  },

  /**
   * Inactivación lógica del usuario
   */
  setEstado(id, estado) {
    if (!['Activo', 'Inactivo'].includes(estado)) {
      throw new Error('Estado inválido.');
    }
    db.prepare('UPDATE usuarios SET estado = ? WHERE id = ?').run(estado, id);
    return this.getById(id);
  },

  /**
   * Cambiar contraseña del usuario autenticado
   */
  cambiarPassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword) {
      throw new Error('Debe proporcionar la contraseña actual y la nueva contraseña.');
    }
    if (newPassword.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
    }

    const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    const checkHash = this.hashPassword(currentPassword, user.salt);
    if (checkHash !== user.password_hash) {
      throw new Error('La contraseña actual es incorrecta.');
    }

    const newSalt = this.generateSalt();
    const newHash = this.hashPassword(newPassword, newSalt);

    db.prepare('UPDATE usuarios SET password_hash = ?, salt = ? WHERE id = ?').run(newHash, newSalt, userId);
    return true;
  },

  /**
   * Actualizar foto de perfil (Base64 o URL)
   */
  actualizarFoto(userId, foto) {
    db.prepare('UPDATE usuarios SET foto = ? WHERE id = ?').run(foto || null, userId);
    const updated = this.getById(userId);

    // Actualizar cache de sesiones activas en memoria
    for (const [token, session] of activeTokens.entries()) {
      if (session.user.id === userId) {
        session.user.foto = updated.foto;
      }
    }

    return updated;
  },

  /**
   * Actualizar datos personales de perfil
   */
  actualizarPerfil(userId, { nombre, correo }) {
    if (!nombre || !nombre.trim()) {
      throw new Error('El nombre no puede estar vacío.');
    }

    if (correo && correo.trim()) {
      const cleanEmail = correo.trim().toLowerCase();
      const existing = db.prepare('SELECT id FROM usuarios WHERE LOWER(correo) = ? AND id != ?').get(cleanEmail, userId);
      if (existing) {
        throw new Error(`El correo "${correo}" ya está registrado por otro usuario.`);
      }
    }

    db.prepare('UPDATE usuarios SET nombre = ?, correo = ? WHERE id = ?').run(
      nombre.trim(),
      correo ? correo.trim().toLowerCase() : null,
      userId
    );

    const updated = this.getById(userId);

    // Actualizar cache de sesiones activas en memoria
    for (const [token, session] of activeTokens.entries()) {
      if (session.user.id === userId) {
        session.user.nombre = updated.nombre;
        session.user.correo = updated.correo;
      }
    }

    return updated;
  }
};
