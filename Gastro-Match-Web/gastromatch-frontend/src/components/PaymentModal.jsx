import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { api } from "../services/api";

export default function PaymentModal({
  cartItems = [],
  totalAmount = 0,
  onClose,
  onPaymentSuccess,
  onOrderPending,
  onOpenPurchasedRecipes,
  onOpenRecipeLocation
}) {
  const [method, setMethod] = useState("PIX");
  const [step, setStep] = useState("select");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderData, setOrderData] = useState(null);
  const requestInFlight = useRef(false);
  const [mode, setMode] = useState(null);

  useEffect(() => {
    api.checkoutMode().then(({ mode }) => setMode(mode)).catch(() => setMode("unavailable"));
  }, []);

  async function submitPayment() {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setLoading(true);
    setErrorMessage("");

    try {
      const response = step === "pix_pay"
        ? await api.confirmPayment(orderData.id)
        : await api.checkout(cartItems.map((item) => ({
            recipeId: item.recipe?.id ?? item.id,
            quantity: 1,
            includeKit: Boolean(item.includeKit),
            includeDelivery: Boolean(item.includeDelivery)
          })), method);

      const order = response.order;
      if (response.payment?.url && order?.status === "PENDING") {
        window.location.assign(response.payment.url);
        return;
      }
      const expectedStatus = step === "select" && method === "PIX" ? "PENDING" : "PAID";
      if (!order?.id || order.status !== expectedStatus) {
        throw new Error("A API não retornou o status esperado para o pedido.");
      }

      setOrderData(order);
      if (order.status === "PENDING") {
        setStep("pix_pay");
        onOrderPending?.(order);
      } else {
        setStep("success");
        onPaymentSuccess?.(order);
      }
    } catch (error) {
      setErrorMessage(error.message || "Não foi possível processar o pedido. Tente novamente.");
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  }

  const closeModal = () => {
    if (!requestInFlight.current) onClose();
  };
  const formattedTotal = Number(orderData?.total ?? totalAmount).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

  return (
    <div className="modal-overlay" onClick={closeModal}>
      <div className="modal-content payment-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close clean-close" onClick={closeModal} disabled={loading} aria-label="Fechar">
          <Icon name="x" size={18} />
        </button>

        {errorMessage && <div className="payment-error-alert" role="alert">{errorMessage}</div>}

        {/* STEP 1: Select Payment Method */}
        {step === "select" && mode !== "demo" && (
          <div className="payment-step-container">
            <div className="payment-header">
              <h2>Pagamento</h2>
              <p>Total do pedido <strong className="highlight-price">{formattedTotal}</strong></p>
            </div>
            {mode === "mercado_pago" ? (
              <>
                <p>O pagamento é feito no checkout do Mercado Pago. A receita é liberada após a confirmação.</p>
                <button className="button button-orange button-full" disabled={loading} onClick={submitPayment}>
                  {loading ? "Abrindo checkout…" : "Continuar para pagamento"}
                </button>
              </>
            ) : (
              <p role="status">{mode === null ? "Carregando checkout…" : "O checkout está indisponível."}</p>
            )}
          </div>
        )}

        {step === "select" && mode === "demo" && (
          <div className="payment-step-container">
            <div className="payment-header">
              <span className="payment-kicker">Checkout de demonstração</span>
              <h2>Escolha a Forma de Pagamento</h2>
              <p>Total do Pedido: <strong className="highlight-price">{formattedTotal}</strong></p>
            </div>

            <p>Pagamento simulado, sem cobrança. Nenhum dado de cartão é necessário.</p>

            <div className="payment-methods-grid">
              <label
                className={`payment-method-card ${method === "PIX" ? "selected" : ""}`}
              >
                <div className="method-icon-box pix-icon">
                  <Icon name="check" size={20} />
                </div>
                <div>
                  <strong>PIX simulado</strong>
                  <span>Confirme a simulação na próxima etapa</span>
                </div>
                <input type="radio" name="payMethod" disabled={loading} checked={method === "PIX"} onChange={() => setMethod("PIX")} />
              </label>

              <label
                className={`payment-method-card ${method === "CREDIT_CARD" ? "selected" : ""}`}
              >
                <div className="method-icon-box card-icon">
                  <Icon name="bag" size={20} />
                </div>
                <div>
                  <strong>Cartão de Crédito</strong>
                  <span>Simule a aprovação sem informar um cartão</span>
                </div>
                <input type="radio" name="payMethod" disabled={loading} checked={method === "CREDIT_CARD"} onChange={() => setMethod("CREDIT_CARD")} />
              </label>
            </div>

            <div className="payment-action-bar">
              <button
                className="button button-orange button-full"
                disabled={loading}
                onClick={submitPayment}
              >
                {loading ? "Processando…" : method === "PIX" ? "Criar pedido PIX" : "Simular pagamento com cartão"}
              </button>
            </div>
          </div>
        )}

        {step === "pix_pay" && (
          <div className="payment-step-container pix-display-step">
            <div className="payment-header centered">
              <span className="payment-kicker">PIX simulado</span>
              <h2>Confirme o pedido de teste</h2>
              <p>Pedido #GM-{orderData.id} · {formattedTotal}</p>
              <p>Você também pode confirmar o pagamento simulado em Meus Pedidos.</p>
            </div>
            <button
              className="button button-orange button-full"
              disabled={loading}
              onClick={submitPayment}
            >
              {loading ? "Confirmando…" : "Confirmar PIX simulado"}
            </button>
          </div>
        )}

        {/* STEP 3: Order Success Screen */}
        {step === "success" && (
          <div className="payment-step-container success-step">
            <div className="success-icon-circle">
              <Icon name="check" size={32} />
            </div>

            <h2>Pagamento simulado confirmado</h2>
            <p className="success-sub">Seu pedido de teste foi registrado no GastroMatch.</p>

            <div className="order-receipt-card">
              <div className="receipt-row">
                <span>Número do Pedido:</span>
                <strong>#GM-{orderData.id}</strong>
              </div>
              <div className="receipt-row">
                <span>Status do pedido:</span>
                <strong className="status-paid"><Icon name="shieldCheck" size={14} /> SIMULAÇÃO CONFIRMADA</strong>
              </div>
              <div className="receipt-row">
                <span>Forma de Pagamento:</span>
                <strong>{method === "PIX" ? "PIX simulado" : "Cartão simulado"}</strong>
              </div>
              <div className="receipt-row">
                <span>Valor simulado:</span>
                <strong>{formattedTotal}</strong>
              </div>
            </div>

            <div className="payment-success-actions-stack">
              {onOpenPurchasedRecipes && (
                <button
                  type="button"
                  className="button button-orange button-full"
                  onClick={() => {
                    onClose();
                    onOpenPurchasedRecipes();
                  }}
                >
                  <Icon name="unlock" size={16} /> Ver Minhas Receitas Compradas
                </button>
              )}

              {onOpenRecipeLocation && (
                <button
                  type="button"
                  className="button button-outline button-full"
                  onClick={() => {
                    onClose();
                    onOpenRecipeLocation();
                  }}
                >
                  <Icon name="mapPin" size={16} /> Ver Localização da Receita Comprada
                </button>
              )}

              <button className="button button-small button-outline button-full" onClick={closeModal}>
                Concluir & Voltar ao Catálogo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
