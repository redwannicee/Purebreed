// Admin-only coupon management (the server checks the admin session cookie).
import { api } from "./api";

export async function getCoupons() {
  return (await api("/api/admin/coupons")).coupons;
}
export const createCoupon = (data) => api("/api/admin/coupons", { method: "POST", body: data });
export const updateCoupon = (id, data) => api(`/api/admin/coupons/${encodeURIComponent(id)}`, { method: "PUT", body: data });
export const deleteCoupon = (id) => api(`/api/admin/coupons/${encodeURIComponent(id)}`, { method: "DELETE" });
