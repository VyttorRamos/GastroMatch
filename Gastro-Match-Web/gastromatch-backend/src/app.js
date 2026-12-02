const express = require("express");
const cors = require("cors");
const path = require("node:path");

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.post("/api/payments/mercado-pago/webhook", require("./utils/mercadoPagoCheckout").webhook);
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "GastroMatch API", timestamp: new Date().toISOString() });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/recipes", require("./routes/recipeRoutes"));
app.use("/api/reviews", require("./routes/reviewRoutes"));
app.use("/api/favorites", require("./routes/favoriteRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/chefs", require("./routes/chefRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));

app.use("/api", (req, res) => res.status(404).json({ message: "Rota não encontrada." }));

if (process.env.SERVE_FRONTEND === "true") {
  const frontend = path.resolve(__dirname, "../../gastromatch-frontend/dist");
  app.use(express.static(frontend));
}

app.use((req, res) => res.status(404).json({ message: "Rota não encontrada." }));

module.exports = app;