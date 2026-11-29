import { Router } from "express";
import { pool } from "../config/db.js";
import { isReadOnly } from "../middleware/readOnly.js";

const router = Router();

// GET /api/health -> sirve para comprobar que la API está viva y llega a PostgreSQL
// (también se puede usar como "Health Check Path" en Render)
router.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ success: true, status: "ok", database: "connected" });
  } catch (error) {
    console.error("Error en /api/health:", error.message);
    res.status(503).json({ success: false, status: "error", database: "unreachable" });
  }
});

// GET /api/config -> el frontend lo consulta para saber si debe ocultar los botones de escritura
router.get("/config", (req, res) => {
  res.status(200).json({ success: true, data: { readOnly: isReadOnly() } });
});

export default router;
