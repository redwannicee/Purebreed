// Admin-panel helpers for the Steadfast courier. They call our own /api routes, which hold the
// Steadfast keys; the admin session cookie is sent automatically.
import { api } from "./api";

export const bookSteadfast = (orderId, overrides) => api("/api/steadfast/book", { method: "POST", body: { orderId, overrides } });
export const syncSteadfast = (orderId) => api("/api/steadfast/sync", { method: "POST", body: { orderId } });
export const checkSteadfast = () => api("/api/steadfast/check", { method: "POST", body: {} });
