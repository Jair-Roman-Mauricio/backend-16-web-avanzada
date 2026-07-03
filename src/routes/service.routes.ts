import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { serviceSchema } from "../validators/schemas";

const router = Router();

// GET /api/services  -> listado (público). ?soloActivos=true filtra activos.
router.get("/", async (req, res, next) => {
  try {
    const soloActivos = req.query.soloActivos === "true";
    const services = await prisma.service.findMany({
      where: soloActivos ? { activo: true } : undefined,
      orderBy: { createdAt: "desc" },
    });
    return res.json({ services });
  } catch (err) {
    next(err);
  }
});

// GET /api/services/:id
router.get("/:id", async (req, res, next) => {
  try {
    const service = await prisma.service.findUnique({ where: { id: req.params.id } });
    if (!service) return res.status(404).json({ error: "Servicio no encontrado." });
    return res.json({ service });
  } catch (err) {
    next(err);
  }
});

// POST /api/services  -> crear (OPERADOR | ADMIN)
router.post("/", requireAuth, requireRole("OPERADOR", "ADMIN"), async (req, res, next) => {
  try {
    const data = serviceSchema.parse(req.body);
    const service = await prisma.service.create({ data });
    return res.status(201).json({ service });
  } catch (err) {
    next(err);
  }
});

// PUT /api/services/:id  -> editar (OPERADOR | ADMIN)
router.put("/:id", requireAuth, requireRole("OPERADOR", "ADMIN"), async (req, res, next) => {
  try {
    const data = serviceSchema.partial().parse(req.body);
    const service = await prisma.service.update({ where: { id: req.params.id }, data });
    return res.json({ service });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/services/:id  -> eliminar (ADMIN)
router.delete("/:id", requireAuth, requireRole("ADMIN"), async (req, res, next) => {
  try {
    await prisma.service.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
