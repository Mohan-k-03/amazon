import { orders } from "../data/orders.js";
import { getProduct } from "../data/products.js";
import { addtoCart, calculateCartQuantity } from "../data/cart.js";
import { formatCurrency } from "./utils/money.js";

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatOrderDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });
}

function updateHeaderCartQuantity() {
  const element = document.querySelector(".js-cart-quantity");
  if (element) {
    element.textContent = String(calculateCartQuantity());
  }
}

export function renderOrdersPage() {
  updateHeaderCartQuantity();

  const ordersGrid = document.querySelector(".js-orders-grid");
  if (!ordersGrid) {
    return;
  }

  if (!orders || orders.length === 0) {
    ordersGrid.innerHTML = `
      <div class="order-empty-state">
        <p>You have no orders yet.</p>
        <a href="index.html" class="button-primary order-empty-link">Start shopping</a>
      </div>
    `;
    return;
  }

  let ordersHTML = "";

  orders.forEach((order) => {
    const orderDate = formatOrderDate(order.orderTime);
    const paymentLabel =
      order.paymentMethod?.shortLabel ||
      order.paymentMethod?.label ||
      "Demo Payment";

    let productsHTML = "";
    order.products.forEach((orderProduct) => {
      const product = getProduct(orderProduct.productId);
      if (!product) {
        return;
      }

      const arrivingDate = formatOrderDate(orderProduct.estimatedDeliveryTime);
      productsHTML += `
        <div class="product-image-container">
          <img src="${product.image}" />
        </div>

        <div class="product-details">
          <div class="product-name">
            ${escapeHTML(product.name)}
          </div>
          <div class="product-delivery-date">Arriving on: ${arrivingDate}</div>
          <div class="product-quantity">Quantity: ${orderProduct.quantity}</div>
          <button
            class="buy-again-button button-primary js-buy-again-button"
            data-product-id="${product.id}"
          >
            <img class="buy-again-icon" src="images/icons/buy-again.png" />
            <span class="buy-again-message">Buy it again</span>
          </button>
        </div>

        <div class="product-actions">
          <a href="tracking.html?orderId=${encodeURIComponent(order.id)}&productId=${encodeURIComponent(product.id)}">
            <button class="track-package-button button-secondary">
              Track package
            </button>
          </a>
        </div>
      `;
    });

    ordersHTML += `
      <div class="order-container">
        <div class="order-header">
          <div class="order-header-left-section">
            <div class="order-date">
              <div class="order-header-label">Order Placed:</div>
              <div>${orderDate}</div>
            </div>
            <div class="order-total">
              <div class="order-header-label">Total:</div>
              <div>$${formatCurrency(order.totalCents)}</div>
            </div>
            <div class="order-payment">
              <div class="order-header-label">Payment:</div>
              <div>${escapeHTML(paymentLabel)}</div>
            </div>
          </div>

          <div class="order-header-right-section">
            <div class="order-header-label">Order ID:</div>
            <div>${escapeHTML(order.id)}</div>
          </div>
        </div>

        <div class="order-detail-grid">
          ${productsHTML}
        </div>
      </div>
    `;
  });

  ordersGrid.innerHTML = ordersHTML;

  document.querySelectorAll(".js-buy-again-button").forEach((button) => {
    button.addEventListener("click", () => {
      const productId = button.dataset.productId;
      addtoCart(productId, 1);
      updateHeaderCartQuantity();

      const messageSpan = button.querySelector(".buy-again-message");
      if (messageSpan) {
        messageSpan.textContent = "Added";
        setTimeout(() => {
          messageSpan.textContent = "Buy it again";
        }, 1200);
      }
    });
  });
}

renderOrdersPage();
