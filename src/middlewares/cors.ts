import cors from 'cors';

// Orígenes permitidos por entorno. Cada backend solo acepta a su propio web:
//   production (services.sweetmoments.mx)     ← sweetmoments.mx / www.sweetmoments.mx
//   preview    (services-dev.sweetmoments.mx) ← dev.sweetmoments.mx
// No usar comodines como *.vercel.app: con credentials, cualquier sitio ajeno en
// Vercel podría leer y modificar datos de un usuario con sesión. El dominio
// *.vercel.app del web tampoco sirve: es otro sitio y la cookie (SameSite=Lax) no viaja.
const ORIGINS_BY_ENV: Record<string, string[]> = {
  production: [
    'https://sweetmoments.mx',
    'https://www.sweetmoments.mx',
    'https://services.sweetmoments.mx',
  ],
  preview: [
    'https://dev.sweetmoments.mx',
    'https://services-dev.sweetmoments.mx',
  ],
  development: [
    'http://localhost:5173',
    'http://localhost:3000',
  ],
};

// Vercel define VERCEL_ENV (production | preview). Fuera de Vercel (Docker, local) se usa NODE_ENV.
const corsEnv = process.env.VERCEL_ENV
  ?? (process.env.NODE_ENV === 'production' ? 'production' : 'development');
const ACCEPTED_ORIGINS = new Set(ORIGINS_BY_ENV[corsEnv] ?? ORIGINS_BY_ENV.production);

// Solo el portal web (sin los dominios de la propia API): para acciones que únicamente
// se permiten desde el portal, como la gestión de usuarios
const WEB_ORIGINS_BY_ENV: Record<string, string[]> = {
  production: ['https://sweetmoments.mx', 'https://www.sweetmoments.mx'],
  preview: ['https://dev.sweetmoments.mx'],
  development: ['http://localhost:5173'],
};
const WEB_ORIGINS = new Set(WEB_ORIGINS_BY_ENV[corsEnv] ?? WEB_ORIGINS_BY_ENV.production);
export const esOrigenDelPortal = (origin?: string) => !!origin && WEB_ORIGINS.has(origin);

export const corsMiddleware = () =>
  cors({
    origin: (origin, callback) => {
      // Sin Origin: app móvil, MCP, Postman, server-to-server
      if (!origin || ACCEPTED_ORIGINS.has(origin)) return callback(null, true);

      console.warn(`CORS rechazado (${corsEnv}):`, origin);
      // false = sin cabeceras CORS; el navegador bloquea la respuesta (sin 500)
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
