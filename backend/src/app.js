import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import productRoutes from "./routes/productRoutes.js";
import systemRoutes from "./routes/systemRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { readOnlyGuard } from "./middleware/readOnly.js";
import { sessionMiddleware } from "./middleware/session.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Si Render (o cualquier hosting) está delante, así Express ve la IP y el https reales
app.set("trust proxy", 1);

app.use(express.json());
// credentials: true permite que la cookie de sesión viaje si React y la API están en orígenes distintos
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        // Las imágenes de los productos vienen de URLs externas (picsum, unsplash...);
        // con la política por defecto de helmet el navegador las bloquearía.
        "img-src": ["'self'", "data:", "https:"],
        // Evita que al probar la compilación en http://localhost el navegador intente pedir todo por https
        "upgrade-insecure-requests": null,
      },
    },
  })
);
app.use(morgan("dev"));

// Sesión con cookie: identifica a quien inició sesión (login con roles)
app.use("/api", sessionMiddleware);

// Con READ_ONLY=true bloquea POST/PUT/DELETE en toda la API (HU05).
// Es un interruptor general de emergencia; los permisos por rol se revisan en productRoutes.
app.use("/api", readOnlyGuard);

app.use("/api", systemRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);

// Cualquier otra ruta /api responde JSON, no la página de React
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Ruta no encontrada" });
});

// Si existe la compilación de React (frontend/dist), Express la sirve y así
// catálogo y API quedan en la misma URL (un solo servicio en Render).
const distPath = path.resolve(__dirname, "../../frontend/dist");
if (fs.existsSync(path.join(distPath, "index.html"))) {
  app.use(express.static(distPath));
  // Rutas de React Router (/product/3, etc.): al recargar, devolvemos index.html
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    res.sendFile(path.join(distPath, "index.html"));
  });
}

export default app;
