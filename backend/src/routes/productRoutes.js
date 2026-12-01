import { Router } from "express";
// Agregamos createProduct a la importación existente
import { getProducts, createProduct, getProductById, updateProduct, deleteProduct } from "../controllers/productController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
const router = Router();

// Consulta pública: cualquiera puede ver el catálogo, sin iniciar sesión
router.get("/", getProducts);
router.get("/:id", getProductById);

// Desde aquí, TODO lo que se declare exige sesión (401) y rol admin (403).
// Si algún día se agrega otra ruta debajo, queda protegida por defecto.
router.use(requireAuth, requireRole("admin"));

// Ruta para registrar un nuevo producto (Jornada 2)
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;
