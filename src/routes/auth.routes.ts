import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { signToken } from "../lib/jwt";
import { requireAuth } from "../middleware/auth";
import { registerSchema, loginSchema } from "../validators/schemas";

const router = Router();

// POST /api/auth/register  -> registro público (siempre crea rol CLIENTE)
router.post("/register", async (req, res, next) => {
  try {
    const { nombre, email, password } = registerSchema.parse(req.body);

    const existe = await prisma.user.findUnique({ where: { email } });
    if (existe) {
      return res.status(409).json({ error: "El email ya está registrado." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { nombre, email, passwordHash, role: "CLIENTE" },
    });

    const token = signToken({ sub: user.id, role: user.role, nombre: user.nombre, email: user.email });
    return res.status(201).json({
      token,
      user: { id: user.id, nombre: user.nombre, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "Credenciales inválidas." });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Credenciales inválidas." });
    }

    const token = signToken({ sub: user.id, role: user.role, nombre: user.nombre, email: user.email });
    return res.json({
      token,
      user: { id: user.id, nombre: user.nombre, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me  -> datos del usuario autenticado
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: { id: true, nombre: true, email: true, role: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: "Usuario no encontrado." });
    return res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
