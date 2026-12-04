// La sesión se guarda en PostgreSQL; la cookie solo contiene su identificador.
import crypto from "node:crypto";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "../config/db.js";

export const SESSION_COOKIE_NAME = "sid";
export const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 minutos sin actividad
export const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000; // y como máximo 8 horas

let secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 16) {
  // Sin un secreto fijo, las sesiones se invalidan al reiniciar.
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
  saveUninitialized: false,
  rolling: true,
  store: new PgStore({
    pool,
    tableName: "session",
    createTableIfMissing: true,
    pruneSessionInterval: process.env.NODE_ENV === "test" ? false : 15 * 60,
  }),
  cookie: {
    httpOnly: true,
    secure: "auto",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    maxAge: SESSION_IDLE_MS,
  },
});
