// B2B quote requests: public create, admin read (via the backend).
import { api } from "./api";

export function createWholesaleRequest({ name, company, phone, estimatedQty, partnershipType, notes }) {
  return api("/api/wholesale", { method: "POST", body: { name, company, phone, estimatedQty, partnershipType, notes } });
}

export async function getWholesaleRequests() {
  return (await api("/api/admin/wholesale")).requests;
}
