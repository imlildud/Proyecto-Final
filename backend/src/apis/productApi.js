import { Router } from "express";
import {
  getProducts,
  createProduct,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const productApi = Router();

// useProductStore.fetchProducts() -> GET /api/products -> productController.getProducts().
productApi.get("/", getProducts);

// useProductStore.fetchProductById(id) -> GET /api/products/:id -> productController.getProductById().
productApi.get("/:id", getProductById);

// Desde aquí, las operaciones de escritura requieren sesión de administrador.
productApi.use(requireAuth, requireRole("admin"));

// useProductStore.createProduct(product) -> POST /api/products -> productController.createProduct().
productApi.post("/", createProduct);

// useProductStore.updateProduct(id, product) -> PUT /api/products/:id -> productController.updateProduct().
productApi.put("/:id", updateProduct);

// useProductStore.deleteProduct(id) -> DELETE /api/products/:id -> productController.deleteProduct().
productApi.delete("/:id", deleteProduct);

export default productApi;
