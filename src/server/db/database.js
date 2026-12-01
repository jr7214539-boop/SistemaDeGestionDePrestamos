import fs from 'node:fs';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: '.env.local' });
dotenv.config();

const { Pool, types } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCHEMA_PATH = path.resolve(__dirname, '../../../database/schema_postgresql.sql');
const SEED_PATH = path.resolve(__dirname, '../../../database/seed.sql');
const MIGRATIONS_PATH = path.resolve(__dirname, '../../../database/migrations');

// Evita que BIGINT y NUMERIC lleguen como cadenas a los cálculos financieros.
types.setTypeParser(20, (value) => Number(value));
types.setTypeParser(1700, (value) => Number(value));
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1114, (value) => value);
types.setTypeParser(1184, (value) => value);

const ssl = process.env.PGSSLMODE === 'require'
  ? { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' }
  : false;

export const pool = new Pool({
  options: '-c timezone=America/Santo_Domingo',
  connectionString: process.env.DATABASE_URL || undefined,
  host: process.env.DATABASE_URL ? undefined : (process.env.PGHOST || 'localhost'),
  port: process.env.DATABASE_URL ? undefined : Number(process.env.PGPORT || 5432),
  user: process.env.DATABASE_URL ? undefined : (process.env.PGUSER || 'postgres'),
  password: process.env.DATABASE_URL ? undefined : process.env.PGPASSWORD,
  database: process.env.DATABASE_URL ? undefined : (process.env.PGDATABASE || 'sistema_gestion_prestamos'),
  ssl,
  max: Number(process.env.PGPOOL_MAX || 10),
  idleTimeoutMillis: 30_000
});

const transactionContext = new AsyncLocalStorage();

function convertPlaceholders(sql) {
  let index = 0;
  let quote = null;
  let result = '';

  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    const next = sql[i + 1];

    if (quote) {
      result += char;
      if (char === quote) {
        if (next === quote) {
          result += next;
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (char === "'" || char === '"') {
      quote = char;
      result += char;
    } else if (char === '?') {
      index += 1;
      result += `$${index}`;
    } else {
      result += char;
    }
  }

  return result;
}

function normalizeSql(sql) {
  const compatible = sql
    .replace(/\bMAX\s*\(\s*0\s*,/gi, 'GREATEST(0,')
    .replace(/date\(\s*\?\s*,\s*'\+14 days'\s*\)/gi, "(?::date + INTERVAL '14 days')")
    .replace(/date\(\s*\?\s*,\s*'-11 days'\s*\)/gi, "(?::date - INTERVAL '11 days')")
    .replace(/date\(\s*([a-z_][a-z0-9_.]*)\s*\)/gi, '($1::date)')
    .replace(/\s+COLLATE\s+NOCASE/gi, '')
    .replace(/\sLIKE\s/gi, ' ILIKE ');

  return convertPlaceholders(compatible);
}

function executor() {
  return transactionContext.getStore()?.client || pool;
}

async function query(sql, params = []) {
  return executor().query(normalizeSql(sql), params);
}

function statement(sql) {
  return {
    async all(...params) {
      const result = await query(sql, params);
      return result.rows;
    },
    async get(...params) {
      const result = await query(sql, params);
      return result.rows[0];
    },
    async run(...params) {
      let runnableSql = sql.trim().replace(/;+\s*$/, '');
      if (/^INSERT\s+/i.test(runnableSql) && !/\bRETURNING\b/i.test(runnableSql)) {
        runnableSql += ' RETURNING *';
      }
      const result = await query(runnableSql, params);
      return {
        changes: result.rowCount,
        lastInsertRowid: result.rows?.[0]?.id
      };
    }
  };
}

export const db = {
  prepare: statement,
  async exec(sql) {
    return executor().query(sql);
  }
};

const TABLES = [
  'sesiones_auth',
  'geocodificacion_cache',
  'renovaciones_detalle', 'renovaciones',
  'recibos_ingreso_detalle', 'recibos_ingreso',
  'prestamos_cuotas', 'prestamos',
  'clientes_referencias', 'clientes_laborales', 'clientes_familiares',
  'clientes_garantes', 'clientes_telefonos', 'clientes',
  'tipos_amortizacion', 'tipos_plazo', 'tipos_prestamo',
  'nacionalidades', 'tipos_documento', 'usuarios'
];

const SCHEMA_MIGRATIONS = `
  ALTER TABLE clientes ADD COLUMN IF NOT EXISTS latitud NUMERIC(9, 6);
  ALTER TABLE clientes ADD COLUMN IF NOT EXISTS longitud NUMERIC(10, 6);
  ALTER TABLE clientes ADD COLUMN IF NOT EXISTS precision_ubicacion NUMERIC(12, 2);
  ALTER TABLE clientes ADD COLUMN IF NOT EXISTS fecha_ubicacion TIMESTAMPTZ;

  CREATE TABLE IF NOT EXISTS geocodificacion_cache (
    id SERIAL PRIMARY KEY,
    consulta TEXT NOT NULL UNIQUE,
    latitud NUMERIC(9, 6) NOT NULL CHECK(latitud BETWEEN -90 AND 90),
    longitud NUMERIC(10, 6) NOT NULL CHECK(longitud BETWEEN -180 AND 180),
    nombre_mostrado TEXT,
    fecha_creacion TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clientes_latitud_check') THEN
      ALTER TABLE clientes ADD CONSTRAINT clientes_latitud_check CHECK (latitud BETWEEN -90 AND 90);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clientes_longitud_check') THEN
      ALTER TABLE clientes ADD CONSTRAINT clientes_longitud_check CHECK (longitud BETWEEN -180 AND 180);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clientes_precision_ubicacion_check') THEN
      ALTER TABLE clientes ADD CONSTRAINT clientes_precision_ubicacion_check CHECK (precision_ubicacion >= 0);
    END IF;
  END $$;
`;

async function runMigrations() {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      nombre TEXT PRIMARY KEY,
      fecha_aplicacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  if (!fs.existsSync(MIGRATIONS_PATH)) return;

  const files = fs.readdirSync(MIGRATIONS_PATH)
    .filter((name) => /^\d+.*\.sql$/i.test(name))
    .sort((a, b) => a.localeCompare(b));

  for (const file of files) {
    const applied = await db.prepare('SELECT 1 FROM schema_migrations WHERE nombre = ?').get(file);
    if (applied) continue;
    await runInTransaction(async () => {
      await db.exec(fs.readFileSync(path.join(MIGRATIONS_PATH, file), 'utf8'));
      await db.prepare('INSERT INTO schema_migrations (nombre) VALUES (?)').run(file);
    });
  }
}

async function resetSequences() {
  for (const table of TABLES.filter((name) => name !== 'sesiones_auth')) {
    const sequence = await db.prepare('SELECT pg_get_serial_sequence(?, ?) AS name').get(table, 'id');
    if (sequence?.name) {
      await db.exec(`
        SELECT setval(
          '${sequence.name}',
          COALESCE((SELECT MAX(id) FROM ${table}), 1),
          (SELECT MAX(id) IS NOT NULL FROM ${table})
        )
      `);
    }
  }
}

/** Inicializa el esquema PostgreSQL y, cuando se solicita, reinicia sus datos. */
export async function initDatabase(forceSeed = false) {
  if (forceSeed) {
    console.log('[DB] Limpiando tablas PostgreSQL para reinicio...');
    await db.exec(`DROP TABLE IF EXISTS ${TABLES.join(', ')} CASCADE;`);
  }

  const tableCheck = await db.prepare("SELECT to_regclass('public.clientes') AS name").get();
  if (!tableCheck?.name || forceSeed) {
    console.log('[DB] Inicializando esquema PostgreSQL...');
    await db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));

    console.log('[DB] Cargando datos semilla iniciales...');
    await db.exec(fs.readFileSync(SEED_PATH, 'utf8'));
    await resetSequences();
    console.log('[DB] Base PostgreSQL configurada correctamente.');
  }

  // Migraciones acumulativas y no destructivas para instalaciones existentes.
  await db.exec(SCHEMA_MIGRATIONS);
  await runMigrations();
}

/** Ejecuta operaciones atómicas y conserva la conexión en transacciones anidadas. */
export async function runInTransaction(callback) {
  const current = transactionContext.getStore();

  if (current) {
    const savepointName = `sp_${current.depth}`;
    current.depth += 1;
    await current.client.query(`SAVEPOINT ${savepointName}`);
    try {
      const result = await callback();
      await current.client.query(`RELEASE SAVEPOINT ${savepointName}`);
      return result;
    } catch (error) {
      await current.client.query(`ROLLBACK TO SAVEPOINT ${savepointName}`);
      await current.client.query(`RELEASE SAVEPOINT ${savepointName}`);
      throw error;
    } finally {
      current.depth -= 1;
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await transactionContext.run({ client, depth: 1 }, callback);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[DB] Error en rollback PostgreSQL:', rollbackError.message);
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function closeDatabase() {
  await pool.end();
}
