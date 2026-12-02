import { payloadError } from '../shared/fieldValidation.js';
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
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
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
    const error = new Error('El origen de la solicitud no está autorizado.');
    error.status = 403;
    return callback(error);
  },
  credentials: true
}));
app.use(express.json({ limit: '12mb' })); // Hasta 8 MB binarios de PDF, más su representación Base64.
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Inicializar la base de datos relacional y datos de prueba
try {
  await initDatabase();
} catch (error) {
  console.error('[DB] Error inicializando base de datos:', error);
  process.exit(1);
}

// Rutas de API
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    if (req.body === null || Array.isArray(req.body) || typeof req.body !== 'object') return res.status(400).json({ success: false, error: 'Envíe los datos como un objeto JSON.' });
    const error = payloadError(req.body);
    if (error) return res.status(400).json({ success: false, error });
  }
  next();
});
app.use('/api', apiRoutes);
app.use('/api', (_req, res) => res.status(404).json({ success: false, error: 'Ruta de API no encontrada.' }));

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

// Express 4 no transforma por sí solo los fallos de parseo o de middleware en JSON.
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status <= 599 ? error.status : 500;
  if (status >= 500) console.error('[SGP] Solicitud no completada:', error.code || error.name || 'Error');
  const message = error.type === 'entity.too.large' ? 'El archivo o la solicitud supera el tamaño permitido.'
    : error.type === 'entity.parse.failed' ? 'El contenido JSON no es válido.'
      : status >= 500 ? 'No se pudo completar la solicitud. Inténtelo de nuevo.' : error.message;
  res.status(status).json({ success: false, error: message });
});

if (path.resolve(process.argv[1] || '') === __filename) {
  app.listen(PORT, () => {
    console.log(`[SGP] Servidor backend ejecutándose en: http://localhost:${PORT}`);
    console.log(`[SGP] API disponible en: http://localhost:${PORT}/api`);
  });
}
