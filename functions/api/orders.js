// POST /api/orders   (public guest checkout)
// Body: { customer:{name,phone,address,area}, deliveryMethod, items:[{productId, qty}],
//         payment:{method, transactionId, senderPhone}, notes }
//
// The browser only says WHAT and HOW MANY. Prices, subtotal, delivery fee and total are all
// computed here from the products table, so a tampered request can't change what's charged.
import { isLimited, recordHit } from "../../functions-lib/db.js";
import { clientIp, cut, fail, getDb, json, readJson } from "../../functions-lib/http.js";
import { DELIVERY_FEE_HOME, DELIVERY_FEE_PICKUP, DELIVERY_METHODS, MANUAL_VERIFY_METHODS, PAYMENT_METHODS } from "../../src/lib/shop.js";

const ORDERS_PER_HOUR = 10;

// PB-YYYYMMDD-NNNN, dated in Bangladesh time (UTC+6).
function newOrderNumber() {
  const dhaka = new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  return `PB-${dhaka}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");

  // ---- validate input
  const c = body.customer || {};
  const name = cut(c.name, 100);
  const phone = cut(c.phone, 30);
  const address = cut(c.address, 400);
  const area = cut(c.area, 100);
  if (!name || !phone) return fail("Name and phone number are required.");
  if (phone.replace(/\D/g, "").length < 10) return fail("Enter a valid phone number.");

  const deliveryMethod = body.deliveryMethod;
  if (!DELIVERY_METHODS.includes(deliveryMethod)) return fail("Choose a delivery method.");
  if (deliveryMethod === "home_delivery" && !address) return fail("A delivery address is required for home delivery.");

  const pay = body.payment || {};
  if (!PAYMENT_METHODS.includes(pay.method)) return fail("Choose a payment method.");
  const manual = MANUAL_VERIFY_METHODS.includes(pay.method);
  const txn = manual ? cut(pay.transactionId, 80) : null;
  const senderPhone = manual ? cut(pay.senderPhone, 30) : null;
  if (manual && (!txn || !senderPhone)) return fail("Enter the transaction ID and the phone number you paid from.");

  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) return fail("Your cart is empty.");
  const wanted = new Map(); // productId -> qty (duplicates merged)
  for (const it of body.items) {
    const qty = Math.floor(Number(it?.qty));
    if (typeof it?.productId !== "string" || !(qty >= 1 && qty <= 99)) return fail("Invalid cart item.");
    wanted.set(it.productId, (wanted.get(it.productId) || 0) + qty);
  }

  const db = getDb(env);
  const limitKey = `order:${clientIp(request)}`;
  if (await isLimited(db, limitKey, ORDERS_PER_HOUR, 3600)) {
    return fail("Too many orders from this connection. Please try again later or call us.", 429);
  }

  // ---- price everything from the database
  const ids = [...wanted.keys()];
  const rows = (
    await db
      .prepare(`SELECT id, name_en, name_bn, price, discount_price, stock FROM products WHERE is_active = 1 AND id IN (${ids.map(() => "?").join(",")})`)
      .bind(...ids)
      .all()
  ).results;
  const byId = new Map(rows.map((r) => [r.id, r]));

  const items = [];
  for (const [id, qty] of wanted) {
    const p = byId.get(id);
    if (!p) return fail("A product in your cart is no longer available. Please refresh your cart.", 409);
    if (p.stock < qty) return fail(`Only ${Math.max(p.stock, 0)} of "${p.name_en}" in stock.`, 409);
    const price = p.discount_price || p.price; // same rule as the cart
    items.push({ productId: id, name_en: p.name_en, name_bn: p.name_bn, price, qty, subtotal: price * qty });
  }
  const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
  const deliveryFee = deliveryMethod === "home_delivery" ? DELIVERY_FEE_HOME : DELIVERY_FEE_PICKUP;
  const total = subtotal + deliveryFee;

  // ---- insert (retry if the random order number collides)
  const now = new Date().toISOString();
  const notes = cut(body.notes, 500);
  let orderNumber;
  for (let attempt = 0; attempt < 5; attempt++) {
    orderNumber = newOrderNumber();
    try {
      await db
        .prepare(
          `INSERT INTO orders (id, status, customer_name, customer_phone, customer_address, customer_area, delivery_method, items,
             subtotal, delivery_fee, total, payment_method, payment_txn_id, payment_sender_phone, payment_verified, notes, created_at, updated_at)
           VALUES (?1,'pending',?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,0,?14,?15,?15)`
        )
        .bind(orderNumber, name, phone, address, area, deliveryMethod, JSON.stringify(items), subtotal, deliveryFee, total, pay.method, txn, senderPhone, notes, now)
        .run();
      await recordHit(db, limitKey, 3600);
      return json({ ok: true, orderNumber, id: orderNumber, status: "pending", subtotal, deliveryFee, total, createdAt: now });
    } catch (err) {
      if (/UNIQUE/i.test(String(err?.message)) && attempt < 4) continue;
      console.error("[orders] insert failed", err);
      return fail("Could not place the order. Please try again.", 500);
    }
  }
  return fail("Could not place the order. Please try again.", 500);
}
