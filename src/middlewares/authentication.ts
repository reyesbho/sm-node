import { NextFunction, Request, Response } from "express";
import { Auth, DecodedIdToken } from "firebase-admin/auth";
import { authAdmin } from "../server.js";
import { SESSION_COOKIE, rolValido } from "../auth/session.js";
import { esOrigenDelPortal } from "./cors.js";

export class AuthenticationMidlleware {
  private auth: Auth;
  constructor() {
    this.auth = authAdmin;
  }

  authenticate = async (req: Request, res: Response, next: NextFunction) => {
    // Web: cookie. Móvil y MCP: la misma sesión como Bearer.
    // Se prueban en orden: una cookie vencida no debe tapar un Bearer válido.
    const bearer = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice("Bearer ".length)
      : undefined;
    const candidatos: { token: string, via: 'cookie' | 'bearer' }[] = [];
    if (req.cookies?.[SESSION_COOKIE]) candidatos.push({ token: req.cookies[SESSION_COOKIE], via: 'cookie' });
    if (bearer) candidatos.push({ token: bearer, via: 'bearer' });

    if (candidatos.length === 0) {
      return res.status(401).json({ message: "Access not authorized" });
    }

    let decoded: DecodedIdToken | undefined;
    let via: 'cookie' | 'bearer' | undefined;
    for (const candidato of candidatos) {
      try {
        // checkRevoked: falla si la cuenta se desactivó o se le cerraron las sesiones
        decoded = await this.auth.verifySessionCookie(candidato.token, true);
        via = candidato.via;
        break;
      } catch {
        // vencida, revocada o inválida: se prueba la siguiente
      }
    }

    if (!decoded) {
      return res.status(401).json({ message: "Token expired or invalid" });
    }

    if (!rolValido(decoded.role)) {
      return res.status(403).json({ message: "User not allowed" });
    }

    req.session = {
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role,
      via,
    };

    next();
  };

  /* Gestión de usuarios: solo un admin y solo desde el portal web.
     El móvil y el MCP mandan la sesión como Bearer; el navegador, como cookie y con
     Origin. Exigir las dos cosas deja fuera a cualquier cliente que no sea el portal. */
  soloAdminDesdePortal = (req: Request, res: Response, next: NextFunction) => {
    if (req.session?.role !== 'admin') {
      return res.status(403).json({ message: "Admin only" });
    }
    if (req.session.via !== 'cookie' || !esOrigenDelPortal(req.headers.origin)) {
      return res.status(403).json({ message: "Only available from the web portal" });
    }
    next();
  };
}
