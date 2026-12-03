import "dotenv/config";
import app from "./app.js";
import { prepareAuth } from "./config/initAuth.js";

const PORT = process.env.PORT || 5000;

// Prepara el login antes de iniciar el servidor.
try {
  await prepareAuth();
} catch (error) {
  console.error("No se pudo preparar el login (tabla users):", error.message);
}

app.listen(PORT, () => console.log(`API lista en http://localhost:${PORT}`));
