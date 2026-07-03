import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import authRoutes from "./routes/auth.routes";
import serviceRoutes from "./routes/service.routes";
import reservationRoutes from "./routes/reservation.routes";
import { errorHandler } from "./middleware/error";

const app = express();

// Seguridad y utilidades
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",").map((o) => o.trim()) ?? "*",
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan("dev"));

// Healthcheck (usado por Railway)
app.get("/health", (_req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

// Info raíz
app.get("/", (_req, res) =>
  res.json({ name: "API Sistema de Reservas", version: "1.0.0", docs: "/api" })
);

// Rutas REST
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/reservations", reservationRoutes);

// 404
app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));

// Manejador de errores
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`API de Reservas escuchando en http://localhost:${PORT}`);
});
