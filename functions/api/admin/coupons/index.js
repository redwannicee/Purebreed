// GET  /api/admin/coupons   all coupons
// POST /api/admin/coupons   create
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { parseCoupon } from "../../../../functions-lib/couponInput.js";
import { rowToCoupon } from "../../../../functions-lib/coupons.js";
import { fail, getDb, json, readJson } from "../../../../functions-lib/http.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const rows = (await getDb(env).prepare("SELECT * FROM coupons ORDER BY created_at DESC LIMIT 500").all()).results;
  return json({ ok: true, coupons: rows.map(rowToCoupon) });
}

export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");
  const parsed = parseCoupon(body);
  if (parsed.error) return fail(parsed.error);
  const c = parsed.value;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await getDb(env)
      .prepare(
        `INSERT INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, used_count, starts_at, expires_at, is_active, note, created_at, updated_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,0,?8,?9,?10,?11,?12,?12)`
      )
      .bind(id, c.code, c.type, c.value, c.min_subtotal, c.max_discount, c.usage_limit, c.starts_at, c.expires_at, c.is_active, c.note, now)
      .run();
  } catch (err) {
    if (/UNIQUE/i.test(String(err?.message))) return fail("A coupon with this code already exists.", 409);
    console.error("[admin/coupons] create failed", err);
    return fail("Could not save the coupon. (Has migration 0002 been run? See DEPLOY.md.)", 500);
  }
  return json({ ok: true, id });
}
