/* Asigna un rol a una cuenta existente de Firebase. Sirve para dar de alta al primer
   admin; después, el admin gestiona usuarios desde el portal.

   Uso:  npm run set-role -- <correo> <admin|usuario> [development|production]

   Usa la cuenta de servicio de .env.<entorno> (PROJECTID, CLIENTEMAIL, PRIVATEKEY). */
import { config } from "dotenv";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const [email, role, entorno = 'development'] = process.argv.slice(2);
const ROLES = ['admin', 'usuario'];

if (!email || !ROLES.includes(role) || !['development', 'production'].includes(entorno)) {
    console.error('Uso: npm run set-role -- <correo> <admin|usuario> [development|production]');
    process.exit(1);
}

config({ path: `.env.${entorno}` });

const app = initializeApp({
    credential: cert({
        projectId: process.env.PROJECTID,
        clientEmail: process.env.CLIENTEMAIL,
        privateKey: process.env.PRIVATEKEY?.replace(/\\n/g, '\n'),
    }),
});
const auth = getAuth(app);

try {
    const user = await auth.getUserByEmail(email);
    await auth.setCustomUserClaims(user.uid, { ...user.customClaims, role });
    // La sesión guarda el rol: se cierran las abiertas para que entre con el nuevo
    await auth.revokeRefreshTokens(user.uid);
    console.log(`Listo: ${email} ahora es "${role}" en ${process.env.PROJECTID} (${entorno}). Debe volver a iniciar sesión.`);
} catch (error) {
    const code = (error as { code?: string }).code;
    console.error(code === 'auth/user-not-found'
        ? `No existe una cuenta con el correo ${email} en ${entorno}. Créala primero en la consola de Firebase.`
        : `No se pudo asignar el rol: ${code ?? error}`);
    process.exit(1);
}
