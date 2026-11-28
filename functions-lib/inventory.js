// Stock reservation. Stock is taken when an order is placed and handed back if the order is
// cancelled (or if placing it fails half-way).
import { releaseCoupon } from "./coupons.js";

// Takes stock for every item in ONE atomic batch. Each UPDATE only succeeds if enough is left, so
// two customers can't both get the last unit. If any line fails, the lines that did succeed are
// put back and { ok:false, failed:[items] } is returned.
export async function reserveStock(db, items) {
  const now = new Date().toISOString();
  const results = await db.batch(
    items.map((i) =>
      db
        .prepare("UPDATE products SET stock = stock - ?1, updated_at = ?2 WHERE id = ?3 AND is_active = 1 AND stock >= ?1")
        .bind(i.qty, now, i.productId)
    )
  );
  const done = [];
  const failed = [];
  results.forEach((r, idx) => (r.meta.changes === 1 ? done : failed).push(items[idx]));
  if (failed.length) {
    await releaseStock(db, done);
    return { ok: false, failed };
  }
  return { ok: true };
}

export async function releaseStock(db, items) {
  if (!items.length) return;
  const now = new Date().toISOString();
  await db.batch(
    items.map((i) => db.prepare("UPDATE products SET stock = stock + ?1, updated_at = ?2 WHERE id = ?3").bind(i.qty, now, i.productId))
  );
}

// Gives back the stock and coupon use of a cancelled order - exactly once. The first statement
// "claims" the order (stock_reserved 1 -> 0); a second call, or an order placed before this
// feature existed (stock_reserved = 0), finds nothing to claim and does nothing.
export async function restoreOrderInventory(db, order) {
  const claim = await db.prepare("UPDATE orders SET stock_reserved = 0 WHERE id = ?1 AND stock_reserved = 1").bind(order.id).run();
  if (claim.meta.changes !== 1) return false;
  let items = [];
  try {
    items = JSON.parse(order.items);
  } catch {
    // nothing we can restore
  }
  await releaseStock(
    db,
    items.filter((i) => typeof i?.productId === "string" && Number(i.qty) > 0).map((i) => ({ productId: i.productId, qty: Number(i.qty) }))
  );
  await releaseCoupon(db, order.coupon_id);
  return true;
}
