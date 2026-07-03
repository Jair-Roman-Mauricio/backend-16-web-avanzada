import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("Password123", 10);

  // Usuarios demo (uno por rol)
  const usuarios = [
    { nombre: "Administrador", email: "admin@reservas.com", role: Role.ADMIN },
    { nombre: "Operador Uno", email: "operador@reservas.com", role: Role.OPERADOR },
    { nombre: "Cliente Demo", email: "cliente@reservas.com", role: Role.CLIENTE },
  ];

  for (const u of usuarios) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash: password },
    });
  }

  // Servicios de ejemplo
  const servicios = [
    { nombre: "Corte de Cabello", descripcion: "Corte profesional para dama o caballero.", duracionMin: 30, precio: 150 },
    { nombre: "Consulta Médica General", descripcion: "Consulta de medicina general con especialista.", duracionMin: 45, precio: 400 },
    { nombre: "Sesión de Masaje", descripcion: "Masaje relajante de cuerpo completo.", duracionMin: 60, precio: 550 },
    { nombre: "Asesoría Legal", descripcion: "Asesoría jurídica personalizada.", duracionMin: 60, precio: 800 },
  ];

  for (const s of servicios) {
    const existe = await prisma.service.findFirst({ where: { nombre: s.nombre } });
    if (!existe) {
      await prisma.service.create({ data: s });
    }
  }

  console.log("Seed completado. Usuarios demo (password: Password123):");
  usuarios.forEach((u) => console.log(`  - ${u.role}: ${u.email}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
