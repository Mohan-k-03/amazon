import { getOrder } from "../data/orders.js";
import { getProduct } from "../data/products.js";
import { calculateCartQuantity } from "../data/cart.js";

function updateHeaderCartQuantity() {
  const element = document.querySelector(".js-cart-quantity");
  if (element) {
    element.textContent = String(calculateCartQuantity());
  }
}

function renderTracking() {
  updateHeaderCartQuantity();

  const trackingContainer = document.querySelector(".js-order-tracking");
  if (!trackingContainer) {
    return;
  }

  const url = new URL(window.location.href);
  const orderId = url.searchParams.get("orderId");
  const productId = url.searchParams.get("productId");

  if (!orderId || !productId) {
    return;
  }

  const order = getOrder(orderId);
  const product = getProduct(productId);
  const orderProduct = order?.products?.find(
    (item) => item.productId === productId,
  );

  if (!order || !product || !orderProduct) {
    return;
  }

  const deliveryDate = new Date(orderProduct.estimatedDeliveryTime);
  const formattedDate = Number.isNaN(deliveryDate.getTime())
    ? "Soon"
    : deliveryDate.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });

  const orderTimeMs = new Date(order.orderTime).getTime();
  const deliveryTimeMs = deliveryDate.getTime();
  const nowMs = Date.now();
  let progressPercent = 50;
  if (!Number.isNaN(orderTimeMs) && !Number.isNaN(deliveryTimeMs) && deliveryTimeMs > orderTimeMs) {
    progressPercent = Math.min(
      100,
      Math.max(10, ((nowMs - orderTimeMs) / (deliveryTimeMs - orderTimeMs)) * 100),
    );
  }

  const statusStep =
    progressPercent < 50 ? "preparing" : progressPercent < 100 ? "shipped" : "delivered";

  trackingContainer.innerHTML = `
    <a class="back-to-orders-link link-primary" href="order.html">
      View all orders
    </a>

    <div class="delivery-date">Arriving on ${formattedDate}</div>

    <div class="product-info">
      ${product.name}
    </div>

    <div class="product-info">Quantity: ${orderProduct.quantity}</div>

    <img class="product-image" src="${product.image}" />

    <div class="progress-labels-container">
      <div class="progress-label ${statusStep === "preparing" ? "current-status" : ""}">Preparing</div>
      <div class="progress-label ${statusStep === "shipped" ? "current-status" : ""}">Shipped</div>
      <div class="progress-label ${statusStep === "delivered" ? "current-status" : ""}">Delivered</div>
    </div>

    <div class="progress-bar-container">
      <div class="progress-bar" style="width: ${progressPercent.toFixed(0)}%;"></div>
    </div>
  `;
}

renderTracking();
