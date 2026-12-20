import { NextFunction, Request, Response } from "express";
import { Auth, DecodedIdToken } from "firebase-admin/auth";
import { authAdmin } from "../server.js";
import { SESSION_COOKIE, isAllowedEmail } from "../auth/session.js";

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
    const candidatos = [req.cookies?.[SESSION_COOKIE], bearer].filter((t): t is string => !!t);

    if (candidatos.length === 0) {
      return res.status(401).json({ message: "Access not authorized" });
    }

    let decoded: DecodedIdToken | undefined;
    for (const token of candidatos) {
      try {
        decoded = await this.auth.verifySessionCookie(token, true);
        break;
      } catch {
        // vencida, revocada o inválida: se prueba la siguiente
      }
    }

    if (!decoded) {
      return res.status(401).json({ message: "Token expired or invalid" });
    }

    if (!isAllowedEmail(decoded.email)) {
      return res.status(403).json({ message: "User not allowed" });
    }

    req.session = {
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role, // si usas custom claims
    };

    next();
  };
}
