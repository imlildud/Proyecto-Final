import "dotenv/config";
import pg from "pg";

if (!process.env.DATABASE_URL) {
  console.error(
    "Falta DATABASE_URL. Crea el archivo backend/.env (copia de .env.example) y reinicia."
  );
  process.exit(1);
}

// Pool de conexiones. Funciona igual con el Postgres local de Docker y con Neon:
// para Neon basta usar su cadena de conexión terminada en ?sslmode=require
// (el SSL lo toma de la propia cadena, no hay que tocar nada más aquí).
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  // Neon suspende la base cuando no se usa; la primera consulta puede tardar unos segundos
  connectionTimeoutMillis: 15000,
});

// Si Neon cierra una conexión que estaba inactiva, pg emite un "error" en el pool.
// Sin este manejador Node lo toma como excepción sin atrapar y se cae toda la API.
pool.on("error", (err) => {
  console.error("Conexión inactiva con error (el pool abrirá otra):", err.message);
});
