import "dotenv/config";
import { pool, sequelize } from "../src/config/db.js";
import Product from "../src/models/Product.js";
import "../src/models/User.js";

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL. Crea backend/.env (copia de .env.example).");
  process.exit(1);
}

try {
  await sequelize.sync();
  const total = await Product.count();

  if (total === 0) {
    await Product.bulkCreate([
      {
        name: "Teclado mecánico",
        price: 899,
        image: "https://picsum.photos/seed/teclado/400/300",
      },
      {
        name: "Mouse inalámbrico",
        price: 349.5,
        image: "https://picsum.photos/seed/mouse/400/300",
      },
    ]);
  }

  console.log(`Esquema aplicado con Sequelize. Productos en la tabla: ${await Product.count()}`);
} catch (err) {
  console.error("No se pudo preparar la base de datos:", err.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
  await pool.end();
}
