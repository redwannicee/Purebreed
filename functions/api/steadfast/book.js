// POST /api/steadfast/book   (admin only)
// Body: { orderId, overrides?: { recipient_name, recipient_phone, recipient_address, cod_amount, note } }
//
// Books ONE parcel with Steadfast and stores the result on the order.
// Double-click safe: a single atomic UPDATE takes a lock on the order (only one request can win
// it), and Steadfast itself refuses a repeated invoice.
import { requireAdmin } from "../../../functions-lib/auth.js";
import { rowToCourier } from "../../../functions-lib/db.js";
import { cut, fail, getDb, json, readJson } from "../../../functions-lib/http.js";
import { createParcel, normalizePhone, SteadfastError } from "../../../functions-lib/steadfast.js";

const LOCK_MS = 2 * 60 * 1000;

export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);

  const body = await readJson(request);
  if (!body) return fail("Invalid request.");
  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  if (!orderId) return fail("Missing order.");
  const o = body.overrides || {};

  const db = getDb(env);
  const order = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  if (!order) return fail("Order not found.", 404);
  if (order.courier_consignment_id) return fail("This order is already booked with Steadfast.", 409);
  if (order.delivery_method !== "home_delivery") return fail("Only home-delivery orders can be sent to a courier.");
  if (order.status === "cancelled") return fail("This order is cancelled.");

  // 1) Take the lock atomically. Exactly one concurrent request can change a row.
  const nowIso = new Date().toISOString();
  const staleIso = new Date(Date.now() - LOCK_MS).toISOString();
  const lock = await db
    .prepare(
      "UPDATE orders SET courier_lock = ?1 WHERE id = ?2 AND courier_consignment_id IS NULL AND (courier_lock IS NULL OR courier_lock < ?3)"
    )
    .bind(nowIso, orderId, staleIso)
    .run();
  if (lock.meta.changes !== 1) return fail("A booking for this order is already in progress. Wait a moment and refresh.", 409);

  const releaseLock = () => db.prepare("UPDATE orders SET courier_lock = NULL WHERE id = ?").bind(orderId).run().catch(() => {});

  // 2) Build and validate the Steadfast payload.
  const name = cut(o.recipient_name ?? order.customer_name, 100);
  const phone = normalizePhone(o.recipient_phone ?? order.customer_phone);
  const address = cut(o.recipient_address ?? [order.customer_address, order.customer_area].filter(Boolean).join(", "), 490);
  const defaultCod = order.payment_method === "cod" ? Number(order.total) : 0; // prepaid -> collect nothing
  const cod = o.cod_amount === undefined || o.cod_amount === "" ? defaultCod : Number(o.cod_amount);

  if (!name) { await releaseLock(); return fail("Recipient name is required."); }
  if (!phone) { await releaseLock(); return fail("Phone must be 11 digits starting with 01 (e.g. 01712345678). Fix it in the booking form."); }
  if (!address) { await releaseLock(); return fail("Delivery address is required."); }
  if (!Number.isFinite(cod) || cod < 0 || cod > 1000000) { await releaseLock(); return fail("COD amount must be between 0 and 1,000,000."); }
  // Steadfast: letters, digits, hyphens and underscores only.
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(order.id)) { await releaseLock(); return fail("Order number has characters Steadfast does not accept as an invoice."); }

  let items = [];
  try { items = JSON.parse(order.items); } catch { /* keep empty */ }
  const payload = {
    invoice: order.id,
    recipient_name: name,
    recipient_phone: phone,
    recipient_address: address,
    cod_amount: cod,
    item_description: cut(items.map((i) => `${i.name_en} x${i.qty}`).join(", "), 255) || undefined,
    total_lot: items.reduce((n, i) => n + (Number(i.qty) || 0), 0) || 1,
    delivery_type: 0, // home delivery
  };
  const note = cut(o.note ?? order.notes, 480);
  if (note) payload.note = note;

  // 3) Book with Steadfast.
  let parcel;
  try {
    parcel = await createParcel(env, payload);
  } catch (err) {
    await releaseLock();
    if (err instanceof SteadfastError) return fail(err.message, err.status === 422 ? 422 : 502);
    console.error("[book] unexpected", err);
    return fail("Unexpected error while booking.", 500);
  }

  // 4) Save the result (and move the order to "shipped" once the courier has it).
  const now = new Date().toISOString();
  try {
    await db
      .prepare(
        `UPDATE orders SET courier_provider='steadfast', courier_consignment_id=?1, courier_tracking_code=?2, courier_tracking_link=?3,
           courier_status=?4, courier_cod_amount=?5, courier_booked_at=?6, courier_synced_at=?6, courier_lock=NULL,
           status = CASE WHEN status IN ('pending','confirmed','processing') THEN 'shipped' ELSE status END,
           updated_at=?6 WHERE id=?7`
      )
      .bind(parcel.consignmentId, parcel.trackingCode, parcel.trackingLink, parcel.status, cod, now, orderId)
      .run();
  } catch (err) {
    // The parcel EXISTS at Steadfast; make sure the admin knows the IDs.
    console.error("[book] parcel booked but saving failed", parcel, err);
    return fail(`Parcel was booked (consignment ${parcel.consignmentId}, tracking ${parcel.trackingCode}) but saving it to the order failed. Note these down and add them manually.`, 500);
  }

  const saved = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  return json({ ok: true, courier: rowToCourier(saved), status: saved.status });
}
