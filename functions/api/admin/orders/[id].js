// PATCH /api/admin/orders/<id>   { status?, paymentVerified? }
// Cancelling an order hands its stock (and coupon use) back. A cancelled order can't be reopened,
// because its stock has already been returned and may have been sold to someone else.
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { fail, getDb, json, readJson } from "../../../../functions-lib/http.js";
import { restoreOrderInventory } from "../../../../functions-lib/inventory.js";
import { ORDER_STATUSES } from "../../../../src/lib/utils.js";

export async function onRequestPatch({ request, env, params }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const body = await readJson(request);
  const hasStatus = body && body.status !== undefined;
  const hasVerified = body && typeof body.paymentVerified === "boolean";
  if (!body || (!hasStatus && !hasVerified) || (hasStatus && !ORDER_STATUSES.includes(body.status))) return fail("Invalid request.");

  const db = getDb(env);
  const order = await db.prepare("SELECT id, status, items, coupon_id FROM orders WHERE id = ?").bind(params.id).first();
  if (!order) return fail("Order not found.", 404);
  if (hasStatus && order.status === "cancelled" && body.status !== "cancelled") {
    return fail("A cancelled order can't be reopened (its stock has already been returned). Ask the customer to place a new order.", 409);
  }

  const now = new Date().toISOString();
  if (hasStatus) await db.prepare("UPDATE orders SET status = ?1, updated_at = ?2 WHERE id = ?3").bind(body.status, now, params.id).run();
  // The admin confirms a Rocket / bKash / Nagad / bank payment by hand after checking the transaction ID.
  if (hasVerified) await db.prepare("UPDATE orders SET payment_verified = ?1, updated_at = ?2 WHERE id = ?3").bind(body.paymentVerified ? 1 : 0, now, params.id).run();

  if (hasStatus && body.status === "cancelled") {
    try {
      await restoreOrderInventory(db, order);
    } catch (err) {
      console.error("[admin/orders] cancelled but stock restore failed", params.id, err);
      return fail("Order cancelled, but returning its stock failed. Please adjust the stock in Admin -> Products.", 500);
    }
  }
  return json({ ok: true, ...(hasStatus ? { status: body.status } : {}), ...(hasVerified ? { paymentVerified: body.paymentVerified } : {}) });
}
