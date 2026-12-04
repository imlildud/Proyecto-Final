import { Router } from "express";
import {
  getCurrentUser,
  login,
  logout,
} from "../controllers/authController.js";

const authApi = Router();

// useProductStore.login() -> POST /api/auth/login -> authController.login().
authApi.post("/login", login);

// useProductStore.logout() -> POST /api/auth/logout -> authController.logout().
authApi.post("/logout", logout);

// useProductStore.fetchMe() -> GET /api/auth/me -> authController.getCurrentUser().
authApi.get("/me", getCurrentUser);

export default authApi;
