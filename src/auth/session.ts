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

/* Usuarios que pueden usar la API. Cualquiera puede crear una cuenta de Firebase
   con la llave pública del cliente, así que un token válido no basta.
   ALLOWED_EMAILS: correos separados por coma. Sin la variable nadie entra. */
export const isAllowedEmail = (email?: string): boolean => {
    if (!email) return false;
    const permitidos = (process.env.ALLOWED_EMAILS ?? '')
        .split(',')
        .map(e => e.trim().toLowerCase())
        .filter(Boolean);
    if (permitidos.length === 0) {
        console.error('ALLOWED_EMAILS no está configurada: se rechazan todas las sesiones');
        return false;
    }
    return permitidos.includes(email.toLowerCase());
};
