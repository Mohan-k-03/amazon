import {
  cart,
  removeFromCart,
  updateDeliveryOption,
  updateQuantity,
  calculateCartQuantity,
} from "../../data/cart.js";
import { getProduct } from "../../data/products.js";
import formatCurrency from "../utils/money.js";
import dayjs from "https://unpkg.com/supersimpledev@8.5.0/dayjs/esm/index.js";
import {
  deliveryOptions,
  getDeliveryOption,
} from "../../data/deliveryoption.js";
import { renderPaymentSummary } from "./paymentsummary.js";

export function updateCheckoutHeaderCount() {
  const headerCountElement = document.querySelector(".js-checkout-items-count");
  if (!headerCountElement) {
    return;
  }
  const cartQuantity = calculateCartQuantity();
  headerCountElement.textContent = `${cartQuantity} ${cartQuantity === 1 ? "item" : "items"}`;
}

export function renderOrderSummary() {
  const orderSummaryElement = document.querySelector(".js-order-summary");
  if (!orderSummaryElement) {
    return;
  }

  updateCheckoutHeaderCount();

  if (cart.length === 0) {
    orderSummaryElement.innerHTML = `
      <div class="empty-cart-container">
        <div class="empty-cart-title">Your cart is empty.</div>
        <div class="empty-cart-subtitle">
          Add products from the store to try out the demo payment checkout.
        </div>
        <a href="index.html" class="button-primary empty-cart-button">
          Browse products
        </a>
      </div>
    `;
    return;
  }

  let cartSummaryHTML = "";
  cart.forEach((cartItem) => {
    const productId = cartItem.productId;
    const matchingProduct = getProduct(productId);
    if (!matchingProduct) {
      return;
    }

    const deliveryOptionId = cartItem.deliveryOptionId;
    const deliveryOption = getDeliveryOption(deliveryOptionId);
    const today = dayjs();
    const deliveryDate = today.add(deliveryOption.deliveryDate, "days");
    const dateString = deliveryDate.format("dddd, MMMM D");

    cartSummaryHTML += `<div class="cart-item-container
        js-cart-item-container-${matchingProduct.id}">
                        <div class="delivery-date">
                            Delivery date: ${dateString}
                        </div>
                        
                        <div class="cart-item-details-grid">
                            <img class="product-image" src="${matchingProduct.image}">
                            <div class="cart-item-details">
                                <div class="product-name">
                                    ${matchingProduct.name}
                                </div>
                                <div class="product-price">
                                    ${matchingProduct.getPrice()}
                                </div> 
                                <div class="product-quantity">
                                    <span>
                                        Quantity: <span class="quantity-label js-quantity-label-${matchingProduct.id}">${cartItem.quantity}</span>
                                    </span>
                                    <span class="update-quantity-link link-primary js-update-link" data-product-id="${matchingProduct.id}">
                                        Update
                                    </span>
                                    <span class="delete-quantity-link link-primary js-delete-link" data-product-id="${matchingProduct.id}">
                                        Delete
                                    </span>
                                </div>
                            </div>

                            <div class="delivery-options">
                                <div class="delivery-options-title">
                                    Choose a delivery option
                                </div>                  
                                ${deliveryOptionsHTML(matchingProduct, cartItem)}             
                            </div>
                        </div> 
                    </div>`;
  });

  function deliveryOptionsHTML(matchingProduct, cartItem) {
    let html = "";
    deliveryOptions.forEach((deliveryOption) => {
      const today = dayjs();
      const deliveryDate = today.add(deliveryOption.deliveryDate, "days");
      const dateString = deliveryDate.format("dddd, MMMM D");
      const priceString =
        deliveryOption.priceCents === 0
          ? "FREE"
          : `$${formatCurrency(deliveryOption.priceCents)} -`;

      const isChecked = deliveryOption.id === cartItem.deliveryOptionId;
      html += `
            <div class="delivery-option js-delivery-option" data-product-id="${matchingProduct.id}" data-delivery-option-id="${deliveryOption.id}">
                <input type="radio" ${isChecked ? "checked" : ""} class="delivery-option-input" name="delivery-option-${matchingProduct.id}">
                
                <div>
                    <div class="delivery-option-date">
                        ${dateString}
                    </div>
                    <div class="delivery-option-price">
                        ${priceString} Shipping
                    </div>
                </div>
            </div> `;
    });
    return html;
  }

  orderSummaryElement.innerHTML = cartSummaryHTML;

  document.querySelectorAll(".js-delete-link").forEach((link) => {
    link.addEventListener("click", () => {
      const productId = link.dataset.productId;
      removeFromCart(productId);
      renderOrderSummary();
      renderPaymentSummary();
    });
  });

  document.querySelectorAll(".js-update-link").forEach((link) => {
    link.addEventListener("click", () => {
      const productId = link.dataset.productId;
      const quantityLabel = document.querySelector(
        `.js-quantity-label-${productId}`,
      );
      if (!quantityLabel) {
        return;
      }

      if (link.dataset.editing === "true") {
        const input = document.querySelector(
          `.js-quantity-input-${productId}`,
        );
        const parsedQuantity = Number(input?.value);
        if (Number.isInteger(parsedQuantity) && parsedQuantity >= 1) {
          updateQuantity(productId, parsedQuantity);
          renderOrderSummary();
          renderPaymentSummary();
        }
        return;
      }

      const currentQty = Number(quantityLabel.textContent) || 1;
      quantityLabel.innerHTML = `<input type="number" min="1" max="99" value="${currentQty}" class="quantity-input js-quantity-input-${productId}">`;
      link.textContent = "Save";
      link.dataset.editing = "true";

      const input = document.querySelector(`.js-quantity-input-${productId}`);
      input?.focus();
      input?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          link.click();
        }
      });
    });
  });

  document.querySelectorAll(".js-delivery-option").forEach((element) => {
    element.addEventListener("click", () => {
      const { productId, deliveryOptionId } = element.dataset;
      updateDeliveryOption(productId, deliveryOptionId);
      renderOrderSummary();
      renderPaymentSummary();
    });
  });
}
