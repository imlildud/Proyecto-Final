import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import productApi from "./apis/productApi.js";
import systemApi from "./apis/systemApi.js";
import authApi from "./apis/authApi.js";
import { readOnlyGuard } from "./middleware/readOnly.js";
import { sessionMiddleware } from "./middleware/session.js";

const app = express();
const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";

// Necesario para reconocer HTTPS detrás del proxy de Render.
app.set("trust proxy", 1);

app.use(express.json());
// Permite enviar cookies entre el frontend y la API.
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use((req, res, next) => {
  const isWriteRequest = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  const origin = req.get("Origin");

  if (isWriteRequest && origin && origin !== allowedOrigin) {
    return res.status(403).json({ success: false, message: "Origen no permitido" });
  }
  next();
});
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        // Permite cargar imágenes externas.
        "img-src": ["'self'", "data:", "https:"],
        // Evita forzar HTTPS en desarrollo local.
        "upgrade-insecure-requests": null,
      },
    },
  })
);
app.use(morgan("dev"));

app.use("/api", sessionMiddleware);

// Bloquea las escrituras de productos cuando READ_ONLY=true.
app.use("/api/products", readOnlyGuard);

app.use("/api", systemApi);
app.use("/api/auth", authApi);
app.use("/api/products", productApi);

app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Ruta no encontrada" });
});

export default app;
