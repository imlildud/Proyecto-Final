// Crea un usuario desde la terminal (sirve en local o apuntando a Neon con DATABASE_URL).
//
//   npm run user:create -- correo@ejemplo.com admin
//   npm run user:create -- otra@ejemplo.com visitante
//
// La contraseña se toma de la variable NEW_USER_PASSWORD o, si no existe, se pregunta.
// (No se pasa como argumento para que no quede guardada en el historial de la terminal.)
import "dotenv/config";
import readline from "node:readline/promises";
import { pool } from "../src/config/db.js";
import { ensureUsersTable, createUserIfMissing, ROLES } from "../src/config/initAuth.js";

const [email, role] = process.argv.slice(2);
if (!email || !ROLES.includes(role)) {
  console.error(`Uso: npm run user:create -- <correo> <${ROLES.join("|")}>`);
  process.exit(1);
}

let password = process.env.NEW_USER_PASSWORD;
if (!password) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question("Contraseña (mínimo 12 caracteres): ");
  rl.close();
}

try {
  await ensureUsersTable();
  const creado = await createUserIfMissing(email, password, role);
  console.log(creado ? `Usuario creado: ${email} (${role})` : `Ya existía un usuario con el correo ${email}; no se cambió nada.`);
} catch (error) {
  console.error("No se pudo crear el usuario:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
