import "dotenv/config";
import app from "./app.js";
import { prepareAuth } from "./config/initAuth.js";

const PORT = process.env.PORT || 5000;

// Antes de recibir peticiones: crea la tabla de usuarios (si falta) y las cuentas
// iniciales. Si la base no responde, el servidor arranca igual (la consulta pública
// y /api/health lo dirán) y el error queda en el log.
try {
  await prepareAuth();
} catch (error) {
  console.error("No se pudo preparar el login (tabla users):", error.message);
}

app.listen(PORT, () => console.log(`API lista en http://localhost:${PORT}`));
