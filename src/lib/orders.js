// Orders: guest checkout + public tracking + admin management, all via our own backend.
import { api, backendMissing, isDev } from "./api";

// Guest checkout. The browser sends only WHAT was bought (product id + quantity); the server
// looks up the real prices, adds the delivery fee, and generates the order number.
export async function createOrder({ customer, deliveryMethod, items, payment, notes, couponCode }) {
  try {
    return await api("/api/orders", {
      method: "POST",
      body: { customer, deliveryMethod, items: items.map((i) => ({ productId: i.productId, qty: i.qty })), payment, notes, couponCode: couponCode || undefined },
    });
  } catch (err) {
    if (backendMissing(err) && isDev) return { orderNumber: `LOCAL-${Date.now()}` }; // local `npm run dev` only
    throw err;
  }
}

// Public lookup for /track-order: returns only status, date and courier tracking info.
export async function getOrderByNumber(orderNumber) {
  if (!orderNumber) return null;
  try {
    return await api(`/api/track?orderNumber=${encodeURIComponent(orderNumber.trim())}`);
  } catch (err) {
    if (err.status === 404 || err.status === 400) return null;
    throw err;
  }
}

// --- Admin-only below ---

export async function getOrders({ status, pageLimit = 50 } = {}) {
  const q = new URLSearchParams({ limit: String(pageLimit) });
  if (status && status !== "all") q.set("status", status);
  return (await api(`/api/admin/orders?${q}`)).orders;
}

export function updateOrderStatus(id, status) {
  return api(`/api/admin/orders/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } });
}

export function setPaymentVerified(id, paymentVerified) {
  return api(`/api/admin/orders/${encodeURIComponent(id)}`, { method: "PATCH", body: { paymentVerified } });
}

export async function getAdminStats() {
  return api("/api/admin/stats");
}
