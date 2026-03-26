import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function prismaConnect() {
  try {
    await prisma.$connect();
    console.log("✅ DB conectado com sucesso!");
  } catch (error) {
    console.error("🚨 erro ao conectar no banco", error);
  }
}

export default prisma;
