import cors from 'cors';

// Solo estos orígenes pueden llamar a la API desde un navegador con cookies.
// No aceptar comodines como *.vercel.app: con credentials y cookie SameSite=None,
// cualquier sitio ajeno en Vercel podría leer y modificar datos de un usuario con sesión.
const ACCEPTED_ORIGINS = new Set([
  'https://sweetmoments.mx',
  'https://www.sweetmoments.mx',
  'https://services.sweetmoments.mx',
  'https://www.services.sweetmoments.mx',
  'https://dev.sweetmoments.mx', // preview del web (rama dev)
  'https://sweet-moments-alternative.vercel.app', // dominio de producción del web en Vercel (exacto)
  'http://localhost:5173',
]);

export const corsMiddleware = () =>
  cors({
    origin: (origin, callback) => {
      // Sin Origin: app móvil, MCP, Postman, server-to-server
      if (!origin || ACCEPTED_ORIGINS.has(origin)) return callback(null, true);

      console.warn('CORS rechazado:', origin);
      // false = sin cabeceras CORS; el navegador bloquea la respuesta (sin 500)
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
