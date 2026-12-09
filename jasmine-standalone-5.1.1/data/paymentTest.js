import {
  PAYMENT_METHOD_TYPES,
  paymentState,
  loadPaymentState,
  setSelectedPaymentMethod,
  applyDemoTestCard,
  topUpDemoWallet,
  validateCardDetails,
  processDemoPayment,
} from "../../data/payment.js";
import { orders, loadOrdersFromStorage, addOrder } from "../../data/orders.js";

describe("test suite: demo payment methods", () => {
  beforeEach(() => {
    spyOn(localStorage, "setItem");
    spyOn(localStorage, "getItem").and.callFake(() => null);
    loadPaymentState();
    loadOrdersFromStorage();
  });

  it("validates demo card details", () => {
    const validResult = validateCardDetails({
      name: "Demo Shopper",
      number: "4242 4242 4242 4242",
      expiry: "12/28",
      cvv: "123",
    });
    expect(validResult.valid).toEqual(true);

    const invalidResult = validateCardDetails({
      name: "A",
      number: "123",
      expiry: "99/28",
      cvv: "1",
    });
    expect(invalidResult.valid).toEqual(false);
    expect(invalidResult.errors.name).toBeDefined();
    expect(invalidResult.errors.number).toBeDefined();
    expect(invalidResult.errors.expiry).toBeDefined();
    expect(invalidResult.errors.cvv).toBeDefined();
  });

  it("approves valid demo card and declines 0002 test card", async () => {
    applyDemoTestCard("visa-success");
    const okResult = await processDemoPayment(3500, { delayMs: 0 });
    expect(okResult.success).toEqual(true);
    expect(okResult.transactionId).toContain("DEMO-TXN-");
    expect(okResult.paymentMethod.type).toEqual(PAYMENT_METHOD_TYPES.CARD);

    applyDemoTestCard("card-declined");
    const declinedResult = await processDemoPayment(3500, { delayMs: 0 });
    expect(declinedResult.success).toEqual(false);
    expect(declinedResult.error).toContain("declined");
  });

  it("deducts from demo wallet balance and supports top-up", async () => {
    setSelectedPaymentMethod(PAYMENT_METHOD_TYPES.WALLET);
    const startingBalance = paymentState.walletBalanceCents;

    const failTooHigh = await processDemoPayment(startingBalance + 100, {
      delayMs: 0,
    });
    expect(failTooHigh.success).toEqual(false);

    topUpDemoWallet(10000);
    expect(paymentState.walletBalanceCents).toEqual(startingBalance + 10000);

    const paid = await processDemoPayment(2500, { delayMs: 0 });
    expect(paid.success).toEqual(true);
    expect(paymentState.walletBalanceCents).toEqual(
      startingBalance + 10000 - 2500,
    );
  });

  it("processes cash on delivery and saves an order", async () => {
    setSelectedPaymentMethod(PAYMENT_METHOD_TYPES.COD);
    const codResult = await processDemoPayment(1999, { delayMs: 0 });
    expect(codResult.success).toEqual(true);
    expect(codResult.paymentMethod.type).toEqual(PAYMENT_METHOD_TYPES.COD);

    const initialCount = orders.length;
    const created = addOrder({
      totalCents: 1999,
      paymentMethod: codResult.paymentMethod,
      transactionId: codResult.transactionId,
      products: [
        {
          productId: "e43638ce-6aa0-4b85-b27f-e1d07eb678c6",
          quantity: 1,
          deliveryOptionId: "1",
          estimatedDeliveryTime: "2026-12-20T00:00:00.000Z",
        },
      ],
    });

    expect(orders.length).toEqual(initialCount + 1);
    expect(orders[0].id).toEqual(created.id);
    expect(orders[0].paymentMethod.type).toEqual(PAYMENT_METHOD_TYPES.COD);
  });
});
