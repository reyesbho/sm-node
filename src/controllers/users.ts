import { Request, Response } from "express";
import type { UserRecord } from "firebase-admin/auth";
import { authAdmin } from "../server.js";
import { rolValido } from "../auth/session.js";
import { validateUserCreate, validateUserUpdate } from "../schemas/user.js";

// Lo que el portal necesita de cada cuenta (sin datos internos de Firebase)
const aUsuario = (u: UserRecord) => ({
    uid: u.uid,
    email: u.email ?? '',
    displayName: u.displayName ?? '',
    // null: cuenta sin rol (creada fuera del portal); no puede entrar
    role: rolValido(u.customClaims?.role) ? u.customClaims.role : null,
    disabled: u.disabled,
    createdAt: u.metadata.creationTime,
    lastSignInAt: u.metadata.lastSignInTime ?? null,
});

const codigoFirebase = (error: unknown) =>
    (error as { code?: string })?.code ?? '';

export class UsersController {

    list = async (_req: Request, res: Response) => {
        const usuarios: ReturnType<typeof aUsuario>[] = [];
        let pageToken: string | undefined;
        do {
            const page = await authAdmin.listUsers(1000, pageToken);
            usuarios.push(...page.users.map(aUsuario));
            pageToken = page.pageToken;
        } while (pageToken);
        usuarios.sort((a, b) => a.email.localeCompare(b.email));
        return res.json(usuarios);
    }

    create = async (req: Request, res: Response) => {
        const result = validateUserCreate(req.body);
        if (result.error) {
            return res.status(400).json({ message: JSON.parse(result.error.message) });
        }
        const { email, displayName, password, role } = result.data;
        try {
            const user = await authAdmin.createUser({ email, displayName, password, emailVerified: true });
            await authAdmin.setCustomUserClaims(user.uid, { role });
            return res.status(201).json(aUsuario(await authAdmin.getUser(user.uid)));
        } catch (error) {
            if (codigoFirebase(error) === 'auth/email-already-exists') {
                return res.status(409).json({ message: 'Ya existe una cuenta con ese correo' });
            }
            throw error;
        }
    }

    update = async (req: Request, res: Response) => {
        const result = validateUserUpdate(req.body);
        if (result.error) {
            return res.status(400).json({ message: JSON.parse(result.error.message) });
        }
        const uid = req.params.uid as string;
        const { displayName, role, disabled, password } = result.data;

        // El admin no puede dejarse sin acceso a sí mismo
        if (uid === req.session?.uid && (disabled === true || (role && role !== 'admin'))) {
            return res.status(400).json({ message: 'No puedes desactivarte ni quitarte el rol de admin' });
        }

        let actual: UserRecord;
        try {
            actual = await authAdmin.getUser(uid);
        } catch (error) {
            if (codigoFirebase(error) === 'auth/user-not-found') {
                return res.status(404).json({ message: 'Usuario no encontrado' });
            }
            throw error;
        }

        await authAdmin.updateUser(uid, {
            ...(displayName !== undefined ? { displayName } : {}),
            ...(disabled !== undefined ? { disabled } : {}),
            ...(password !== undefined ? { password } : {}),
        });

        const cambiaRol = role !== undefined && role !== actual.customClaims?.role;
        if (cambiaRol) {
            await authAdmin.setCustomUserClaims(uid, { ...actual.customClaims, role });
        }

        // La sesión guarda el rol con el que se abrió: al cambiar rol, desactivar o cambiar
        // contraseña se cierran sus sesiones abiertas y tiene que volver a entrar
        if (cambiaRol || disabled === true || password !== undefined) {
            await authAdmin.revokeRefreshTokens(uid);
        }

        return res.json(aUsuario(await authAdmin.getUser(uid)));
    }
}
