import crypto from 'node:crypto';
import { db, runInTransaction } from '../db/database.js';
import { AVATAR_PRESETS, normalizeProfilePhoto } from '../../shared/profileAvatar.js';

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
const VALID_ROLES = new Set(['Administrador', 'Oficial', 'Cajero']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const hashesMatch = (left, right) => {
  const leftBuffer = Buffer.from(String(left || ''), 'hex');
  const rightBuffer = Buffer.from(String(right || ''), 'hex');
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
};
const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < 10) {
    throw new Error('La contraseña debe tener al menos 10 caracteres.');
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error('La contraseña debe incluir mayúsculas, minúsculas y números.');
  }
};
const validateEmail = (email) => {
  if (email && !EMAIL_PATTERN.test(email.trim())) {
    throw new Error('El correo electrónico no es válido.');
  }
};

async function protectLastAdministrator(id, { rol, estado }) {
  await db.prepare('SELECT pg_advisory_xact_lock(?)').get(91829);
  const current = await db.prepare('SELECT rol, estado FROM usuarios WHERE id = ?').get(id);
  if (current?.rol !== 'Administrador' || current.estado !== 'Activo') return;
  if ((rol || current.rol) === 'Administrador' && (estado || current.estado) === 'Activo') return;
  const remaining = await db.prepare("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'Administrador' AND estado = 'Activo' AND id <> ?").get(id);
  if (Number(remaining.total) === 0) throw new Error('Debe quedar al menos un administrador activo.');
}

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
  async login(usernameOrEmail, password) {
    if (!usernameOrEmail || !password) {
      throw new Error('Debe ingresar usuario y contraseña.');
    }

    const cleanUser = usernameOrEmail.trim().toLowerCase();
    const user = await db.prepare(`
      SELECT * FROM usuarios 
      WHERE (LOWER(usuario) = ? OR LOWER(correo) = ?) AND estado = 'Activo'
    `).get(cleanUser, cleanUser);

    if (!user) {
      throw new Error('Credenciales incorrectas o usuario inactivo.');
    }

    const checkHash = this.hashPassword(password, user.salt);
    if (!hashesMatch(checkHash, user.password_hash)) {
      throw new Error('Credenciales incorrectas o usuario inactivo.');
    }

    // Actualizar último login
    const now = new Date().toISOString();
    await db.prepare('UPDATE usuarios SET ultimo_login = ? WHERE id = ?').run(now, user.id);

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

    const expiresAt = Date.now() + SESSION_DURATION_MS;
    await db.prepare('DELETE FROM sesiones_auth WHERE expira_en <= ?').run(Date.now());
    await db.prepare(`
      INSERT INTO sesiones_auth (token_hash, usuario_id, expira_en)
      VALUES (?, ?, ?)
    `).run(hashToken(token), user.id, expiresAt);

    return {
      token,
      user: tokenData
    };
  },

  /**
   * Valida un token de sesión
   */
  async verifyToken(token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
    const tokenHash = hashToken(token);
    const session = await db.prepare(`
      SELECT
        s.expira_en,
        u.id, u.nombre, u.usuario, u.correo, u.rol, u.foto, u.ultimo_login
      FROM sesiones_auth s
      INNER JOIN usuarios u ON u.id = s.usuario_id
      WHERE s.token_hash = ? AND u.estado = 'Activo'
    `).get(tokenHash);
    if (!session) return null;

    if (Date.now() > session.expira_en) {
      await db.prepare('DELETE FROM sesiones_auth WHERE token_hash = ?').run(tokenHash);
      return null;
    }

    return {
      id: session.id,
      nombre: session.nombre,
      usuario: session.usuario,
      correo: session.correo,
      rol: session.rol,
      foto: session.foto || null,
      loginAt: session.ultimo_login
    };
  },

  /**
   * Cierra sesión invalidando el token
   */
  async logout(token) {
    if (token) {
      await db.prepare('DELETE FROM sesiones_auth WHERE token_hash = ?').run(hashToken(token));
    }
    return true;
  },

  /**
   * Listar todos los usuarios
   */
  async getAll() {
    return await db.prepare('SELECT id, nombre, usuario, correo, rol, estado, foto, ultimo_login, fecha_creacion FROM usuarios ORDER BY id ASC').all();
  },

  /**
   * Obtener un usuario por ID
   */
  async getById(id) {
    return await db.prepare('SELECT id, nombre, usuario, correo, rol, estado, foto, ultimo_login, fecha_creacion FROM usuarios WHERE id = ?').get(id);
  },

  /**
   * Crear un nuevo usuario
   */
  async create({ nombre, usuario, correo, password, rol = 'Cajero' }) {
    if (!nombre || !usuario || !password) {
      throw new Error('Nombre, usuario y contraseña son obligatorios.');
    }
    validatePassword(password);
    validateEmail(correo);
    if (!VALID_ROLES.has(rol)) {
      throw new Error('El rol indicado no es válido.');
    }

    const cleanUser = usuario.trim().toLowerCase();
    const existing = await db.prepare('SELECT id FROM usuarios WHERE LOWER(usuario) = ?').get(cleanUser);
    if (existing) {
      throw new Error(`El nombre de usuario "${usuario}" ya está en uso.`);
    }

    if (correo && correo.trim()) {
      const existingEmail = await db.prepare('SELECT id FROM usuarios WHERE LOWER(correo) = ?').get(correo.trim().toLowerCase());
      if (existingEmail) {
        throw new Error(`El correo "${correo}" ya está registrado.`);
      }
    }

    const salt = this.generateSalt();
    const hash = this.hashPassword(password, salt);

    const stmt = await db.prepare(`
      INSERT INTO usuarios (nombre, usuario, correo, password_hash, salt, rol, estado)
      VALUES (?, ?, ?, ?, ?, ?, 'Activo')
    `);

    const res = await stmt.run(nombre.trim(), cleanUser, correo ? correo.trim() : null, hash, salt, rol);
    return await this.getById(res.lastInsertRowid);
  },

  /**
   * Actualizar usuario
   */
  async update(id, { nombre, correo, password, rol, estado }) {
    return runInTransaction(async () => {
    const user = await this.getById(id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    validateEmail(correo);
    if (rol && !VALID_ROLES.has(rol)) {
      throw new Error('El rol indicado no es válido.');
    }
    if (estado && !['Activo', 'Inactivo'].includes(estado)) {
      throw new Error('Estado inválido.');
    }
    await protectLastAdministrator(id, { rol, estado });
    if (correo?.trim()) {
      const duplicate = await db.prepare('SELECT id FROM usuarios WHERE LOWER(correo) = ? AND id <> ?').get(correo.trim().toLowerCase(), id);
      if (duplicate) throw new Error('El correo ya está registrado por otro usuario.');
    }

    let updateSql = 'UPDATE usuarios SET nombre = COALESCE(?, nombre), correo = COALESCE(?, correo), rol = COALESCE(?, rol), estado = COALESCE(?, estado)';
    const params = [nombre ? nombre.trim() : null, correo === undefined ? null : correo.trim().toLowerCase(), rol || null, estado || null];

    if (password && password.trim()) {
      validatePassword(password);
      const salt = this.generateSalt();
      const hash = this.hashPassword(password, salt);
      updateSql += ', password_hash = ?, salt = ?';
      params.push(hash, salt);
    }

    updateSql += ' WHERE id = ?';
    params.push(id);

    await db.prepare(updateSql).run(...params);
    if ((password && password.trim()) || estado === 'Inactivo') {
      await db.prepare('DELETE FROM sesiones_auth WHERE usuario_id = ?').run(id);
    }
    return await this.getById(id);
    });
  },

  /**
   * Inactivación lógica del usuario
   */
  async setEstado(id, estado) {
    return runInTransaction(async () => {
    if (!['Activo', 'Inactivo'].includes(estado)) {
      throw new Error('Estado inválido.');
    }
    await protectLastAdministrator(id, { estado });
    await db.prepare('UPDATE usuarios SET estado = ? WHERE id = ?').run(estado, id);
    if (estado === 'Inactivo') {
      await db.prepare('DELETE FROM sesiones_auth WHERE usuario_id = ?').run(id);
    }
    return await this.getById(id);
    });
  },

  /**
   * Cambiar contraseña del usuario autenticado
   */
  async cambiarPassword(userId, currentPassword, newPassword, currentToken = null) {
    if (!currentPassword || !newPassword) {
      throw new Error('Debe proporcionar la contraseña actual y la nueva contraseña.');
    }
    validatePassword(newPassword);

    const user = await db.prepare('SELECT * FROM usuarios WHERE id = ?').get(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    const checkHash = this.hashPassword(currentPassword, user.salt);
    if (!hashesMatch(checkHash, user.password_hash)) {
      throw new Error('La contraseña actual es incorrecta.');
    }

    const newSalt = this.generateSalt();
    const newHash = this.hashPassword(newPassword, newSalt);

    await db.prepare('UPDATE usuarios SET password_hash = ?, salt = ? WHERE id = ?').run(newHash, newSalt, userId);
    if (currentToken) {
      await db.prepare('DELETE FROM sesiones_auth WHERE usuario_id = ? AND token_hash <> ?')
        .run(userId, hashToken(currentToken));
    } else {
      await db.prepare('DELETE FROM sesiones_auth WHERE usuario_id = ?').run(userId);
    }
    return true;
  },

  /**
   * Actualizar foto de perfil (Base64 o URL)
   */
  async actualizarFoto(userId, foto) {
    if (foto != null && typeof foto !== 'string') throw new Error('Seleccione una imagen válida.');
    foto = normalizeProfilePhoto(foto);
    if (foto) {
      const value = String(foto);
      const allowedPreset = AVATAR_PRESETS.includes(value);
      const dataMatch = value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/i);
      if (!allowedPreset && !dataMatch) {
        throw new Error('La foto debe ser una imagen PNG, JPEG o WebP válida.');
      }
      if (dataMatch && Buffer.byteLength(dataMatch[2], 'base64') > 2 * 1024 * 1024) {
        throw new Error('La imagen debe pesar 2 MB o menos.');
      }
      if (dataMatch) {
        const bytes = Buffer.from(dataMatch[2], 'base64');
        const kind = dataMatch[1].toLowerCase();
        const valid = kind === 'png' ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
          : kind === 'jpeg' ? bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
          : bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
        if (!valid) throw new Error('El contenido del archivo no corresponde a una imagen válida.');
      }
    }
    await db.prepare('UPDATE usuarios SET foto = ? WHERE id = ?').run(foto || null, userId);
    const updated = await this.getById(userId);
    return updated;
  },

  /**
   * Actualizar datos personales de perfil
   */
  async actualizarPerfil(userId, { nombre, correo }) {
    validateEmail(correo);
    if (!nombre || !nombre.trim()) {
      throw new Error('El nombre no puede estar vacío.');
    }

    if (correo && correo.trim()) {
      const cleanEmail = correo.trim().toLowerCase();
      const existing = await db.prepare('SELECT id FROM usuarios WHERE LOWER(correo) = ? AND id != ?').get(cleanEmail, userId);
      if (existing) {
        throw new Error(`El correo "${correo}" ya está registrado por otro usuario.`);
      }
    }

    await db.prepare('UPDATE usuarios SET nombre = ?, correo = ? WHERE id = ?').run(
      nombre.trim(),
      correo ? correo.trim().toLowerCase() : null,
      userId
    );

    const updated = await this.getById(userId);
    return updated;
  }
};
