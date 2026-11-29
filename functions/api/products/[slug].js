// GET /api/products/<slug>   (public)
import { rowToProduct } from "../../../functions-lib/db.js";
import { fail, getDb, json } from "../../../functions-lib/http.js";

export async function onRequestGet({ params, env }) {
  const slug = String(params.slug || "").slice(0, 200);
  let row;
  try {
    row = await getDb(env).prepare("SELECT * FROM products WHERE slug = ? AND is_active = 1").bind(slug).first();
  } catch (err) {
    console.error("[product] lookup failed", err);
    return fail("Could not load the product.", 500);
  }
  if (!row) return fail("Not found.", 404);
  return json({ ok: true, product: rowToProduct(row) }, 200, { "Cache-Control": "public, max-age=15" });
}
