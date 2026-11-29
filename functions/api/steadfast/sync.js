// POST /api/steadfast/sync   (admin only)   Body: { orderId }
// Pulls the parcel's current status from Steadfast and updates the order.
// (Steadfast caches status answers for 60s, so polling faster is pointless.)
import { requireAdmin } from "../../../functions-lib/auth.js";
import { fail, getDb, json, readJson } from "../../../functions-lib/http.js";
import { fetchParcelStatus, SteadfastError } from "../../../functions-lib/steadfast.js";
import { orderStatusForCourier } from "../../../src/lib/steadfastStatus.js";
import { restoreOrderInventory } from "../../../functions-lib/inventory.js";

export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);

  const body = await readJson(request);
  const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";
  if (!orderId) return fail("Missing order.");

  const db = getDb(env);
  const order = await db.prepare("SELECT id, status, items, coupon_id, courier_consignment_id FROM orders WHERE id = ?").bind(orderId).first();
  if (!order) return fail("Order not found.", 404);
  if (!order.courier_consignment_id) return fail("This order has not been sent to Steadfast yet.");

  let status;
  try {
    status = await fetchParcelStatus(env, order.courier_consignment_id);
  } catch (err) {
    if (err instanceof SteadfastError) return fail(err.message, 502);
    console.error("[sync] unexpected", err);
    return fail("Unexpected error while syncing.", 500);
  }

  // Only CONFIRMED outcomes change the order itself (see src/lib/steadfastStatus.js).
  const now = new Date().toISOString();
  const mapped = orderStatusForCourier(status);
  const newOrderStatus = mapped && order.status !== "delivered" ? mapped : order.status;
  await db
    .prepare("UPDATE orders SET courier_status = ?1, courier_synced_at = ?2, status = ?3, updated_at = ?2 WHERE id = ?4")
    .bind(status, now, newOrderStatus, orderId)
    .run();
  // A courier-confirmed cancellation returns the stock, same as cancelling in the admin panel.
  if (newOrderStatus === "cancelled" && order.status !== "cancelled") {
    try {
      await restoreOrderInventory(db, order);
    } catch (err) {
      console.error("[sync] cancelled but stock restore failed", orderId, err);
    }
  }
  return json({ ok: true, courierStatus: status, lastSyncedAt: now, status: newOrderStatus });
}
