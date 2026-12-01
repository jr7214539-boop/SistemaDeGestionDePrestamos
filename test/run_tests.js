import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: '.env.local' });
dotenv.config();

const { Client } = pg;
const testDatabase = process.env.PGTESTDATABASE || 'sistema_gestion_prestamos_test';

if (!/^[a-z_][a-z0-9_]*$/i.test(testDatabase)) {
  throw new Error('PGTESTDATABASE contiene un nombre no válido.');
}
if (testDatabase === (process.env.PGDATABASE || 'sistema_gestion_prestamos') ||
    !/(?:^|_)(?:test|auditoria)(?:_|$)/i.test(testDatabase)) {
  throw new Error('Las pruebas requieren una base exclusiva con test o auditoria en su nombre.');
}

const adminConfig = {
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGADMIN_DATABASE || 'postgres',
  ssl: process.env.PGSSLMODE === 'require'
    ? { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' }
    : false
};

async function recreateTestDatabase() {
  const client = new Client(adminConfig);
  await client.connect();
  try {
    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname=$1', [testDatabase]);
    if (exists.rowCount) throw new Error('La base de prueba ya existe. Use un nombre nuevo; no se borrarán datos existentes.');
    await client.query(`CREATE DATABASE "${testDatabase}"`);
  } finally {
    await client.end();
  }
}

async function dropTestDatabase() {
  const client = new Client(adminConfig);
  await client.connect();
  try {
    await client.query(
      'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()',
      [testDatabase]
    );
    await client.query(`DROP DATABASE IF EXISTS "${testDatabase}"`);
  } finally {
    await client.end();
  }
}

console.log(`[TEST RUNNER] Preparando base PostgreSQL aislada: ${testDatabase}\n`);
await recreateTestDatabase();
process.env.PGDATABASE = testDatabase;
delete process.env.DATABASE_URL;

try {
  await import('./verify_all_phases.js');
  await import('./verify_field_validation.js');
  await import('./verify_audit.js');
} finally {
  try {
    const { closeDatabase } = await import('../src/server/db/database.js');
    await closeDatabase();
  } finally {
    await dropTestDatabase();
    console.log('\n[TEST RUNNER] Base PostgreSQL de prueba eliminada exitosamente.');
  }
}
