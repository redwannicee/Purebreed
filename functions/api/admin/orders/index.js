// GET /api/admin/orders?status=pending&limit=100
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { rowToOrder } from "../../../../functions-lib/db.js";
import { fail, getDb, json } from "../../../../functions-lib/http.js";
import { ORDER_STATUSES } from "../../../../src/lib/utils.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const limit = Math.min(Math.max(Math.floor(Number(url.searchParams.get("limit"))) || 50, 1), 200);
  const db = getDb(env);
  const stmt = status && ORDER_STATUSES.includes(status)
    ? db.prepare("SELECT * FROM orders WHERE status = ?1 ORDER BY created_at DESC LIMIT ?2").bind(status, limit)
    : db.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?1").bind(limit);
  const rows = (await stmt.all()).results;
  return json({ ok: true, orders: rows.map(rowToOrder) });
}
