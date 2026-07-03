import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { createReservationSchema, updateEstadoSchema } from "../validators/schemas";

const router = Router();

// Todas las rutas de reservas requieren autenticación.
router.use(requireAuth);

// GET /api/reservations
//  - CLIENTE: solo sus reservas
//  - OPERADOR | ADMIN: todas
router.get("/", async (req, res, next) => {
  try {
    const esStaff = req.user!.role === "OPERADOR" || req.user!.role === "ADMIN";
    const reservations = await prisma.reservation.findMany({
      where: esStaff ? undefined : { userId: req.user!.sub },
      include: {
        service: true,
        user: { select: { id: true, nombre: true, email: true } },
      },
      orderBy: { fecha: "desc" },
    });
    return res.json({ reservations });
  } catch (err) {
    next(err);
  }
});

// POST /api/reservations  -> crear (CLIENTE crea la suya; staff también puede)
router.post("/", async (req, res, next) => {
  try {
    const { serviceId, fecha, nota } = createReservationSchema.parse(req.body);

    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || !service.activo) {
      return res.status(400).json({ error: "El servicio no existe o no está disponible." });
    }

    const reservation = await prisma.reservation.create({
      data: {
        serviceId,
        fecha,
        nota,
        userId: req.user!.sub,
        estado: "PENDIENTE",
        historial: {
          create: { aEstado: "PENDIENTE", cambiadoPorId: req.user!.sub, nota: "Reserva creada" },
        },
      },
      include: { service: true },
    });

    return res.status(201).json({ reservation });
  } catch (err) {
    next(err);
  }
});

// GET /api/reservations/:id  -> detalle (dueño o staff)
router.get("/:id", async (req, res, next) => {
  try {
    const reservation = await prisma.reservation.findUnique({
      where: { id: req.params.id },
      include: {
        service: true,
        user: { select: { id: true, nombre: true, email: true } },
      },
    });
    if (!reservation) return res.status(404).json({ error: "Reserva no encontrada." });

    const esStaff = req.user!.role === "OPERADOR" || req.user!.role === "ADMIN";
    if (!esStaff && reservation.userId !== req.user!.sub) {
      return res.status(403).json({ error: "No puedes ver esta reserva." });
    }
    return res.json({ reservation });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/reservations/:id/estado  -> confirmar / cancelar / completar (OPERADOR | ADMIN)
router.patch("/:id/estado", requireRole("OPERADOR", "ADMIN"), async (req, res, next) => {
  try {
    const { estado, nota } = updateEstadoSchema.parse(req.body);

    const actual = await prisma.reservation.findUnique({ where: { id: req.params.id } });
    if (!actual) return res.status(404).json({ error: "Reserva no encontrada." });

    const reservation = await prisma.reservation.update({
      where: { id: req.params.id },
      data: {
        estado,
        historial: {
          create: {
            deEstado: actual.estado,
            aEstado: estado,
            nota: nota ?? null,
            cambiadoPorId: req.user!.sub,
          },
        },
      },
      include: { service: true },
    });

    return res.json({ reservation });
  } catch (err) {
    next(err);
  }
});

// GET /api/reservations/:id/historial  -> historial de atención (dueño o staff)
router.get("/:id/historial", async (req, res, next) => {
  try {
    const reservation = await prisma.reservation.findUnique({ where: { id: req.params.id } });
    if (!reservation) return res.status(404).json({ error: "Reserva no encontrada." });

    const esStaff = req.user!.role === "OPERADOR" || req.user!.role === "ADMIN";
    if (!esStaff && reservation.userId !== req.user!.sub) {
      return res.status(403).json({ error: "No puedes ver este historial." });
    }

    const historial = await prisma.reservationHistory.findMany({
      where: { reservationId: req.params.id },
      include: { cambiadoPor: { select: { id: true, nombre: true, role: true } } },
      orderBy: { createdAt: "asc" },
    });
    return res.json({ historial });
  } catch (err) {
    next(err);
  }
});

export default router;
