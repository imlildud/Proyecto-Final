// Sesión con cookie (express-session) guardada en PostgreSQL (connect-pg-simple).
// En la cookie solo viaja un identificador; los datos de la sesión viven en el servidor.
import crypto from "node:crypto";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "../config/db.js";

export const SESSION_COOKIE_NAME = "sid"; // nombre genérico, no el de por defecto
export const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 minutos sin actividad
export const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000; // y como máximo 8 horas

let secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 16) {
  // No tumbamos el servidor, pero avisamos fuerte: sin SESSION_SECRET fijo, cada
  // reinicio invalida las sesiones abiertas (la gente tendría que volver a entrar).
  // En las pruebas automáticas no hace falta el aviso.
  if (process.env.NODE_ENV !== "test") {
    console.warn(
      "AVISO: falta SESSION_SECRET (mínimo 16 caracteres). Se usa uno aleatorio temporal; " +
        "defínelo en backend/.env y en las variables de entorno de Render."
    );
  }
  secret = crypto.randomBytes(32).toString("hex");
}

const PgStore = connectPgSimple(session);

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  secret,
  resave: false,
  saveUninitialized: false, // solo se crea sesión cuando alguien inicia sesión
  rolling: true, // renueva la caducidad en cada respuesta (tiempo por inactividad)
  store: new PgStore({
    pool,
    tableName: "session",
    createTableIfMissing: true,
    pruneSessionInterval: process.env.NODE_ENV === "test" ? false : 15 * 60,
  }),
  cookie: {
    httpOnly: true, // el JavaScript de la página no puede leer la cookie
    // "auto": Secure cuando la conexión es https (Render), y sin Secure en http://localhost.
    // Funciona porque app.js tiene "trust proxy".
    secure: "auto",
    sameSite: "strict",
    maxAge: SESSION_IDLE_MS,
  },
});
