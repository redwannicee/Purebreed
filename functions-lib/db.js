// Row <-> API-shape mappers and the small rate limiter. The API shapes deliberately match
// what the storefront/admin pages already expected, so the UI needed little change.

export function rowToProduct(r) {
  return {
    id: r.id,
    slug: r.slug,
    name_en: r.name_en,
    name_bn: r.name_bn,
    description_en: r.description_en,
    description_bn: r.description_bn,
    category: r.category,
    price: r.price,
    discountPrice: r.discount_price,
    unit: r.unit,
    imageUrl: r.image_url,
    stock: r.stock,
    isActive: !!r.is_active,
    isFeatured: !!r.is_featured,
    isRnD: !!r.is_rnd,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function rowToCourier(r) {
  if (!r.courier_consignment_id) return undefined;
  return {
    provider: r.courier_provider || "steadfast",
    consignmentId: r.courier_consignment_id,
    trackingCode: r.courier_tracking_code,
    trackingLink: r.courier_tracking_link,
    status: r.courier_status,
    codAmount: r.courier_cod_amount,
    bookedAt: r.courier_booked_at,
    lastSyncedAt: r.courier_synced_at,
  };
}

export function rowToOrder(r) {
  let items = [];
  try {
    items = JSON.parse(r.items);
  } catch {
    // leave empty
  }
  const order = {
    id: r.id,
    orderNumber: r.id,
    status: r.status,
    customer: { name: r.customer_name, phone: r.customer_phone, address: r.customer_address, area: r.customer_area },
    deliveryMethod: r.delivery_method,
    items,
    subtotal: r.subtotal,
    deliveryFee: r.delivery_fee,
    discount: r.discount || 0,
    couponCode: r.coupon_code || null,
    total: r.total,
    payment: {
      method: r.payment_method,
      transactionId: r.payment_txn_id,
      senderPhone: r.payment_sender_phone,
      verified: !!r.payment_verified,
    },
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
  const courier = rowToCourier(r);
  if (courier) order.courier = courier;
  return order;
}

// ---- tiny fixed-window rate limiter backed by D1 -----------------------------------------
export async function isLimited(db, key, limit, windowSec) {
  const row = await db.prepare("SELECT count, window_start FROM rate_limits WHERE key = ?").bind(key).first();
  const now = Math.floor(Date.now() / 1000);
  if (!row || now - row.window_start >= windowSec) return false;
  return row.count >= limit;
}

export async function recordHit(db, key, windowSec) {
  const now = Math.floor(Date.now() / 1000);
  const row = await db.prepare("SELECT window_start FROM rate_limits WHERE key = ?").bind(key).first();
  if (!row || now - row.window_start >= windowSec) {
    await db
      .prepare(
        "INSERT INTO rate_limits (key, count, window_start) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = ?2"
      )
      .bind(key, now)
      .run();
  } else {
    await db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").bind(key).run();
  }
  if (Math.random() < 0.02) {
    await db.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(now - 86400).run();
  }
}

export const clearHits = (db, key) => db.prepare("DELETE FROM rate_limits WHERE key = ?").bind(key).run();
