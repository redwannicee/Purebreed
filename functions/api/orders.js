
// POST /api/orders   (public guest checkout)
// Body: { customer:{name,phone,address,area}, deliveryMethod, items:[{productId, qty}],
//         payment:{method, transactionId, senderPhone}, notes, couponCode? }
//
// The browser only says WHAT and HOW MANY (and an optional coupon code). Prices, discount, delivery
// fee and total are all computed here from the database, so a tampered request can't change what's
// charged. Stock and coupon usage are reserved when the order is placed.

import { isLimited, recordHit } from "../../functions-lib/db.js";
import { clientIp, cut, fail, getDb, json, readJson } from "../../functions-lib/http.js";
import { buildLines, loadProducts, parseWanted, sumLines } from "../../functions-lib/pricing.js";
import {
  evaluateCoupon,
  findCoupon,
  normalizeCouponCode,
  releaseCoupon,
  reserveCoupon,
} from "../../functions-lib/coupons.js";
import { releaseStock, reserveStock } from "../../functions-lib/inventory.js";
import {
  DELIVERY_FEE_HOME,
  DELIVERY_FEE_PICKUP,
  DELIVERY_METHODS,
  MANUAL_VERIFY_METHODS,
  PAYMENT_METHODS,
  normalizePhone,
} from "../../src/lib/shop.js";

const ORDERS_PER_HOUR = 10;

// PB-YYYYMMDD-NNNN, dated in Bangladesh time (UTC+6).
function newOrderNumber() {
  const dhaka = new Date(Date.now() + 6 * 3600 * 1000)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  return `PB-${dhaka}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");

  // ---- validate customer input
  const c = body.customer || {};
  const name = cut(c.name, 100);
  const rawPhone = cut(c.phone, 30);
  const address = cut(c.address, 400);
  const area = cut(c.area, 100);

  if (!name || !rawPhone) {
    return fail("Name and phone number are required.");
  }

  // Same rule Steadfast enforces: 11 digits, starts with 01.
  const phone = normalizePhone(rawPhone);

  if (!phone) {
    return fail(
      "Enter a valid 11-digit mobile number starting with 01 (for example 01712345678)."
    );
  }

  const deliveryMethod = body.deliveryMethod;

  if (!DELIVERY_METHODS.includes(deliveryMethod)) {
    return fail("Choose a delivery method.");
  }

  if (deliveryMethod === "home_delivery" && !address) {
    return fail("A delivery address is required for home delivery.");
  }

  // ---- validate payment
  const pay = body.payment || {};

  if (!PAYMENT_METHODS.includes(pay.method)) {
    return fail("Choose a payment method.");
  }

  const manual = MANUAL_VERIFY_METHODS.includes(pay.method);
  const txn = manual ? cut(pay.transactionId, 80) : null;
  const senderPhone = manual ? cut(pay.senderPhone, 30) : null;

  if (manual && (!txn || !senderPhone)) {
    return fail(
      "Enter the transaction ID and the phone number you paid from."
    );
  }

  // ---- validate requested products
  const parsed = parseWanted(body.items);

  if (parsed.error) {
    return fail(parsed.error);
  }

  const wanted = parsed.wanted;
  const db = getDb(env);

  // ---- rate limit
  const limitKey = `order:${clientIp(request)}`;

  if (await isLimited(db, limitKey, ORDERS_PER_HOUR, 3600)) {
    return fail(
      "Too many orders from this connection. Please try again later or call us.",
      429
    );
  }

  // ---- calculate prices using database values
  const byId = await loadProducts(db, [...wanted.keys()]);
  const lines = buildLines(wanted, byId);

  for (const l of lines) {
    if (!l.available) {
      return fail(
        "A product in your cart is no longer available. Please refresh your cart.",
        409
      );
    }

    if (l.stock < l.qty) {
      return fail(
        l.stock > 0
          ? `Only ${l.stock} of "${l.name_en}" in stock. Please reduce the quantity.`
          : `"${l.name_en}" is out of stock. Please remove it from your cart.`,
        409
      );
    }
  }

  const items = lines.map((l) => ({
    productId: l.productId,
    name_en: l.name_en,
    name_bn: l.name_bn,
    price: l.price,
    qty: l.qty,
    subtotal: l.subtotal,
  }));

  const subtotal = sumLines(lines);

  // ---- validate optional coupon
  // Delivery fee is never discounted.
  let coupon = null;
  let discount = 0;

  const code = normalizeCouponCode(body.couponCode);

  if (code) {
    const row = await findCoupon(db, code);
    const result = evaluateCoupon(row, subtotal);

    if (result.error) {
      return fail(result.error, 400);
    }

    coupon = row;
    discount = result.discount;
  }

  const deliveryFee =
    deliveryMethod === "home_delivery"
      ? DELIVERY_FEE_HOME
      : DELIVERY_FEE_PICKUP;

  const total = subtotal - discount + deliveryFee;

  // ---- reserve stock atomically
  const reserved = await reserveStock(
    db,
    items.map((i) => ({
      productId: i.productId,
      qty: i.qty,
    }))
  );

  if (!reserved.ok) {
    const first = items.find(
      (i) => i.productId === reserved.failed[0].productId
    );

    const now = await db
      .prepare("SELECT stock FROM products WHERE id = ?")
      .bind(first.productId)
      .first();

    const left = Math.max(now?.stock ?? 0, 0);

    return fail(
      left > 0
        ? `Only ${left} of "${first.name_en}" left in stock. Please reduce the quantity.`
        : `Sorry, "${first.name_en}" just sold out. Please remove it from your cart.`,
      409
    );
  }

  // Track whether the coupon reservation actually succeeded.
  // Never release a coupon use that this order did not reserve.
  let couponReserved = false;

  // ---- rollback reservations if order creation fails
  const rollback = async () => {
    try {
      await releaseStock(
        db,
        items.map((i) => ({
          productId: i.productId,
          qty: i.qty,
        }))
      );
    } catch (err) {
      console.error(
        "[orders] stock rollback failed",
        items.map((i) => i.productId),
        err
      );
    }

    if (couponReserved && coupon) {
      try {
        await releaseCoupon(db, coupon.id);
        couponReserved = false;
      } catch (err) {
        console.error(
          "[orders] coupon rollback failed",
          coupon.id,
          err
        );
      }
    }
  };

  // ---- reserve one coupon use atomically
  if (coupon) {
    const reservedCoupon = await reserveCoupon(db, coupon.id);

    if (!reservedCoupon) {
      // Only stock was reserved. The coupon was NOT reserved,
      // so rollback must not decrement its used_count.
      await rollback();

      return fail(
        "This coupon has just reached its usage limit.",
        409
      );
    }

    couponReserved = true;
  }

  // ---- insert order
  const now = new Date().toISOString();
  const notes = cut(body.notes, 500);

  let createdOrder = false;
  let orderNumber = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = newOrderNumber();

    try {
      await db
        .prepare(
          `INSERT INTO orders (
            id,
            status,
            customer_name,
            customer_phone,
            customer_address,
            customer_area,
            delivery_method,
            items,
            subtotal,
            delivery_fee,
            total,
            payment_method,
            payment_txn_id,
            payment_sender_phone,
            payment_verified,
            notes,
            coupon_id,
            coupon_code,
            discount,
            stock_reserved,
            created_at,
            updated_at
          )
          VALUES (
            ?1, 'pending', ?2, ?3, ?4, ?5, ?6, ?7,
            ?8, ?9, ?10, ?11, ?12, ?13, 0, ?14,
            ?15, ?16, ?17, 1, ?18, ?18
          )`
        )
        .bind(
          candidate,
          name,
          phone,
          address,
          area,
          deliveryMethod,
          JSON.stringify(items),
          subtotal,
          deliveryFee,
          total,
          pay.method,
          txn,
          senderPhone,
          notes,
          coupon?.id ?? null,
          coupon?.code ?? null,
          discount,
          now
        )
        .run();

      orderNumber = candidate;
      createdOrder = true;
      break;
    } catch (err) {
      if (/UNIQUE/i.test(String(err?.message)) && attempt < 4) {
        continue;
      }

      console.error("[orders] insert failed", err);
      break;
    }
  }

  // ---- restore reservations if no order was created
  if (!createdOrder) {
    await rollback();

    return fail(
      "Could not place the order. Please try again.",
      500
    );
  }

  // The order now exists. Its stock and coupon reservations belong to it.
  // Do not roll them back if rate-limit recording fails.
  try {
    await recordHit(db, limitKey, 3600);
  } catch (err) {
    console.error(
      "[orders] order created but rate-limit recording failed",
      orderNumber,
      err
    );
  }

  return json({
    ok: true,
    orderNumber,
    id: orderNumber,
    status: "pending",
    subtotal,
    discount,
    couponCode: coupon?.code ?? null,
    deliveryFee,
    total,
    createdAt: now,
  });
}
