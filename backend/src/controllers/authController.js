import { pool } from "../config/db.js";
import { loginSchema } from "../schemas/authSchema.js";
import { verifyPassword, verifyDummyPassword } from "../utils/password.js";
import { loginLimiter } from "../utils/loginLimiter.js";
import { loadSessionUser } from "../middleware/auth.js";
import { SESSION_COOKIE_NAME } from "../middleware/session.js";

// El mismo mensaje para "el correo no existe" y "la contraseña está mal":
// así nadie puede usar el formulario para descubrir qué correos tienen cuenta.
const MENSAJE_LOGIN = "Correo o contraseña incorrectos";

// POST /api/auth/login
export const login = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Escribe tu correo y tu contraseña" });
  }
  const { email, password } = parsed.data;

  const clave = `${req.ip}|${email}`;
  const espera = loginLimiter.secondsToWait(clave);
  if (espera > 0) {
    res.set("Retry-After", String(espera));
    return res.status(429).json({
      success: false,
      message: "Demasiados intentos fallidos. Espera unos minutos para volver a intentar.",
    });
  }

  try {
    const { rows } = await pool.query(
      "SELECT id, email, role, password_hash FROM users WHERE email = $1",
      [email]
    );
    const user = rows[0];

    let correcto = false;
    if (user) {
      correcto = await verifyPassword(password, user.password_hash);
    } else {
      await verifyDummyPassword(password); // mismo trabajo, mismo tiempo
    }

    if (!correcto) {
      loginLimiter.fail(clave);
      console.warn(`Inicio de sesión fallido: ip=${req.ip} correo=${JSON.stringify(email)}`);
      return res.status(401).json({ success: false, message: MENSAJE_LOGIN });
    }

    loginLimiter.reset(clave);

    // Se regenera el identificador de sesión al iniciar sesión (evita la fijación de sesión)
    req.session.regenerate((err) => {
      if (err) {
        console.error("Error al regenerar la sesión:", err);
        return res.status(500).json({ success: false, message: "Error interno del servidor" });
      }
      req.session.userId = user.id;
      req.session.loggedAt = Date.now();
      req.session.save((err2) => {
        if (err2) {
          console.error("Error al guardar la sesión:", err2);
          return res.status(500).json({ success: false, message: "Error interno del servidor" });
        }
        res.status(200).json({
          success: true,
          data: { id: user.id, email: user.email, role: user.role },
        });
      });
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ success: false, message: "Error interno del servidor" });
  }
};

// POST /api/auth/logout  -> la sesión se destruye en el servidor (no basta con borrar la cookie)
export const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Error al cerrar la sesión:", err);
      return res.status(500).json({ success: false, message: "Error interno del servidor" });
    }
    res.clearCookie(SESSION_COOKIE_NAME, { httpOnly: true, sameSite: "strict", secure: req.secure });
    res.status(200).json({ success: true, message: "Sesión cerrada" });
  });
};

// GET /api/auth/me -> quién soy (data es null si no hay sesión). React lo usa para mostrar u ocultar botones.
export const me = async (req, res) => {
  try {
    const user = await loadSessionUser(req);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error("Error en me:", error);
    res.status(500).json({ success: false, message: "Error interno del servidor" });
  }
};
