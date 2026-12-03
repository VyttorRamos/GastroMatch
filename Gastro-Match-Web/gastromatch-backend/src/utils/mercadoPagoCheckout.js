const { createHmac, timingSafeEqual } = require("node:crypto");
const prisma = require("../config/prisma");

function checkoutMode() {
  const {
    MERCADO_PAGO_ACCESS_TOKEN, MERCADO_PAGO_WEBHOOK_SECRET, MERCADO_PAGO_POLLING_SELLER_ID,
    CHECKOUT_SITE_URL, NODE_ENV
  } = process.env;
  if (MERCADO_PAGO_ACCESS_TOKEN || MERCADO_PAGO_WEBHOOK_SECRET) {
    return MERCADO_PAGO_ACCESS_TOKEN && CHECKOUT_SITE_URL &&
      (MERCADO_PAGO_WEBHOOK_SECRET || /^\d+$/.test(MERCADO_PAGO_POLLING_SELLER_ID ?? ""))
      ? "mercado_pago" : "unavailable";
  }
  return NODE_ENV === "production" ? "unavailable" : "demo";
}

async function requestOrder(path = "", options = {}) {
  const response = await fetch(`https://api.mercadopago.com/v1/orders${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
      Accept: "application/json",
      ...options.headers
    },
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error(`Mercado Pago Orders HTTP ${response.status}`);
  return response.json();
}

function reference(order) {
  return `gastromatch-${order.id}-${order.createdAt.getTime()}`;
}

async function createCheckout(order) {
  const sellerId = process.env.MERCADO_PAGO_POLLING_SELLER_ID;
  if (sellerId && !process.env.MERCADO_PAGO_WEBHOOK_SECRET) {
    const account = await fetch("https://api.mercadopago.com/users/me", {
      headers: { Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}` },
      signal: AbortSignal.timeout(6000)
    });
    if (!account.ok || String((await account.json()).id) !== sellerId) {
      throw new Error("O Access Token não corresponde à conta recebedora configurada.");
    }
  }
  const site = new URL(process.env.CHECKOUT_SITE_URL);
  if (site.protocol !== "https:") throw new Error("CHECKOUT_SITE_URL deve usar HTTPS.");
  site.searchParams.set("checkout", String(order.id));
  const amount = order.total.toFixed(2);
  const remote = await requestOrder("", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Idempotency-Key": reference(order) },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      total_amount: amount,
      external_reference: reference(order),
      items: [{ title: `Pedido GastroMatch #${order.id}`, quantity: 1, unit_price: amount }],
      config: { online: {
        success_url: site.href,
        pending_url: site.href,
        failure_url: site.href,
        auto_return: "all"
      } }
    })
  });

  if (typeof remote.id !== "string" || remote.external_reference !== reference(order) ||
      remote.currency !== "BRL" || typeof remote.checkout_url !== "string" ||
      new URL(remote.checkout_url).protocol !== "https:") {
    throw new Error("O Mercado Pago retornou um checkout inválido para BRL.");
  }
  await prisma.order.update({
    where: { id: order.id },
    data: { mercadoPagoOrderId: remote.id, checkoutUrl: remote.checkout_url }
  });
  return remote.checkout_url;
}

async function refreshCheckout(order) {
  const remote = await requestOrder(`/${encodeURIComponent(order.mercadoPagoOrderId)}`);
  if (remote.id !== order.mercadoPagoOrderId || remote.external_reference !== reference(order) ||
      remote.currency !== "BRL") {
    throw new Error("O pedido retornado pelo Mercado Pago não corresponde ao pedido local.");
  }
  if (remote.status === "processed" && remote.status_detail === "accredited" &&
      typeof remote.total_paid_amount === "string" && /^\d+(\.\d{1,2})?$/.test(remote.total_paid_amount) &&
      order.total.eq(remote.total_paid_amount)) {
    await prisma.order.updateMany({
      where: { id: order.id, status: "PENDING", mercadoPagoOrderId: remote.id },
      data: { status: "PAID" }
    });
  }
  return remote.status === "created" ||
    (remote.status === "action_required" && remote.status_detail === "waiting_payment")
    ? order.checkoutUrl : null;
}

function validSignature(req, orderId, secret) {
  const requestId = req.get("x-request-id");
  const fields = Object.fromEntries((req.get("x-signature") ?? "").split(",").map((part) => part.trim().split("=")));
  if (!requestId || !/^\d+$/.test(fields.ts ?? "") || !/^[a-f\d]{64}$/i.test(fields.v1 ?? "")) {
    return false;
  }
  const manifest = `id:${orderId.toLowerCase()};request-id:${requestId};ts:${fields.ts};`;
  const digest = createHmac("sha256", secret).update(manifest).digest();
  return timingSafeEqual(digest, Buffer.from(fields.v1, "hex"));
}

async function webhook(req, res) {
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
  if (!secret || !process.env.MERCADO_PAGO_ACCESS_TOKEN) return res.sendStatus(503);
  const orderId = req.query["data.id"];
  if (typeof orderId !== "string" || !/^ORD[A-Z\d]+$/i.test(orderId) ||
      !validSignature(req, orderId, secret)) {
    return res.sendStatus(400);
  }

  try {
    const order = await prisma.order.findUnique({ where: { mercadoPagoOrderId: orderId.toUpperCase() } });
    if (order?.status === "PENDING") await refreshCheckout(order);
    return res.sendStatus(200);
  } catch (error) {
    console.error("Erro ao processar notificação do Mercado Pago:", error.message);
    return res.sendStatus(500);
  }
}

module.exports = { checkoutMode, createCheckout, refreshCheckout, webhook };
