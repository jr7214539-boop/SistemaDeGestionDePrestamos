import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const testDbPath = path.resolve(__dirname, '../database/prestamos_test.sqlite');

// Configurar entorno para base de datos aislada de pruebas
process.env.DB_PATH = testDbPath;

console.log(`[TEST RUNNER] Ejecutando pruebas en base de datos aislada: ${testDbPath}\n`);

try {
  await import('./verify_all_phases.js');
} finally {
  // Limpiar archivos temporales de prueba
  try {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    const walFile = `${testDbPath}-wal`;
    const shmFile = `${testDbPath}-shm`;
    if (fs.existsSync(walFile)) fs.unlinkSync(walFile);
    if (fs.existsSync(shmFile)) fs.unlinkSync(shmFile);
    console.log('\n[TEST RUNNER] Base de datos de prueba limpiada exitosamente.');
  } catch (cleanErr) {
    // Si la plataforma retiene el lock brevemente, no fallar
  }
}
