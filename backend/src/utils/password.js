// Contraseñas: nunca se guardan en texto plano, solo un hash lento con sal única.
//
// Usamos scrypt, que viene incluido en Node (módulo "crypto"), así que no hace
// falta instalar nada extra. La guía de OWASP (Password Storage Cheat Sheet)
// recomienda Argon2id y acepta scrypt cuando Argon2id no está disponible, con
// alguna de estas configuraciones: N=2^17 r=8 p=1, N=2^16 r=8 p=2, N=2^15 r=8 p=3...
// Aquí usamos N=2^15, r=8, p=3 (32 MiB de memoria por hash), que es de las más
// ligeras y cabe bien en el plan gratuito de Render.
//
// El hash se guarda con sus parámetros, así se puede subir el costo en el futuro:
//   scrypt$N$r$p$sal(base64)$hash(base64)
import crypto from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);

const N = 2 ** 15;
const R = 8;
const P = 3;
const KEY_LENGTH = 64;
// scrypt necesita ~128*N*r bytes (32 MiB); le damos el doble de margen
const MAX_MEMORY = 128 * N * R * 2;

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

// Reglas para CREAR una contraseña (OWASP: pedir una longitud mínima y permitir
// contraseñas largas; sin reglas raras de mayúsculas/símbolos).
export function validateNewPassword(password) {
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `La contraseña no puede pasar de ${PASSWORD_MAX_LENGTH} caracteres.`;
  }
  return null;
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH, { N, r: R, p: P, maxmem: MAX_MEMORY });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [algo, n, r, p, saltB64, hashB64] = String(stored).split("$");
    if (algo !== "scrypt") return false;
    const salt = Buffer.from(saltB64, "base64");
    const expected = Buffer.from(hashB64, "base64");
    const actual = await scrypt(password, salt, expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: 128 * Number(n) * Number(r) * 2,
    });
    // Comparación en tiempo constante (no se usa === para no filtrar información)
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

// Cuando el correo no existe hacemos el mismo trabajo que si existiera, para que
// el tiempo de respuesta no delate qué correos tienen cuenta (OWASP, Authentication).
let dummyHash;
export async function verifyDummyPassword(password) {
  dummyHash ??= await hashPassword(crypto.randomBytes(16).toString("hex"));
  await verifyPassword(password, dummyHash);
}
