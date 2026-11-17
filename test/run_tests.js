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
  try {
    const { closeDatabase } = await import('../src/server/db/database.js');
    closeDatabase();
  } catch (e) {
    // Si ya fue cerrada
  }

  // Limpiar archivos temporales de prueba
  try {
    const filesToClean = [
      testDbPath,
      `${testDbPath}-wal`,
      `${testDbPath}-shm`
    ];
    for (const f of filesToClean) {
      if (fs.existsSync(f)) {
        fs.unlinkSync(f);
      }
    }
    console.log('\n[TEST RUNNER] Base de datos de prueba limpiada exitosamente.');
  } catch (cleanErr) {
    console.warn('\n[TEST RUNNER] Advertencia al limpiar archivo temporal:', cleanErr.message);
  }
}
