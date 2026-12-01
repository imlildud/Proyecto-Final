// Prepara la base para el login: crea la tabla de usuarios si no existe y, si hay
// variables de entorno, crea las cuentas iniciales (admin y visitante).
// Se ejecuta al arrancar el servidor (server.js). Es seguro correrlo varias veces.
import { pool } from "./db.js";
import { hashPassword, validateNewPassword } from "../utils/password.js";

export const ROLES = ["admin", "visitante"];

export async function ensureUsersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      email         VARCHAR(255) NOT NULL UNIQUE CHECK (email = LOWER(email)),
      password_hash TEXT         NOT NULL,
      role          VARCHAR(20)  NOT NULL CHECK (role IN ('admin', 'visitante')),
      created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
    )
  `);
}

// Crea un usuario si ese correo todavía no existe. Devuelve true si lo creó.
export async function createUserIfMissing(email, password, role) {
  if (!ROLES.includes(role)) throw new Error(`Rol inválido: ${role}`);
  const correo = String(email).trim().toLowerCase();
  const problema = validateNewPassword(password);
  if (problema) throw new Error(problema);

  const existe = await pool.query("SELECT 1 FROM users WHERE email = $1", [correo]);
  if (existe.rowCount > 0) return false;

  const hash = await hashPassword(password);
  await pool.query("INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3)", [
    correo,
    hash,
    role,
  ]);
  return true;
}

// Cuentas iniciales a partir de variables de entorno (útiles en Render, donde no hay terminal):
//   ADMIN_EMAIL / ADMIN_PASSWORD        -> rol admin
//   VISITOR_EMAIL / VISITOR_PASSWORD    -> rol visitante (opcional)
// Solo crea la cuenta si ese correo no existe; nunca cambia la contraseña de una cuenta existente.
export async function bootstrapUsers() {
  const cuentas = [
    ["ADMIN_EMAIL", "ADMIN_PASSWORD", "admin"],
    ["VISITOR_EMAIL", "VISITOR_PASSWORD", "visitante"],
  ];
  for (const [envCorreo, envClave, rol] of cuentas) {
    const correo = process.env[envCorreo];
    const clave = process.env[envClave];
    if (!correo && !clave) continue;
    if (!correo || !clave) {
      console.warn(`AVISO: ${envCorreo} y ${envClave} deben definirse juntas. Se omite la cuenta ${rol}.`);
      continue;
    }
    try {
      const creada = await createUserIfMissing(correo, clave, rol);
      if (creada) console.log(`Cuenta inicial creada: ${correo} (${rol})`);
    } catch (error) {
      console.warn(`AVISO: no se creó la cuenta ${rol}: ${error.message}`);
    }
  }
}

export async function prepareAuth() {
  await ensureUsersTable();
  await bootstrapUsers();
}
