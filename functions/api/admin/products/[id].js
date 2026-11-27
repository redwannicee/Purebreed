// PUT    /api/admin/products/<id>   update
// DELETE /api/admin/products/<id>   delete
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { fail, getDb, json, readJson } from "../../../../functions-lib/http.js";
import { parseProduct } from "../../../../functions-lib/productInput.js";

export async function onRequestPut({ request, env, params }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");
  const parsed = parseProduct(body);
  if (parsed.error) return fail(parsed.error);
  const p = parsed.value;

  try {
    const res = await getDb(env)
      .prepare(
        `UPDATE products SET slug=?1, name_en=?2, name_bn=?3, description_en=?4, description_bn=?5, category=?6, price=?7, discount_price=?8,
           unit=?9, image_url=?10, stock=?11, is_active=?12, is_featured=?13, is_rnd=?14, updated_at=?15 WHERE id=?16`
      )
      .bind(p.slug, p.name_en, p.name_bn, p.description_en, p.description_bn, p.category, p.price, p.discount_price, p.unit, p.image_url, p.stock, p.is_active, p.is_featured, p.is_rnd, new Date().toISOString(), params.id)
      .run();
    if (res.meta.changes !== 1) return fail("Product not found.", 404);
  } catch (err) {
    if (/UNIQUE/i.test(String(err?.message))) return fail("A product with this URL slug already exists. Change the slug.", 409);
    console.error("[admin/products] update failed", err);
    return fail("Could not save the product.", 500);
  }
  return json({ ok: true });
}

export async function onRequestDelete({ request, env, params }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const res = await getDb(env).prepare("DELETE FROM products WHERE id = ?").bind(params.id).run();
  if (res.meta.changes !== 1) return fail("Product not found.", 404);
  return json({ ok: true });
}
