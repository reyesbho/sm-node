import type { CookieOptions } from "express";

// Duración de la sesión del backend (cookie de sesión de Firebase)
export const SESSION_TTL_MS = 60 * 60 * 1000;
export const SESSION_COOKIE = 'access_token';

const produccion = process.env.NODE_ENV === 'production';

/* El web (sweetmoments.mx) y la API (services.sweetmoments.mx) son el mismo sitio:
   Lax basta para que el navegador mande la cookie y bloquea peticiones que otro
   sitio dispare con la sesión del usuario (CSRF). */
export const sessionCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: produccion,
    sameSite: 'lax',
    path: '/',
};

/* Roles (custom claim "role" de Firebase). Solo una cuenta con rol puede usar la API:
   una cuenta creada a mano en la consola, sin rol, no entra hasta que el admin se lo asigne.
   - admin: todo, incluida la gestión de usuarios desde el portal
   - usuario: pedidos, comandas, calendario y catálogo */
export const ROLES = ['admin', 'usuario'] as const;
export type Rol = typeof ROLES[number];

export const rolValido = (role: unknown): role is Rol =>
    typeof role === 'string' && (ROLES as readonly string[]).includes(role);
