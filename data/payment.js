const PAYMENT_STORAGE_KEY = "amazon-demo-payment-state";

export const DEMO_TEST_CARDS = [
  {
    id: "visa-success",
    label: "Visa •••• 4242 (Success)",
    brand: "Visa",
    number: "4242 4242 4242 4242",
    expiry: "12/28",
    cvv: "123",
    name: "Demo Shopper",
    outcome: "success",
  },
  {
    id: "mastercard-success",
    label: "Mastercard •••• 5555 (Success)",
    brand: "Mastercard",
    number: "5555 5555 5555 4444",
    expiry: "08/29",
    cvv: "456",
    name: "Demo Shopper",
    outcome: "success",
  },
  {
    id: "card-declined",
    label: "Visa •••• 0002 (Declined)",
    brand: "Visa",
    number: "4000 0000 0000 0002",
    expiry: "12/28",
    cvv: "999",
    name: "Declined Test",
    outcome: "declined",
  },
];

export const PAYMENT_METHOD_TYPES = {
  CARD: "card",
  WALLET: "wallet",
  COD: "cod",
};

const DEFAULT_WALLET_BALANCE_CENTS = 50000; // $500.00 demo balance

export let paymentState;

loadPaymentState();

export function loadPaymentState() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(PAYMENT_STORAGE_KEY));
  } catch {
    saved = null;
  }

  paymentState = {
    selectedMethod: saved?.selectedMethod || PAYMENT_METHOD_TYPES.CARD,
    walletBalanceCents:
      typeof saved?.walletBalanceCents === "number"
        ? saved.walletBalanceCents
        : DEFAULT_WALLET_BALANCE_CENTS,
    cardDetails: {
      name: saved?.cardDetails?.name ?? DEMO_TEST_CARDS[0].name,
      number: saved?.cardDetails?.number ?? DEMO_TEST_CARDS[0].number,
      expiry: saved?.cardDetails?.expiry ?? DEMO_TEST_CARDS[0].expiry,
      cvv: saved?.cardDetails?.cvv ?? DEMO_TEST_CARDS[0].cvv,
    },
  };
}

function savePaymentState() {
  localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(paymentState));
}

export function setSelectedPaymentMethod(method) {
  if (!Object.values(PAYMENT_METHOD_TYPES).includes(method)) {
    return;
  }
  paymentState.selectedMethod = method;
  savePaymentState();
}

export function updateCardDetails(partialDetails) {
  paymentState.cardDetails = {
    ...paymentState.cardDetails,
    ...partialDetails,
  };
  savePaymentState();
}

export function applyDemoTestCard(presetId) {
  const preset = DEMO_TEST_CARDS.find((card) => card.id === presetId);
  if (!preset) {
    return null;
  }
  paymentState.selectedMethod = PAYMENT_METHOD_TYPES.CARD;
  paymentState.cardDetails = {
    name: preset.name,
    number: preset.number,
    expiry: preset.expiry,
    cvv: preset.cvv,
  };
  savePaymentState();
  return preset;
}

export function topUpDemoWallet(amountCents = 10000) {
  if (amountCents <= 0) {
    return paymentState.walletBalanceCents;
  }
  paymentState.walletBalanceCents += amountCents;
  savePaymentState();
  return paymentState.walletBalanceCents;
}

export function formatCardNumberInput(rawValue) {
  const digits = String(rawValue || "")
    .replace(/\D/g, "")
    .slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiryInput(rawValue) {
  const digits = String(rawValue || "")
    .replace(/\D/g, "")
    .slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export function detectCardBrand(cardNumber) {
  const digits = String(cardNumber || "").replace(/\D/g, "");
  if (digits.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Demo Card";
}

export function validateCardDetails(cardDetails) {
  const errors = {};
  const name = String(cardDetails?.name || "").trim();
  const digits = String(cardDetails?.number || "").replace(/\D/g, "");
  const expiry = String(cardDetails?.expiry || "").trim();
  const cvv = String(cardDetails?.cvv || "").trim();

  if (name.length < 2) {
    errors.name = "Enter the cardholder name.";
  }

  if (digits.length < 13 || digits.length > 16) {
    errors.number = "Enter a valid 13-16 digit demo card number.";
  }

  const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!expiryMatch) {
    errors.expiry = "Use MM/YY format.";
  } else {
    const month = Number(expiryMatch[1]);
    const year = 2000 + Number(expiryMatch[2]);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    if (month < 1 || month > 12) {
      errors.expiry = "Invalid expiration month.";
    } else if (
      year < currentYear ||
      (year === currentYear && month < currentMonth)
    ) {
      errors.expiry = "Demo card is expired.";
    }
  }

  if (!/^\d{3,4}$/.test(cvv)) {
    errors.cvv = "Enter 3 or 4 digits.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getSelectedPaymentSummary() {
  if (paymentState.selectedMethod === PAYMENT_METHOD_TYPES.CARD) {
    const digits = String(paymentState.cardDetails.number || "").replace(
      /\D/g,
      "",
    );
    const last4 = digits.slice(-4) || "0000";
    const brand = detectCardBrand(digits);
    return {
      type: PAYMENT_METHOD_TYPES.CARD,
      label: `${brand} ending in ${last4} (Demo)`,
      shortLabel: `${brand} •••• ${last4}`,
    };
  }

  if (paymentState.selectedMethod === PAYMENT_METHOD_TYPES.WALLET) {
    return {
      type: PAYMENT_METHOD_TYPES.WALLET,
      label: "Amazon Pay Demo Wallet",
      shortLabel: "Demo Wallet",
    };
  }

  return {
    type: PAYMENT_METHOD_TYPES.COD,
    label: "Cash on Delivery (Demo)",
    shortLabel: "Cash on Delivery",
  };
}

/**
 * Simulates processing a demo payment without any real network call.
 * Returns a resolved result object `{ success, transactionId, paymentMethod, error }`.
 */
export async function processDemoPayment(totalCents, options = {}) {
  const delayMs = typeof options.delayMs === "number" ? options.delayMs : 700;
  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  if (totalCents <= 0) {
    return {
      success: false,
      error: "Your cart is empty. Add items before placing an order.",
    };
  }

  const method = paymentState.selectedMethod;

  if (method === PAYMENT_METHOD_TYPES.CARD) {
    const validation = validateCardDetails(paymentState.cardDetails);
    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0];
      return {
        success: false,
        error: firstError,
        fieldErrors: validation.errors,
      };
    }

    const digits = String(paymentState.cardDetails.number).replace(/\D/g, "");
    if (digits.endsWith("0002")) {
      return {
        success: false,
        error:
          "Demo card declined (ending in 0002). Try the 4242 test card or another payment method.",
      };
    }

    const summary = getSelectedPaymentSummary();
    return {
      success: true,
      transactionId: generateTransactionId(),
      paymentMethod: summary,
      amountCents: totalCents,
    };
  }

  if (method === PAYMENT_METHOD_TYPES.WALLET) {
    if (paymentState.walletBalanceCents < totalCents) {
      return {
        success: false,
        error:
          "Insufficient Amazon Pay Demo Wallet balance. Top up your demo balance or choose another method.",
      };
    }

    paymentState.walletBalanceCents -= totalCents;
    savePaymentState();

    return {
      success: true,
      transactionId: generateTransactionId(),
      paymentMethod: getSelectedPaymentSummary(),
      amountCents: totalCents,
    };
  }

  return {
    success: true,
    transactionId: generateTransactionId(),
    paymentMethod: getSelectedPaymentSummary(),
    amountCents: totalCents,
  };
}

function generateTransactionId() {
  const randomPart = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `DEMO-TXN-${randomPart}`;
}
