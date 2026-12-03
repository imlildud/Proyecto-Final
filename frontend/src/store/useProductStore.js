import { create } from "zustand";
import axios from "axios";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

axios.defaults.withCredentials = true;

// Limpia el usuario si la sesión venció.
const mensajeSiSesionVencio = (err, set) => {
  if (err.response?.status === 401) {
    set({ user: null });
    return "Tu sesión expiró. Inicia sesión de nuevo.";
  }
  return null;
};

export const useProductStore = create((set) => ({
  products: [],
  loading: false,
  error: null,
  // Se habilita la escritura solo cuando la API lo confirma.
  readOnly: true,

  user: null,
  authChecked: false,

  fetchConfig: async () => {
    try {
      const response = await axios.get(`${API}/api/config`);
      set({ readOnly: Boolean(response.data.data.readOnly) });
    } catch (err) {
      set({ readOnly: true });
    }
  },

  fetchMe: async () => {
    try {
      const response = await axios.get(`${API}/api/auth/me`);
      set({ user: response.data.data, authChecked: true });
    } catch (err) {
      set({ user: null, authChecked: true });
    }
  },

  login: async (email, password) => {
    try {
      const response = await axios.post(`${API}/api/auth/login`, { email, password });
      set({ user: response.data.data, authChecked: true });
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || "No se pudo iniciar sesión";
      return { success: false, message };
    }
  },

  logout: async () => {
    try {
      await axios.post(`${API}/api/auth/logout`);
    } finally {
      set({ user: null });
    }
  },

  fetchProducts: async () => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API}/api/products`);
      set({ products: response.data.data, loading: false });
    } catch (err) {
      set({ error: "No se pudo cargar el catálogo", loading: false });
    }
  },

  createProduct: async (newProduct) => {
    try {
      const response = await axios.post(`${API}/api/products`, newProduct);
      const created = response.data.data;

      set((state) => ({
        products: [created, ...state.products],
      }));

      return { success: true };
    } catch (err) {
      const message =
        mensajeSiSesionVencio(err, set) ||
        err.response?.data?.message ||
        "No se pudo registrar el producto";
      const fieldErrors = err.response?.data?.errors || null;
      return { success: false, message, fieldErrors };
    }
  },

  fetchProductById: async (id) => {
    try {
      const response = await axios.get(`${API}/api/products/${id}`);
      return { success: true, data: response.data.data };
    } catch (err) {
      const message =
        err.response?.data?.message || "No se pudo cargar el producto";
      return { success: false, message };
    }
  },

  updateProduct: async (id, updatedProduct) => {
    try {
      const response = await axios.put(`${API}/api/products/${id}`, updatedProduct);
      const updated = response.data.data;

      set((state) => ({
        products: state.products.map((p) => (p.id === updated.id ? updated : p)),
      }));

      return { success: true };
    } catch (err) {
      const message =
        mensajeSiSesionVencio(err, set) ||
        err.response?.data?.message ||
        "No se pudo actualizar el producto";
      const fieldErrors = err.response?.data?.errors || null;
      return { success: false, message, fieldErrors };
    }
  },

  deleteProduct: async (id) => {
    try {
      await axios.delete(`${API}/api/products/${id}`);

      set((state) => ({
        products: state.products.filter((p) => p.id !== id),
      }));

      return { success: true };
    } catch (err) {
      const message =
        mensajeSiSesionVencio(err, set) ||
        err.response?.data?.message ||
        "No se pudo eliminar el producto";
      return { success: false, message };
    }
  },
}));

// Solo controla los botones; la API valida los permisos.
export const useCanWrite = () =>
  useProductStore((state) => !state.readOnly && state.user?.role === "admin");
