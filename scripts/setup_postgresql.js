import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: '.env.local' });
dotenv.config();

const { Client } = pg;
const databaseName = process.env.PGDATABASE || 'sistema_gestion_prestamos';

if (!/^[a-z_][a-z0-9_]*$/i.test(databaseName)) {
  throw new Error('PGDATABASE contiene un nombre no válido.');
}

const client = new Client({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGADMIN_DATABASE || 'postgres',
  ssl: process.env.PGSSLMODE === 'require'
    ? { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' }
    : false
});

await client.connect();
try {
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName]);
  if (exists.rowCount === 0) {
    await client.query(`CREATE DATABASE "${databaseName}"`);
    console.log(`[DB] Base PostgreSQL creada: ${databaseName}`);
  } else {
    console.log(`[DB] La base PostgreSQL ya existe: ${databaseName}`);
  }
} finally {
  await client.end();
}

const { closeDatabase, initDatabase } = await import('../src/server/db/database.js');
try {
  await initDatabase(process.argv.includes('--reset'));
} finally {
  await closeDatabase();
}
