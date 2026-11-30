// Shop rules shared by the checkout page (display) and the server (enforcement).
// The server never trusts the browser for prices or fees — it recomputes them.
export const DELIVERY_FEE_HOME = 80;
export const DELIVERY_FEE_PICKUP = 0;
export const DELIVERY_METHODS = ["home_delivery", "pickup"];
// Only these are accepted for NEW orders (the server enforces it). Older orders placed with
// bKash / Nagad / bank transfer keep displaying correctly in the admin panel and receipts.
export const PAYMENT_METHODS = ["cod", "rocket"];
// Methods where the customer pays first and gives a transaction ID that the admin verifies.
export const MANUAL_VERIFY_METHODS = ["rocket"];

// Bangladeshi mobile number: "eleven digits beginning 01". Accepts +8801..., 8801..., spaces, dashes
// and Bangla numerals. Returns the clean 11-digit number, or null when it isn't valid.
// Used by the checkout form, the order API and Steadfast booking so they all agree.
export function normalizePhone(raw) {
  const ascii = String(raw || "").replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  let digits = ascii.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) digits = `0${digits.slice(3)}`;
  if (digits.length === 10 && digits.startsWith("1")) digits = `0${digits}`;
  return /^01\d{9}$/.test(digits) ? digits : null;
}
