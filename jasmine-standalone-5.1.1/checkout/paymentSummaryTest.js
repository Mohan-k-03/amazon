import { renderPaymentSummary } from "../../scripts/checkout/paymentsummary.js";
import { cart, loadFromStorage } from "../../data/cart.js";
import { loadPaymentState, PAYMENT_METHOD_TYPES } from "../../data/payment.js";
import { loadOrdersFromStorage } from "../../data/orders.js";

describe("test suite: renderPaymentSummary", () => {
  beforeEach(() => {
    document.querySelector(".js-test-container").innerHTML = `
      <div class="js-checkout-items-count"></div>
      <div class="js-order-summary"></div>
      <div class="js-payment-summary"></div>
      <div class="js-payment-receipt-modal hidden"></div>
    `;

    spyOn(localStorage, "setItem");
    spyOn(localStorage, "getItem").and.callFake((key) => {
      if (key === "cart") {
        return JSON.stringify([
          {
            productId: "e43638ce-6aa0-4b85-b27f-e1d07eb678c6",
            quantity: 2,
            deliveryOptionId: "1",
          },
        ]);
      }
      return null;
    });

    loadFromStorage();
    loadPaymentState();
    loadOrdersFromStorage();
  });

  afterEach(() => {
    document.querySelector(".js-test-container").innerHTML = "";
  });

  it("renders calculated totals and demo payment method options", () => {
    renderPaymentSummary();

    expect(
      document.querySelector(".js-payment-total-money").textContent,
    ).toContain("$23.98");
    expect(
      document.querySelectorAll(".js-payment-method-radio").length,
    ).toEqual(3);
  });

  it("switches to demo wallet when selected", () => {
    renderPaymentSummary();

    const walletRadio = document.querySelector(
      `.js-payment-method-radio[value="${PAYMENT_METHOD_TYPES.WALLET}"]`,
    );
    walletRadio.checked = true;
    walletRadio.dispatchEvent(new Event("change"));

    expect(document.querySelector(".js-wallet-topup")).not.toBeNull();
    expect(cart.length).toEqual(1);
  });
});
