import { Request, Response } from "express";
import { UserModel } from "../models/firebase/User.js";
import { validateUser } from "../schemas/user.js";
import { validateLogin } from "../schemas/login.js";
import { authAdmin } from "../server.js";
import { SESSION_COOKIE, SESSION_TTL_MS, isAllowedEmail, sessionCookieOptions } from "../auth/session.js";


export class UserController {
    private userModel: UserModel;
    constructor({ userModel }: { userModel: UserModel }) {
        this.userModel = userModel;
    }

    create = async (req: Request, res: Response) => {
        // TODO: registro sin implementar; UserModel.create() está vacío y no recibe los datos validados
        const { error } = validateUser(req.body);
        if (error) {
            return res.status(400).json({ message: JSON.parse(error.message) });
        }
        try {
            const newUser = await this.userModel.create();
            return res.json(newUser);
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : String(error) });
        }
    }

    login = async (req: Request, res: Response) => {
        const result = validateLogin(req.body);
        if (result.error) {
            return res.status(400).json({ message: JSON.parse(result.error.message) });
        }

        let sessionCookie: string;
        try {
            const decoded = await authAdmin.verifyIdToken(result.data.idToken);
            if (!isAllowedEmail(decoded.email)) {
                return res.status(403).json({ message: 'User not allowed' });
            }
            sessionCookie = await authAdmin.createSessionCookie(result.data.idToken, { expiresIn: SESSION_TTL_MS });
        } catch {
            return res.status(401).json({ message: 'Token expired or invalid' });
        }

        // El web usa la cookie; móvil y MCP guardan sessionToken y lo mandan como Bearer
        return res.status(200)
            .cookie(SESSION_COOKIE, sessionCookie, { ...sessionCookieOptions, maxAge: SESSION_TTL_MS })
            .json({
                message: 'success auth',
                sessionToken: sessionCookie,
                expiresAt: Date.now() + SESSION_TTL_MS,
            });
    }

    // Borra la cookie de sesión. El web no puede hacerlo porque es httpOnly.
    logout = async (_req: Request, res: Response) => {
        return res.status(200)
            .clearCookie(SESSION_COOKIE, sessionCookieOptions)
            .json({ message: 'logged out' });
    }
}
