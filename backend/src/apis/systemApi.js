import { Router } from "express";
import { getHealth, getSystemConfig } from "../controllers/systemController.js";

const systemApi = Router();

// Render -> GET /api/health -> systemController.getHealth().
systemApi.get("/health", getHealth);

// useProductStore.fetchConfig() -> GET /api/config -> systemController.getSystemConfig().
systemApi.get("/config", getSystemConfig);

export default systemApi;
