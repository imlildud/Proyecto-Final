// Ayudas para las pruebas con login: crean usuarios de prueba directamente en la base
// y devuelven un "agente" de SuperTest que conserva la cookie de sesión entre peticiones.
import crypto from "node:crypto";
import request from "supertest";
import app from "../../src/app.js";
import { pool } from "../../src/config/db.js";
import { ensureUsersTable } from "../../src/config/initAuth.js";
import { hashPassword } from "../../src/utils/password.js";

export const PASSWORD_DE_PRUEBA = "clave-de-prueba-larga-123";

const creados = []; // ids de los usuarios creados, para limpiarlos al final

export async function prepararUsuarios() {
  await ensureUsersTable();
}

export async function crearUsuarioDePrueba(role) {
  const email = `prueba-${role}-${crypto.randomBytes(6).toString("hex")}@test.local`;
  const hash = await hashPassword(PASSWORD_DE_PRUEBA);
  const { rows } = await pool.query(
    "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id",
    [email, hash, role]
  );
  creados.push(rows[0].id);
  return { id: rows[0].id, email, password: PASSWORD_DE_PRUEBA };
}

// Agente que ya inició sesión con ese usuario
export async function iniciarSesion(usuario) {
  const agente = request.agent(app);
  const res = await agente.post("/api/auth/login").send({ email: usuario.email, password: usuario.password });
  if (res.status !== 200) throw new Error(`No se pudo iniciar sesión en la prueba (${res.status})`);
  return agente;
}

export async function limpiarUsuarios() {
  if (creados.length === 0) return;
  // Sesiones de esos usuarios (la tabla "session" guarda el JSON de la sesión)
  await pool.query(`DELETE FROM session WHERE (sess->>'userId')::int = ANY($1)`, [creados]).catch(() => {});
  await pool.query("DELETE FROM users WHERE id = ANY($1)", [creados]);
  creados.length = 0;
}
