// GET /api/track?orderNumber=PB-20261127-4821   (public)
// Returns ONLY non-sensitive fields — never the customer's name, phone, address or payment details.
import { fail, getDb, json } from "../../functions-lib/http.js";
import { courierStatusLabel } from "../../src/lib/steadfastStatus.js";

export async function onRequestGet({ request, env }) {
  const orderNumber = (new URL(request.url).searchParams.get("orderNumber") || "").trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,40}$/.test(orderNumber)) return fail("Invalid order number.", 400);

  let r;
  try {
    r = await getDb(env)
      .prepare("SELECT id, status, delivery_method, created_at, courier_consignment_id, courier_tracking_code, courier_tracking_link, courier_status FROM orders WHERE id = ?")
      .bind(orderNumber)
      .first();
  } catch (err) {
    console.error("[track] lookup failed", err);
    return fail("Lookup failed.", 500);
  }
  if (!r) return fail("Not found.", 404);

  let courier = null;
  if (r.courier_consignment_id) {
    const link = r.courier_tracking_link || "";
    courier = {
      provider: "Steadfast",
      trackingCode: r.courier_tracking_code || null,
      // Only ever hand out a link that really points at Steadfast.
      trackingLink: /^https:\/\/([a-z0-9-]+\.)?steadfast\.com\.bd\//i.test(link) ? link : null,
      statusLabel: courierStatusLabel(r.courier_status),
    };
  }
  return json({ orderNumber: r.id, status: r.status, createdAt: r.created_at, deliveryMethod: r.delivery_method, courier });
}
