// PUT    /api/admin/coupons/<id>   update (the usage counter is kept)
// DELETE /api/admin/coupons/<id>   delete (past orders keep their discount and coupon code)
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { parseCoupon } from "../../../../functions-lib/couponInput.js";
import { fail, getDb, json, readJson } from "../../../../functions-lib/http.js";

export async function onRequestPut({ request, env, params }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");
  const parsed = parseCoupon(body);
  if (parsed.error) return fail(parsed.error);
  const c = parsed.value;

  try {
    const res = await getDb(env)
      .prepare(
        `UPDATE coupons SET code=?1, type=?2, value=?3, min_subtotal=?4, max_discount=?5, usage_limit=?6, starts_at=?7, expires_at=?8,
           is_active=?9, note=?10, updated_at=?11 WHERE id=?12`
      )
      .bind(c.code, c.type, c.value, c.min_subtotal, c.max_discount, c.usage_limit, c.starts_at, c.expires_at, c.is_active, c.note, new Date().toISOString(), params.id)
      .run();
    if (res.meta.changes !== 1) return fail("Coupon not found.", 404);
  } catch (err) {
    if (/UNIQUE/i.test(String(err?.message))) return fail("A coupon with this code already exists.", 409);
    console.error("[admin/coupons] update failed", err);
    return fail("Could not save the coupon.", 500);
  }
  return json({ ok: true });
}

export async function onRequestDelete({ request, env, params }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const res = await getDb(env).prepare("DELETE FROM coupons WHERE id = ?").bind(params.id).run();
  if (res.meta.changes !== 1) return fail("Coupon not found.", 404);
  return json({ ok: true });
}
