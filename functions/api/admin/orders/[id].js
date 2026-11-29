// PATCH /api/admin/orders/<id>   { status }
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
  if (!body || !ORDER_STATUSES.includes(body.status)) return fail("Invalid status.");

  const db = getDb(env);
  const order = await db.prepare("SELECT id, status, items, coupon_id FROM orders WHERE id = ?").bind(params.id).first();
  if (!order) return fail("Order not found.", 404);
  if (order.status === "cancelled" && body.status !== "cancelled") {
    return fail("A cancelled order can't be reopened (its stock has already been returned). Ask the customer to place a new order.", 409);
  }

  await db.prepare("UPDATE orders SET status = ?1, updated_at = ?2 WHERE id = ?3").bind(body.status, new Date().toISOString(), params.id).run();

  if (body.status === "cancelled") {
    try {
      await restoreOrderInventory(db, order);
    } catch (err) {
      console.error("[admin/orders] cancelled but stock restore failed", params.id, err);
      return fail("Order cancelled, but returning its stock failed. Please adjust the stock in Admin -> Products.", 500);
    }
  }
  return json({ ok: true, status: body.status });
}
