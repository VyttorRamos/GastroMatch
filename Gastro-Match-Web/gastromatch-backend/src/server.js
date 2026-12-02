require("dotenv").config();

const app = require("./app");
const prisma = require("./config/prisma");
const { seedDatabase } = require("../prisma/seed");
const PORT = Number(process.env.PORT || 3000);

async function start() {
  try {
    if (process.env.NODE_ENV === "production") {
      if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
        throw new Error("DATABASE_URL e JWT_SECRET são obrigatórios em produção.");
      }
      await prisma.$connect();
    } else {
      await prisma.__connectWithFallback();
      await seedDatabase({ skipConnect: true });
    }
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`GastroMatch API rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Erro ao iniciar servidor:", error);
    process.exit(1);
  }
}

start();
