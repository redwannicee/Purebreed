// Coupon rules. The server is the only place a discount is decided; the browser just displays it.
export const normalizeCouponCode = (v) => String(v ?? "").trim().toUpperCase().slice(0, 40);

// Today's date in Bangladesh (UTC+6) as YYYY-MM-DD. Coupon start/end dates are Bangladesh dates.
export const dhakaToday = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

const round2 = (n) => Math.round(n * 100) / 100;
const taka = (n) => `৳${Number(n).toLocaleString("en-BD")}`;

export const couponLabel = (c) => (c.type === "percent" ? `${c.value}% off` : `${taka(c.value)} off`);

export async function findCoupon(db, code) {
  if (!code) return null;
  return (await db.prepare("SELECT * FROM coupons WHERE code = ?").bind(code).first()) || null;
}

// Returns { discount } or { error }. `row` may be null (unknown code).
export function evaluateCoupon(row, subtotal) {
  if (!row || !row.is_active) return { error: "This coupon code is not valid." };
  const today = dhakaToday();
  if (row.starts_at && today < row.starts_at) return { error: "This coupon is not active yet." };
  if (row.expires_at && today > row.expires_at) return { error: "This coupon has expired." };
  if (row.usage_limit != null && row.used_count >= row.usage_limit) return { error: "This coupon has reached its usage limit." };
  if (subtotal < row.min_subtotal) return { error: `This coupon needs a cart subtotal of at least ${taka(row.min_subtotal)}.` };

  let discount = row.type === "percent" ? (subtotal * row.value) / 100 : row.value;
  if (row.type === "percent" && row.max_discount) discount = Math.min(discount, row.max_discount);
  discount = round2(Math.min(discount, subtotal)); // never more than the goods cost
  if (!(discount > 0)) return { error: "This coupon does not apply to your cart." };
  return { discount };
}

// Take one use. The WHERE clause re-checks the limit, so two simultaneous orders can't both
// take the last use. Returns true if the use was taken.
export async function reserveCoupon(db, id) {
  const r = await db
    .prepare(
      "UPDATE coupons SET used_count = used_count + 1, updated_at = ?1 WHERE id = ?2 AND is_active = 1 AND (usage_limit IS NULL OR used_count < usage_limit)"
    )
    .bind(new Date().toISOString(), id)
    .run();
  return r.meta.changes === 1;
}

export async function releaseCoupon(db, id) {
  if (!id) return;
  await db.prepare("UPDATE coupons SET used_count = MAX(used_count - 1, 0) WHERE id = ?").bind(id).run();
}

export function rowToCoupon(r) {
  return {
    id: r.id,
    code: r.code,
    type: r.type,
    value: r.value,
    minSubtotal: r.min_subtotal,
    maxDiscount: r.max_discount,
    usageLimit: r.usage_limit,
    usedCount: r.used_count,
    startsAt: r.starts_at,
    expiresAt: r.expires_at,
    isActive: !!r.is_active,
    note: r.note,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}
