import { cart, calculateCartQuantity, clearCart } from "../../data/cart.js";
import { getProduct } from "../../data/products.js";
import { getDeliveryOption } from "../../data/deliveryoption.js";
import { formatCurrency } from "../utils/money.js";
import {
  DEMO_TEST_CARDS,
  PAYMENT_METHOD_TYPES,
  paymentState,
  setSelectedPaymentMethod,
  updateCardDetails,
  applyDemoTestCard,
  topUpDemoWallet,
  formatCardNumberInput,
  formatExpiryInput,
  processDemoPayment,
} from "../../data/payment.js";
import { addOrder } from "../../data/orders.js";
import {
  renderOrderSummary,
  updateCheckoutHeaderCount,
} from "./orderSummry.js";

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

let lastPaymentError = "";
let lastFieldErrors = {};
let isProcessingPayment = false;

export function calculateOrderTotals() {
  let productPriceCents = 0;
  let shippingPriceCents = 0;

  cart.forEach((cartItem) => {
    const product = getProduct(cartItem.productId);
    if (!product) {
      return;
    }
    productPriceCents += product.priceCents * cartItem.quantity;

    const deliveryOption = getDeliveryOption(cartItem.deliveryOptionId);
    shippingPriceCents += deliveryOption.priceCents;
  });

  const totalBeforeTaxCents = productPriceCents + shippingPriceCents;
  const taxCents = Math.round(totalBeforeTaxCents * 0.1);
  const totalCents = totalBeforeTaxCents + taxCents;

  return {
    cartQuantity: calculateCartQuantity(),
    productPriceCents,
    shippingPriceCents,
    totalBeforeTaxCents,
    taxCents,
    totalCents,
  };
}

function renderCardSectionHTML() {
  const { cardDetails } = paymentState;
  const presetsHTML = DEMO_TEST_CARDS.map(
    (preset) => `
      <button
        type="button"
        class="demo-preset-chip js-demo-card-preset"
        data-preset-id="${preset.id}"
      >
        ${escapeHTML(preset.label)}
      </button>
    `,
  ).join("");

  return `
    <div class="payment-method-body">
      <div class="demo-presets-label">Quick-fill demo cards:</div>
      <div class="demo-presets-row">${presetsHTML}</div>
      <div class="demo-card-form">
        <div class="demo-field-group">
          <label class="demo-field-label" for="demo-card-name">Name on card</label>
          <input
            id="demo-card-name"
            type="text"
            class="demo-field-input js-card-name-input ${lastFieldErrors.name ? "has-error" : ""}"
            value="${escapeHTML(cardDetails.name)}"
            placeholder="Demo Shopper"
          />
          ${lastFieldErrors.name ? `<div class="demo-field-error">${escapeHTML(lastFieldErrors.name)}</div>` : ""}
        </div>

        <div class="demo-field-group">
          <label class="demo-field-label" for="demo-card-number">Card number</label>
          <input
            id="demo-card-number"
            type="text"
            inputmode="numeric"
            maxlength="19"
            class="demo-field-input js-card-number-input ${lastFieldErrors.number ? "has-error" : ""}"
            value="${escapeHTML(cardDetails.number)}"
            placeholder="4242 4242 4242 4242"
          />
          ${lastFieldErrors.number ? `<div class="demo-field-error">${escapeHTML(lastFieldErrors.number)}</div>` : ""}
        </div>

        <div class="demo-field-row">
          <div class="demo-field-group">
            <label class="demo-field-label" for="demo-card-expiry">Expiry</label>
            <input
              id="demo-card-expiry"
              type="text"
              inputmode="numeric"
              maxlength="5"
              class="demo-field-input js-card-expiry-input ${lastFieldErrors.expiry ? "has-error" : ""}"
              value="${escapeHTML(cardDetails.expiry)}"
              placeholder="MM/YY"
            />
            ${lastFieldErrors.expiry ? `<div class="demo-field-error">${escapeHTML(lastFieldErrors.expiry)}</div>` : ""}
          </div>

          <div class="demo-field-group">
            <label class="demo-field-label" for="demo-card-cvv">CVV</label>
            <input
              id="demo-card-cvv"
              type="password"
              inputmode="numeric"
              maxlength="4"
              class="demo-field-input js-card-cvv-input ${lastFieldErrors.cvv ? "has-error" : ""}"
              value="${escapeHTML(cardDetails.cvv)}"
              placeholder="123"
            />
            ${lastFieldErrors.cvv ? `<div class="demo-field-error">${escapeHTML(lastFieldErrors.cvv)}</div>` : ""}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderWalletSectionHTML(totalCents) {
  const isInsufficient = paymentState.walletBalanceCents < totalCents;
  return `
    <div class="payment-method-body">
      <div class="demo-wallet-box">
        <div>
          Balance:
          <span class="demo-wallet-balance ${isInsufficient ? "is-low" : ""}">
            $${formatCurrency(paymentState.walletBalanceCents)}
          </span>
        </div>
        <button type="button" class="button-secondary demo-topup-button js-wallet-topup">
          + $100 Demo Top-up
        </button>
      </div>
      ${
        isInsufficient && totalCents > 0
          ? `<div class="demo-field-error" style="margin-top: 6px;">Balance is below order total ($${formatCurrency(totalCents)}).</div>`
          : ""
      }
    </div>
  `;
}

function renderPaymentMethodsHTML(totalCents) {
  const selected = paymentState.selectedMethod;

  return `
    <div class="demo-payment-section">
      <div class="demo-payment-header">
        <span class="demo-payment-heading">Payment method</span>
        <span class="demo-badge">DEMO MODE</span>
      </div>

      <div class="payment-method-options">
        <div class="payment-method-option ${selected === PAYMENT_METHOD_TYPES.CARD ? "is-selected" : ""}">
          <label class="payment-method-label">
            <input
              type="radio"
              name="demo-payment-method"
              value="${PAYMENT_METHOD_TYPES.CARD}"
              class="payment-method-radio js-payment-method-radio"
              ${selected === PAYMENT_METHOD_TYPES.CARD ? "checked" : ""}
            />
            <span>Credit / Debit Card (Demo)</span>
          </label>
          ${selected === PAYMENT_METHOD_TYPES.CARD ? renderCardSectionHTML() : ""}
        </div>

        <div class="payment-method-option ${selected === PAYMENT_METHOD_TYPES.WALLET ? "is-selected" : ""}">
          <label class="payment-method-label">
            <input
              type="radio"
              name="demo-payment-method"
              value="${PAYMENT_METHOD_TYPES.WALLET}"
              class="payment-method-radio js-payment-method-radio"
              ${selected === PAYMENT_METHOD_TYPES.WALLET ? "checked" : ""}
            />
            <span>Amazon Pay Demo Wallet</span>
          </label>
          ${selected === PAYMENT_METHOD_TYPES.WALLET ? renderWalletSectionHTML(totalCents) : ""}
        </div>

        <div class="payment-method-option ${selected === PAYMENT_METHOD_TYPES.COD ? "is-selected" : ""}">
          <label class="payment-method-label">
            <input
              type="radio"
              name="demo-payment-method"
              value="${PAYMENT_METHOD_TYPES.COD}"
              class="payment-method-radio js-payment-method-radio"
              ${selected === PAYMENT_METHOD_TYPES.COD ? "checked" : ""}
            />
            <span>Cash on Delivery (Demo)</span>
          </label>
          ${
            selected === PAYMENT_METHOD_TYPES.COD
              ? `<div class="payment-method-body"><div class="demo-cod-note">Pay simulated cash when your demo package is delivered.</div></div>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function showOrderConfirmationModal(order) {
  const modal = document.querySelector(".js-payment-receipt-modal");
  if (!modal) {
    return;
  }

  const itemCount = order.products.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  modal.innerHTML = `
    <div class="payment-receipt-card" role="dialog" aria-modal="true" aria-labelledby="demo-receipt-title">
      <div class="receipt-status-badge">✓ Demo Payment Confirmed</div>
      <div class="receipt-title" id="demo-receipt-title">Thank you, your order is placed!</div>
      <div class="receipt-subtitle">
        This was a simulated demo transaction. No real money was charged.
      </div>

      <div class="receipt-details-box">
        <div class="receipt-row">
          <span class="receipt-row-label">Order ID</span>
          <span class="receipt-row-value">${escapeHTML(order.id)}</span>
        </div>
        <div class="receipt-row">
          <span class="receipt-row-label">Transaction ID</span>
          <span class="receipt-row-value">${escapeHTML(order.transactionId)}</span>
        </div>
        <div class="receipt-row">
          <span class="receipt-row-label">Payment Method</span>
          <span class="receipt-row-value">${escapeHTML(order.paymentMethod?.label || "Demo Payment")}</span>
        </div>
        <div class="receipt-row">
          <span class="receipt-row-label">Items</span>
          <span class="receipt-row-value">${itemCount}</span>
        </div>
        <div class="receipt-row">
          <span class="receipt-row-label">Total Paid</span>
          <span class="receipt-row-value">$${formatCurrency(order.totalCents)}</span>
        </div>
      </div>

      <div class="receipt-actions">
        <a href="order.html" class="button-primary receipt-action-button js-view-orders-link">
          View Your Orders
        </a>
        <a href="index.html" class="button-secondary receipt-action-button">
          Continue Shopping
        </a>
        <button type="button" class="button-secondary receipt-action-button js-close-receipt-modal">
          Stay on Checkout
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");

  modal
    .querySelector(".js-close-receipt-modal")
    ?.addEventListener("click", () => {
      modal.classList.add("hidden");
    });
}

function attachPaymentEventListeners(totalCents) {
  document.querySelectorAll(".js-payment-method-radio").forEach((radio) => {
    radio.addEventListener("change", () => {
      lastPaymentError = "";
      lastFieldErrors = {};

      setSelectedPaymentMethod(radio.value);
      renderPaymentSummary();
    });
  });

  document.querySelectorAll(".js-demo-card-preset").forEach((chip) => {
    chip.addEventListener("click", () => {
      lastPaymentError = "";
      lastFieldErrors = {};
      applyDemoTestCard(chip.dataset.presetId);
      renderPaymentSummary();
    });
  });

  const nameInput = document.querySelector(".js-card-name-input");
  if (nameInput) {
    nameInput.addEventListener("input", () => {
      updateCardDetails({ name: nameInput.value });
    });
  }

  const numberInput = document.querySelector(".js-card-number-input");
  if (numberInput) {
    numberInput.addEventListener("input", () => {
      const formatted = formatCardNumberInput(numberInput.value);
      numberInput.value = formatted;
      updateCardDetails({ number: formatted });
    });
  }

  const expiryInput = document.querySelector(".js-card-expiry-input");
  if (expiryInput) {
    expiryInput.addEventListener("input", () => {
      const formatted = formatExpiryInput(expiryInput.value);
      expiryInput.value = formatted;
      updateCardDetails({ expiry: formatted });
    });
  }

  const cvvInput = document.querySelector(".js-card-cvv-input");
  if (cvvInput) {
    cvvInput.addEventListener("input", () => {
      const digits = cvvInput.value.replace(/\D/g, "").slice(0, 4);
      cvvInput.value = digits;
      updateCardDetails({ cvv: digits });
    });
  }

  const topUpButton = document.querySelector(".js-wallet-topup");
  if (topUpButton) {
    topUpButton.addEventListener("click", () => {
      lastPaymentError = "";
      topUpDemoWallet(10000);
      renderPaymentSummary();
    });
  }

  const placeOrderButton = document.querySelector(".js-place-order-button");
  if (placeOrderButton) {
    placeOrderButton.addEventListener("click", async () => {
      if (isProcessingPayment || cart.length === 0) {
        return;
      }

      lastPaymentError = "";
      lastFieldErrors = {};
      isProcessingPayment = true;
      renderPaymentSummary();

      const result = await processDemoPayment(totalCents);
      isProcessingPayment = false;

      if (!result.success) {
        lastPaymentError = result.error || "Demo payment failed.";
        lastFieldErrors = result.fieldErrors || {};
        renderPaymentSummary();
        return;
      }

      const nowMs = Date.now();
      const orderProducts = cart.map((cartItem) => {
        const deliveryOption = getDeliveryOption(cartItem.deliveryOptionId);
        const estimatedDeliveryTime = new Date(
          nowMs + deliveryOption.deliveryDate * 24 * 60 * 60 * 1000,
        ).toISOString();

        return {
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          deliveryOptionId: cartItem.deliveryOptionId,
          estimatedDeliveryTime,
        };
      });

      const createdOrder = addOrder({
        totalCents,
        paymentMethod: result.paymentMethod,
        transactionId: result.transactionId,
        products: orderProducts,
      });

      clearCart();
      updateCheckoutHeaderCount();
      renderOrderSummary();
      renderPaymentSummary();
      showOrderConfirmationModal(createdOrder);
    });
  }
}

export function renderPaymentSummary() {
  const paymentSummaryElement = document.querySelector(".js-payment-summary");
  if (!paymentSummaryElement) {
    return;
  }

  const {
    cartQuantity,
    productPriceCents,
    shippingPriceCents,
    totalBeforeTaxCents,
    taxCents,
    totalCents,
  } = calculateOrderTotals();

  const isDisabled = cartQuantity === 0 || isProcessingPayment;
  const buttonLabel = isProcessingPayment
    ? "Processing demo payment..."
    : "Place your order";

  const paymentSummaryHTML = `
    <div class="payment-summary-title">
      Order summary
    </div>

    <div class="payment-summary-row">
      <div>Items (${cartQuantity}):</div>
      <div class="payment-summary-money">
        $${formatCurrency(productPriceCents)}
      </div>
    </div>

    <div class="payment-summary-row">
      <div>Shipping &amp; handling:</div>
      <div class="payment-summary-money">$${formatCurrency(shippingPriceCents)}</div>
    </div>

    <div class="payment-summary-row subtotal-row">
      <div>Total before tax:</div>
      <div class="payment-summary-money">$${formatCurrency(totalBeforeTaxCents)}</div>
    </div>

    <div class="payment-summary-row">
      <div>Estimated tax (10%):</div>
      <div class="payment-summary-money">$${formatCurrency(taxCents)}</div>
    </div>

    <div class="payment-summary-row total-row">
      <div>Order total:</div>
      <div class="payment-summary-money js-payment-total-money">$${formatCurrency(totalCents)}</div>
    </div>

    ${renderPaymentMethodsHTML(totalCents)}

    ${
      lastPaymentError
        ? `<div class="payment-error-banner js-payment-error" role="alert">${escapeHTML(lastPaymentError)}</div>`
        : ""
    }

    <button
      class="place-order-button button-primary js-place-order-button"
      ${isDisabled ? "disabled" : ""}
    >
      ${buttonLabel}
    </button>

    <div class="demo-disclaimer-note">
      Demo checkout only — no real payment is processed.
    </div>
  `;

  paymentSummaryElement.innerHTML = paymentSummaryHTML;
  attachPaymentEventListeners(totalCents);
}
