const { Prisma } = require("@prisma/client");
const prisma = require("../config/prisma");
const { checkoutMode, createCheckout, refreshCheckout } = require("../utils/mercadoPagoCheckout");

const orderRecipeInclude = {
  items: {
    include: {
      recipe: {
        include: {
          chef: true,
          category: true,
          ingredients: { include: { ingredient: true } },
          pdf: { select: { name: true } }
        }
      }
    }
  }
};

async function create(req, res) {
  try {
    const { items, paymentMethod = "PIX" } = req.body ?? {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "O pedido precisa ter itens." });
    }
    if (!["PIX", "CREDIT_CARD"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Forma de pagamento inválida." });
    }

    const lines = items.map((item) => ({
      recipeId: Number(item?.recipeId ?? item?.recipe?.id),
      quantity: Number(item?.quantity ?? 1),
      includeKit: item?.includeKit === true,
      includeDelivery: item?.includeDelivery === true
    }));
    if (lines.some(({ recipeId, quantity, includeKit, includeDelivery }) =>
      !Number.isSafeInteger(recipeId) || recipeId <= 0 || recipeId > 2147483647 ||
      !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 2147483647 ||
      (includeDelivery && !includeKit)
    )) {
      return res.status(400).json({ message: "Há um item inválido no pedido." });
    }

    const recipeIds = [...new Set(lines.map(({ recipeId }) => recipeId))];
    const recipes = await prisma.recipe.findMany({
      where: { id: { in: recipeIds } },
      select: { id: true, price: true, kitPrice: true, hasKit: true }
    });
    if (recipes.length !== recipeIds.length) {
      return res.status(400).json({ message: "Uma das receitas da sacola não está disponível." });
    }

    const prices = new Map(recipes.map((recipe) => [recipe.id, recipe]));
    if (lines.some(({ recipeId, includeKit }) => includeKit && !prices.get(recipeId).hasKit)) {
      return res.status(400).json({ message: "Uma das receitas da sacola não oferece kit de ingredientes." });
    }
    let total = new Prisma.Decimal(0);
    const orderItems = lines.map(({ recipeId, quantity, includeKit, includeDelivery }) => {
      const recipe = prices.get(recipeId);
      let unitPrice = recipe.price;
      if (includeKit) unitPrice = unitPrice.plus(recipe.kitPrice ?? "34.90");
      if (includeDelivery) unitPrice = unitPrice.plus("9.90");
      total = total.plus(unitPrice.times(quantity));
      return { recipeId, quantity, unitPrice };
    });
    if (total.gt("99999999.99")) {
      return res.status(400).json({ message: "O total do pedido excede o limite permitido." });
    }

    const mode = checkoutMode();
    if (mode === "unavailable") {
      return res.status(503).json({ message: "O checkout está indisponível." });
    }
    if (mode === "mercado_pago" && total.lte(0)) {
      return res.status(400).json({ message: "O pedido precisa ter um valor positivo." });
    }
    const order = await prisma.order.create({
      data: {
        userId: req.user.id,
        total,
        paymentProvider: mode === "mercado_pago" ? "MERCADO_PAGO" : "DEMO",
        status: mode === "mercado_pago" || paymentMethod === "PIX" ? "PENDING" : "PAID",
        items: { create: orderItems }
      },
      include: orderRecipeInclude
    });

    if (mode === "mercado_pago") {
      try {
        const url = await createCheckout(order);
        return res.status(201).json({ order, payment: { url, simulated: false } });
      } catch (error) {
        console.error("Erro ao iniciar checkout do Mercado Pago:", error.message);
        return res.status(502).json({ message: "Não foi possível abrir o checkout. Retome o pagamento em Meus Pedidos." });
      }
    }
    res.status(201).json({ order, payment: { method: paymentMethod, simulated: true } });
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    res.status(500).json({ message: "Erro ao processar pedido no banco de dados." });
  }
}

async function confirmPayment(req, res) {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isSafeInteger(orderId) || orderId <= 0 || orderId > 2147483647) {
      return res.status(400).json({ message: "Pedido inválido." });
    }

    const query = {
      where: { id: orderId, userId: req.user.id },
      include: orderRecipeInclude
    };
    let order = await prisma.order.findFirst(query);
    if (!order) return res.status(404).json({ message: "Pedido não encontrado." });

    const verifyOnly = req.body?.verifyOnly === true;
    if (order.paymentProvider === "MERCADO_PAGO") {
      if (order.status !== "PENDING" || (verifyOnly && !order.mercadoPagoOrderId)) {
        return res.json({ order });
      }
      if (checkoutMode() !== "mercado_pago") {
        return res.status(409).json({ message: "O checkout deste pedido está indisponível." });
      }
      const url = order.mercadoPagoOrderId ? await refreshCheckout(order) : await createCheckout(order);
      order = await prisma.order.findFirst(query);
      return res.json({ order, payment: { url } });
    }

    if (verifyOnly || checkoutMode() !== "demo") {
      return res.status(409).json({ message: "Este pedido pertence ao checkout de demonstração." });
    }
    await prisma.order.updateMany({
      where: { id: orderId, userId: req.user.id, status: "PENDING", paymentProvider: "DEMO" },
      data: { status: "PAID" }
    });
    order = await prisma.order.findFirst(query);
    if (!order) return res.status(404).json({ message: "Pedido não encontrado." });
    if (order.status !== "PAID") {
      return res.status(409).json({ message: "Este pedido não pode ser confirmado." });
    }
    res.json({ message: "Pagamento simulado confirmado.", order });
  } catch (error) {
    console.error("Erro ao confirmar pagamento:", error);
    res.status(500).json({ message: "Erro ao confirmar pagamento." });
  }
}

async function getById(req, res) {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isSafeInteger(orderId) || orderId <= 0 || orderId > 2147483647) {
      return res.status(400).json({ message: "Pedido inválido." });
    }
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.user.id },
      include: orderRecipeInclude
    });

    if (!order) {
      return res.status(404).json({ message: "Pedido não encontrado." });
    }

    res.json(order);
  } catch (error) {
    console.error("Erro ao buscar pedido:", error);
    res.status(500).json({ message: "Erro ao buscar pedido." });
  }
}

async function mine(req, res) {
  try {
    res.json(await prisma.order.findMany({
      where: { userId: req.user.id },
      include: orderRecipeInclude,
      orderBy: { createdAt: "desc" }
    }));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erro ao listar pedidos." });
  }
}

function getCheckoutMode(req, res) {
  res.json({ mode: checkoutMode() });
}

module.exports = { create, confirmPayment, getById, mine, getCheckoutMode };