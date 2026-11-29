// GET /api/products?scope=active|rnd&category=spices   (public)
import { rowToProduct } from "../../../functions-lib/db.js";
import { fail, getDb, json } from "../../../functions-lib/http.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const rnd = url.searchParams.get("scope") === "rnd" ? 1 : 0;
  const category = (url.searchParams.get("category") || "").slice(0, 40);

  let rows;
  try {
    const db = getDb(env);
    const stmt = category && category !== "all"
      ? db.prepare("SELECT * FROM products WHERE is_active = 1 AND is_rnd = ?1 AND category = ?2 ORDER BY created_at DESC LIMIT 200").bind(rnd, category)
      : db.prepare("SELECT * FROM products WHERE is_active = 1 AND is_rnd = ?1 ORDER BY created_at DESC LIMIT 200").bind(rnd);
    rows = (await stmt.all()).results;
  } catch (err) {
    console.error("[products] list failed", err);
    return fail("Could not load products.", 500);
  }
  return json({ ok: true, products: rows.map(rowToProduct) }, 200, { "Cache-Control": "public, max-age=15" });
}
