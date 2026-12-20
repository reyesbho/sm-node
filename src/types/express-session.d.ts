import 'express'

declare module 'express-serve-static-core' {
  interface Request {
    session?: {
      uid: string
      email?: string
      role?: string
      // Cómo llegó la sesión: cookie (navegador) o Bearer (móvil, MCP)
      via?: 'cookie' | 'bearer'
    }
  }
}
