import { z } from "zod";

export const registerSchema = z.object({
  nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
});

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export const serviceSchema = z.object({
  nombre: z.string().min(2, "El nombre es obligatorio"),
  descripcion: z.string().min(5, "La descripción es obligatoria"),
  duracionMin: z.coerce.number().int().positive("La duración debe ser mayor a 0"),
  precio: z.coerce.number().nonnegative("El precio no puede ser negativo"),
  activo: z.boolean().optional(),
});

export const createReservationSchema = z.object({
  serviceId: z.string().min(1, "El servicio es obligatorio"),
  fecha: z.coerce.date().refine((d) => d.getTime() > Date.now(), {
    message: "La fecha debe ser futura",
  }),
  nota: z.string().max(500).optional(),
});

export const updateEstadoSchema = z.object({
  estado: z.enum(["PENDIENTE", "CONFIRMADA", "CANCELADA", "COMPLETADA"]),
  nota: z.string().max(500).optional(),
});
