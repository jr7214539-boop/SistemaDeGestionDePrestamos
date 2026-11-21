import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, '../../../database/prestamos.sqlite');
const SCHEMA_PATH = path.resolve(__dirname, '../../../database/schema.sql');
const SEED_PATH = path.resolve(__dirname, '../../../database/seed.sql');

// Asegurar que exista el directorio
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

// Configuración inicial de integridad y rendimiento
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

// Migración no destructiva de columnas opcionales
try {
  db.exec('ALTER TABLE usuarios ADD COLUMN foto TEXT;');
} catch (_) {}

/**
 * Inicializa el esquema si las tablas aún no existen o reinicia la BD si forceSeed es true
 */
export function initDatabase(forceSeed = false) {
  if (forceSeed) {
    console.log('[DB] Limpiando tablas existentes para reinicio...');
    db.exec('PRAGMA foreign_keys = OFF;');
    const tables = [
      'renovaciones_detalle', 'renovaciones',
      'recibos_ingreso_detalle', 'recibos_ingreso',
      'prestamos_cuotas', 'prestamos',
      'clientes_referencias', 'clientes_laborales', 'clientes_familiares',
      'clientes_garantes', 'clientes_telefonos', 'clientes',
      'tipos_amortizacion', 'tipos_plazo', 'tipos_prestamo',
      'nacionalidades', 'tipos_documento', 'usuarios'
    ];
    for (const t of tables) {
      db.exec(`DROP TABLE IF EXISTS ${t};`);
    }
    db.exec('PRAGMA foreign_keys = ON;');
  }

  const tableCheck = db.prepare("SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name='clientes'").get();
  
  if (tableCheck.count === 0 || forceSeed) {
    console.log('[DB] Inicializando esquema de base de datos...');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    db.exec(schemaSql);

    console.log('[DB] Cargando datos semilla iniciales...');
    const seedSql = fs.readFileSync(SEED_PATH, 'utf-8');
    db.exec(seedSql);
    console.log('[DB] Base de datos configurada correctamente.');
  }
}

let transactionDepth = 0;

/**
 * Helper para ejecutar operaciones dentro de una transacción atómica con soporte para transacciones anidadas
 */
export function runInTransaction(callback) {
  const isRoot = transactionDepth === 0;
  const savepointName = `sp_${transactionDepth}`;
  
  if (isRoot) {
    db.exec('BEGIN TRANSACTION;');
  } else {
    db.exec(`SAVEPOINT ${savepointName};`);
  }
  
  transactionDepth++;

  try {
    const result = callback();
    transactionDepth--;

    if (isRoot) {
      db.exec('COMMIT;');
    } else {
      db.exec(`RELEASE SAVEPOINT ${savepointName};`);
    }
    return result;
  } catch (error) {
    transactionDepth--;
    try {
      if (isRoot) {
        db.exec('ROLLBACK;');
      } else {
        db.exec(`ROLLBACK TO SAVEPOINT ${savepointName};`);
        db.exec(`RELEASE SAVEPOINT ${savepointName};`);
      }
    } catch (rbError) {
      console.error('[DB] Error en rollback:', rbError.message);
    }
    throw error;
  } finally {
    if (isRoot) {
      transactionDepth = 0;
    }
  }
}

/**
 * Cierra la conexión activa a la base de datos para liberar los descriptores de archivo
 */
export function closeDatabase() {
  try {
    db.close();
  } catch (err) {
    // Si ya está cerrada, ignorar
  }
}
