// La API comprueba identidad y permisos en cada petición.
import { SESSION_ABSOLUTE_MS } from "./session.js";
import User from "../models/User.js";

// Carga el usuario actual desde la base de datos.
export async function loadSessionUser(req) {
  const userId = req.session?.userId;
  if (!userId) return null;

  if (Date.now() - (req.session.loggedAt || 0) > SESSION_ABSOLUTE_MS) {
    await new Promise((resolve) => req.session.destroy(resolve));
    return null;
  }

  const user = await User.findByPk(userId, {
    attributes: ["id", "email", "role"],
  });
  if (!user) {
    await new Promise((resolve) => req.session.destroy(resolve));
    return null;
  }
  return user;
}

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

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ success: false, message: "No tienes permiso para hacer esto" });
    }
    next();
  };
}
