// Crea las tablas de los modelos y las cuentas iniciales.
import { sequelize } from "./db.js";
import User from "../models/User.js";
import { hashPassword, validateNewPassword } from "../utils/password.js";

export const ROLES = ["admin", "visitante"];

export async function ensureUsersTable() {
  await sequelize.sync();
}

// Crea el usuario solo si el correo aún no existe.
export async function createUserIfMissing(email, password, role) {
  if (!ROLES.includes(role)) throw new Error(`Rol inválido: ${role}`);
  const correo = String(email).trim().toLowerCase();
  const problema = validateNewPassword(password);
  if (problema) throw new Error(problema);

  const [, created] = await User.findOrCreate({
    where: { email: correo },
    defaults: { passwordHash: await hashPassword(password), role },
  });
  return created;
}

// Cuentas iniciales configuradas con variables de entorno.
//   ADMIN_EMAIL / ADMIN_PASSWORD        -> rol admin
//   VISITOR_EMAIL / VISITOR_PASSWORD    -> rol visitante (opcional)
// No modifica cuentas existentes.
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
