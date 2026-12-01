import { create } from "zustand";
import axios from "axios";

// En desarrollo Vite redirige /api al backend; en despliegue se usa VITE_API_URL
const API = import.meta.env.VITE_API_URL || "";

// Para que la cookie de sesión (login) viaje en las peticiones.
// Con la misma URL para React y la API (Vite con proxy, o Render) ya viaja sola;
// esto solo hace falta si algún día se usan dos direcciones distintas.
axios.defaults.withCredentials = true;

// Si una operación de escritura responde 401, la sesión se venció: limpiamos al usuario
// y devolvemos un mensaje claro. Si no fue 401, devuelve null.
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
  // Modo solo consulta (HU05). Arranca en true por seguridad: los botones de
  // escritura solo aparecen cuando la API confirma que se puede escribir.
  readOnly: true,

  // Login con roles. user es { id, email, role } o null si nadie inició sesión.
  user: null,
  // false hasta que la API responde quién es el usuario (evita parpadeos en pantalla)
  authChecked: false,

  // Pregunta a la API si el catálogo es de solo consulta (GET /api/config)
  fetchConfig: async () => {
    try {
      const response = await axios.get(`${API}/api/config`);
      set({ readOnly: Boolean(response.data.data.readOnly) });
    } catch (err) {
      set({ readOnly: true });
    }
  },

  // Pregunta a la API quién tiene la sesión abierta (GET /api/auth/me)
  fetchMe: async () => {
    try {
      const response = await axios.get(`${API}/api/auth/me`);
      set({ user: response.data.data, authChecked: true });
    } catch (err) {
      set({ user: null, authChecked: true });
    }
  },

  // Iniciar sesión (POST /api/auth/login)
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

  // Cerrar sesión (POST /api/auth/logout)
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

  // Acción para registrar un nuevo producto 
  createProduct: async (newProduct) => {
    try {
      const response = await axios.post(`${API}/api/products`, newProduct);
      const created = response.data.data;

      set((state) => ({
        products: [created, ...state.products],
      }));

      return { success: true };
    } catch (err) {
      // Capturamos el mensaje de error enviado por Zod o el servidor
      const message =
        mensajeSiSesionVencio(err, set) ||
        err.response?.data?.message ||
        "No se pudo registrar el producto";
      const fieldErrors = err.response?.data?.errors || null;
      return { success: false, message, fieldErrors };
    }
  },

  // Acción para cargar un producto por su ID y precargar el formulario de edición (Jornada 3 - HU03)
  fetchProductById: async (id) => {
    try {
      const response = await axios.get(`${API}/api/products/${id}`);
      return { success: true, data: response.data.data };
    } catch (err) {
      // 404 si el ID no existe; devolvemos el mensaje para mostrarlo en la vista
      const message =
        err.response?.data?.message || "No se pudo cargar el producto";
      return { success: false, message };
    }
  },

  // Acción para guardar el formulario completo de un producto (Jornada 3 - HU03)
  updateProduct: async (id, updatedProduct) => {
    try {
      const response = await axios.put(`${API}/api/products/${id}`, updatedProduct);
      const updated = response.data.data;

      // Solo reemplazamos el producto en memoria si el servidor confirmó el cambio;
      // si falla, el catálogo conserva el último dato confirmado
      set((state) => ({
        products: state.products.map((p) => (p.id === updated.id ? updated : p)),
      }));

      return { success: true };
    } catch (err) {
      // Capturamos el mensaje de error enviado por Zod o el servidor
      const message =
        mensajeSiSesionVencio(err, set) ||
        err.response?.data?.message ||
        "No se pudo actualizar el producto";
      const fieldErrors = err.response?.data?.errors || null;
      return { success: false, message, fieldErrors };
    }
  },

  // Acción para eliminar un producto por su ID 
  deleteProduct: async (id) => {
    try {
      await axios.delete(`${API}/api/products/${id}`);

      // Solo quitamos el producto del catálogo en memoria si el servidor confirmó la baja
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

// ¿Puede esta persona crear, editar y eliminar? Solo un admin con sesión y con el
// catálogo en modo de escritura. Es solo para mostrar u ocultar botones:
// el permiso real lo comprueba siempre la API.
export const useCanWrite = () =>
  useProductStore((state) => !state.readOnly && state.user?.role === "admin");
