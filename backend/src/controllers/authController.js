import { loginSchema } from "../schemas/authSchema.js";
import { verifyPassword, verifyDummyPassword } from "../utils/password.js";
import { loginLimiter } from "../utils/loginLimiter.js";
import { loadSessionUser } from "../middleware/auth.js";
import { SESSION_COOKIE_NAME } from "../middleware/session.js";
import User from "../models/User.js";

// Evita revelar si un correo tiene cuenta.
const MENSAJE_LOGIN = "Correo o contraseña incorrectos";

export const login = async (request, response) => {
  const validationResult = loginSchema.safeParse(request.body);
  if (!validationResult.success) {
    return response.status(400).json({
      success: false,
      message: "Escribe tu correo y tu contraseña",
    });
  }

  const { email, password } = validationResult.data;
  const loginAttemptKey = `${request.ip}|${email}`;
  const waitTimeInSeconds = loginLimiter.secondsToWait(loginAttemptKey);

  if (waitTimeInSeconds > 0) {
    response.set("Retry-After", String(waitTimeInSeconds));
    return response.status(429).json({
      success: false,
      message: "Demasiados intentos fallidos. Espera unos minutos para volver a intentar.",
    });
  }

  try {
    const userAccount = await User.findOne({
      where: { email },
      attributes: ["id", "email", "role", "passwordHash"],
    });

    let isPasswordCorrect = false;
    if (userAccount) {
      isPasswordCorrect = await verifyPassword(password, userAccount.passwordHash);
    } else {
      await verifyDummyPassword(password);
    }

    if (!isPasswordCorrect) {
      loginLimiter.fail(loginAttemptKey);
      console.warn(
        `Inicio de sesión fallido: ip=${request.ip} correo=${JSON.stringify(email)}`
      );
      return response.status(401).json({
        success: false,
        message: MENSAJE_LOGIN,
      });
    }

    loginLimiter.reset(loginAttemptKey);

    // Cambia el identificador para evitar la fijación de sesión.
    request.session.regenerate((sessionError) => {
      if (sessionError) {
        console.error("Error al regenerar la sesión:", sessionError);
        return response.status(500).json({
          success: false,
          message: "Error interno del servidor",
        });
      }
      request.session.userId = userAccount.id;
      request.session.loggedAt = Date.now();
      request.session.save((saveError) => {
        if (saveError) {
          console.error("Error al guardar la sesión:", saveError);
          return response.status(500).json({
            success: false,
            message: "Error interno del servidor",
          });
        }
        response.status(200).json({
          success: true,
          data: {
            id: userAccount.id,
            email: userAccount.email,
            role: userAccount.role,
          },
        });
      });
    });
  } catch (error) {
    console.error("Error en login:", error);
    response.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};

export const logout = (request, response) => {
  request.session.destroy((sessionError) => {
    if (sessionError) {
      console.error("Error al cerrar la sesión:", sessionError);
      return response.status(500).json({
        success: false,
        message: "Error interno del servidor",
      });
    }
    response.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      secure: request.secure,
    });
    response.status(200).json({ success: true, message: "Sesión cerrada" });
  });
};

export const getCurrentUser = async (request, response) => {
  try {
    const currentUser = await loadSessionUser(request);
    response.status(200).json({ success: true, data: currentUser });
  } catch (error) {
    console.error("Error en getCurrentUser:", error);
    response.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};
