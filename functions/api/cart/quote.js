// POST /api/cart/quote   (public, read-only)
// Body: { items:[{productId, qty}], couponCode? }
// Tells the cart/checkout what things cost RIGHT NOW (prices, stock, availability) and what a
// coupon would take off. Nothing is reserved or changed - the real charge is decided in /api/orders.
import { fail, getDb, json, readJson } from "../../../functions-lib/http.js";
import { buildLines, loadProducts, parseWanted, sumLines } from "../../../functions-lib/pricing.js";
import { couponLabel, evaluateCoupon, findCoupon, normalizeCouponCode } from "../../../functions-lib/coupons.js";

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");
  const parsed = parseWanted(body.items);
  if (parsed.error) return fail(parsed.error);

  let lines;
  let subtotal;
  let coupon = null;
  let couponError = null;
  let discount = 0;
  try {
    const db = getDb(env);
    lines = buildLines(parsed.wanted, await loadProducts(db, [...parsed.wanted.keys()]));
    subtotal = sumLines(lines);
    const code = normalizeCouponCode(body.couponCode);
    if (code) {
      const row = await findCoupon(db, code);
      const result = evaluateCoupon(row, subtotal);
      if (result.error) couponError = result.error;
      else {
        discount = result.discount;
        coupon = { code: row.code, label: couponLabel(row), discount };
      }
    }
  } catch (err) {
    console.error("[cart/quote] failed", err);
    return fail("Could not check your cart.", 500);
  }

  return json({
    ok: true,
    lines: lines.map((l) => ({
      productId: l.productId,
      available: l.available,
      ...(l.available ? { name_en: l.name_en, name_bn: l.name_bn, unit: l.unit, imageUrl: l.imageUrl, price: l.price, stock: l.stock } : {}),
    })),
    subtotal,
    discount,
    coupon,
    couponError,
  });
}
