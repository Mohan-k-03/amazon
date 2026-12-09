import {
  renderOrderSummary,
  updateCheckoutHeaderCount,
} from "./checkout/orderSummry.js";
import { renderPaymentSummary } from "./checkout/paymentsummary.js";

updateCheckoutHeaderCount();
renderOrderSummary();
renderPaymentSummary();
