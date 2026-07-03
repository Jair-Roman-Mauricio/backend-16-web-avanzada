import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

/** Manejador de errores centralizado. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Datos inválidos",
      detalles: err.errors.map((e) => ({ campo: e.path.join("."), mensaje: e.message })),
    });
  }

  console.error("Error no controlado:", err);
  const mensaje = err instanceof Error ? err.message : "Error interno del servidor";
  return res.status(500).json({ error: mensaje });
}
