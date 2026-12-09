const ORDERS_STORAGE_KEY = "amazon-orders";

const DEFAULT_SAMPLE_ORDERS = [
  {
    id: "27cba69d-4c3d-4098-b42d-ac7fa62b7664",
    orderTime: "2026-08-12T10:30:00.000Z",
    totalCents: 3506,
    paymentMethod: {
      type: "card",
      label: "Visa ending in 4242 (Demo)",
      shortLabel: "Visa •••• 4242",
    },
    transactionId: "DEMO-TXN-SEED001",
    products: [
      {
        productId: "e43638ce-6aa0-4b85-b27f-e1d07eb678c6",
        quantity: 1,
        deliveryOptionId: "2",
        estimatedDeliveryTime: "2026-08-15T10:30:00.000Z",
      },
      {
        productId: "83d4ca15-0f35-48f5-b7a3-1ea210004f2e",
        quantity: 2,
        deliveryOptionId: "1",
        estimatedDeliveryTime: "2026-08-19T10:30:00.000Z",
      },
    ],
  },
  {
    id: "b6b6c212-d30e-4d4a-805d-90b52ce6b37d",
    orderTime: "2026-06-10T14:15:00.000Z",
    totalCents: 4190,
    paymentMethod: {
      type: "wallet",
      label: "Amazon Pay Demo Wallet",
      shortLabel: "Demo Wallet",
    },
    transactionId: "DEMO-TXN-SEED002",
    products: [
      {
        productId: "15b6fc6f-327a-4ec4-896f-486349e85a3d",
        quantity: 2,
        deliveryOptionId: "1",
        estimatedDeliveryTime: "2026-06-17T14:15:00.000Z",
      },
    ],
  },
];

export let orders;

loadOrdersFromStorage();

export function loadOrdersFromStorage() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY));
  } catch {
    saved = null;
  }

  if (Array.isArray(saved)) {
    orders = saved;
  } else {
    orders = structuredClone(DEFAULT_SAMPLE_ORDERS);
  }
}

function saveOrdersToStorage() {
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

export function generateOrderId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const val = char === "x" ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export function addOrder(order) {
  const normalizedOrder = {
    id: order.id || generateOrderId(),
    orderTime: order.orderTime || new Date().toISOString(),
    totalCents: order.totalCents,
    paymentMethod: order.paymentMethod,
    transactionId: order.transactionId || "",
    products: order.products || [],
  };

  orders.unshift(normalizedOrder);
  saveOrdersToStorage();
  return normalizedOrder;
}

export function getOrder(orderId) {
  return orders.find((order) => order.id === orderId);
}
