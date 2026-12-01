import { z } from "zod";

// DTO de entrada del inicio de sesión.
// Aquí NO se revisa la longitud mínima de la contraseña: eso se exige al crear la
// cuenta. Al iniciar sesión solo comprobamos que lleguen los dos datos.
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(128),
});
