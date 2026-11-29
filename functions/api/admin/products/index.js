// GET  /api/admin/products   all products incl. inactive
// POST /api/admin/products   create
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { rowToProduct } from "../../../../functions-lib/db.js";
import { fail, getDb, json, readJson } from "../../../../functions-lib/http.js";
import { parseProduct } from "../../../../functions-lib/productInput.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const rows = (await getDb(env).prepare("SELECT * FROM products ORDER BY created_at DESC LIMIT 1000").all()).results;
  return json({ ok: true, products: rows.map(rowToProduct) });
}

export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");
  const parsed = parseProduct(body);
  if (parsed.error) return fail(parsed.error);
  const p = parsed.value;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await getDb(env)
      .prepare(
        `INSERT INTO products (id, slug, name_en, name_bn, description_en, description_bn, category, price, discount_price, unit, image_url, stock, is_active, is_featured, is_rnd, created_at, updated_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?16)`
      )
      .bind(id, p.slug, p.name_en, p.name_bn, p.description_en, p.description_bn, p.category, p.price, p.discount_price, p.unit, p.image_url, p.stock, p.is_active, p.is_featured, p.is_rnd, now)
      .run();
  } catch (err) {
    if (/UNIQUE/i.test(String(err?.message))) return fail("A product with this URL slug already exists. Change the slug.", 409);
    console.error("[admin/products] create failed", err);
    return fail("Could not save the product.", 500);
  }
  return json({ ok: true, id });
}
