import { z } from "zod";

export const createProductSchema = z.object({
  name: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(1, "El nombre no puede estar vacío"),
  price: z.coerce
    .number({ invalid_type_error: "El precio debe ser un número" })
    .positive("El precio debe ser mayor a 0"),
  image: z
    .string({ required_error: "La URL de la imagen es obligatoria" })
    .trim()
    .url("Debe ser una URL válida (ej. https://...)"),
});