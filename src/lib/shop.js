// Shop rules shared by the checkout page (display) and the server (enforcement).
// The server never trusts the browser for prices or fees — it recomputes them.
export const DELIVERY_FEE_HOME = 80;
export const DELIVERY_FEE_PICKUP = 0;
export const DELIVERY_METHODS = ["home_delivery", "pickup"];
export const PAYMENT_METHODS = ["cod", "bkash", "nagad", "bank_transfer"];
export const MANUAL_VERIFY_METHODS = ["bkash", "nagad", "bank_transfer"];
