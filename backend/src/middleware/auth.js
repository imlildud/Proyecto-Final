// Identidad y rol: se comprueban AQUÍ, en Express, en cada petición protegida.
// Ocultar botones en React es solo comodidad; el control real es este.
import { pool } from "../config/db.js";
import { SESSION_ABSOLUTE_MS } from "./session.js";

// Devuelve { id, email, role } de quien tiene la sesión, o null si no hay sesión válida.
// El rol se lee de la base en cada petición (no se confía en una copia guardada),
// así, si a alguien le quitan permisos o borran su cuenta, deja de tener acceso de inmediato.
export async function loadSessionUser(req) {
  const userId = req.session?.userId;
  if (!userId) return null;

  // Tiempo absoluto de la sesión (además del de inactividad)
  if (Date.now() - (req.session.loggedAt || 0) > SESSION_ABSOLUTE_MS) {
    await new Promise((resolve) => req.session.destroy(resolve));
    return null;
  }

  const { rows } = await pool.query("SELECT id, email, role FROM users WHERE id = $1", [userId]);
  if (rows.length === 0) {
    await new Promise((resolve) => req.session.destroy(resolve));
    return null;
  }
  return rows[0];
}

// 401: no hay una sesión válida
export async function requireAuth(req, res, next) {
  try {
    const user = await loadSessionUser(req);
    if (!user) {
      return res.status(401).json({ success: false, message: "Inicia sesión para continuar" });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

// 403: hay sesión, pero ese rol no tiene permiso
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ success: false, message: "No tienes permiso para hacer esto" });
    }
    next();
  };
}
