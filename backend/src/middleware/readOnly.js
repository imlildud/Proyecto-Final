// Bloquea las escrituras cuando READ_ONLY=true.

const METODOS_DE_LECTURA = new Set(["GET", "HEAD", "OPTIONS"]);

export const isReadOnly = () =>
  String(process.env.READ_ONLY || "").trim().toLowerCase() === "true";

export function readOnlyGuard(req, res, next) {
  if (isReadOnly() && !METODOS_DE_LECTURA.has(req.method)) {
    return res.status(403).json({
      success: false,
      message: "El catálogo publicado es de solo consulta",
    });
  }
  next();
}
