import "dotenv/config";
import pg from "pg";
import { Sequelize } from "sequelize";

if (!process.env.DATABASE_URL) {
  console.error(
    "Falta DATABASE_URL. Crea el archivo backend/.env (copia de .env.example) y reinicia."
  );
  process.exit(1);
}

// El SSL de Neon se configura en DATABASE_URL.
export const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  logging: false,
  pool: {
    max: 8,
    idle: 30000,
    acquire: 15000,
  },
});

// connect-pg-simple utiliza este pool para guardar las sesiones.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

// Evita que un error en una conexión inactiva detenga la API.
pool.on("error", (err) => {
  console.error("Conexión inactiva con error (el pool abrirá otra):", err.message);
});
