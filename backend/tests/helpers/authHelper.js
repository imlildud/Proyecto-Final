// Helpers para crear usuarios de prueba y mantener su sesión.
import crypto from "node:crypto";
import request from "supertest";
import app from "../../src/app.js";
import { ensureUsersTable } from "../../src/config/initAuth.js";
import { hashPassword } from "../../src/utils/password.js";
import Session from "../../src/models/Session.js";
import User from "../../src/models/User.js";

export const PASSWORD_DE_PRUEBA = "clave-de-prueba-larga-123";

const creados = [];

export async function prepararUsuarios() {
  await ensureUsersTable();
}

export async function crearUsuarioDePrueba(role) {
  const email = `prueba-${role}-${crypto.randomBytes(6).toString("hex")}@test.local`;
  const hash = await hashPassword(PASSWORD_DE_PRUEBA);
  const user = await User.create({ email, passwordHash: hash, role });
  creados.push(user.id);
  return { id: user.id, email, password: PASSWORD_DE_PRUEBA };
}

export async function iniciarSesion(usuario) {
  const agente = request.agent(app);
  const res = await agente.post("/api/auth/login").send({ email: usuario.email, password: usuario.password });
  if (res.status !== 200) throw new Error(`No se pudo iniciar sesión en la prueba (${res.status})`);
  return agente;
}

export async function limpiarUsuarios() {
  if (creados.length === 0) return;
  const sessions = await Session.findAll({
    attributes: ["sessionId", "sessionData"],
  });
  const sessionIds = sessions
    .filter(({ sessionData }) => creados.includes(Number(sessionData.userId)))
    .map(({ sessionId }) => sessionId);
  if (sessionIds.length) {
    await Session.destroy({ where: { sessionId: sessionIds } });
  }
  await User.destroy({ where: { id: creados } });
  creados.length = 0;
}
