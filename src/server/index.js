import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import apiRoutes from './routes/api.js';
import { initDatabase } from './db/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https://tiles.openfreemap.org'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
      connectSrc: ["'self'", 'https://tiles.openfreemap.org'],
      workerSrc: ["'self'", 'blob:'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

const localOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001'
];
const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  ...(process.env.NODE_ENV === 'production' ? [] : localOrigins),
  ...configuredOrigins
]);

app.use(cors({
  origin: (origin, callback) => {
    // Permitir solicitudes sin origen (como apps móviles, curl, o mismo origen)
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    // Negar CORS sin convertirlo en un error HTTP 500; el navegador bloquea la respuesta.
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Inicializar la base de datos relacional y datos de prueba
try {
  await initDatabase();
} catch (error) {
  console.error('[DB] Error inicializando base de datos:', error);
  process.exit(1);
}

// Rutas de API
app.use('/api', apiRoutes);
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'Ruta de API no encontrada.' });
});

// Servir frontend en producción si existe la carpeta dist
const distPath = path.resolve(__dirname, '../../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.resolve(distPath, 'index.html'));
    }
  });
}

if (path.resolve(process.argv[1] || '') === __filename) {
  app.listen(PORT, () => {
    console.log(`[SGP] Servidor backend ejecutándose en: http://localhost:${PORT}`);
    console.log(`[SGP] API disponible en: http://localhost:${PORT}/api`);
  });
}
