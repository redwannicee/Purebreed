// GET /api/admin/stats — dashboard counters in one round trip.
import { requireAdmin } from "../../../functions-lib/auth.js";
import { fail, getDb, json } from "../../../functions-lib/http.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const db = getDb(env);
  const [p, o] = await db.batch([
    db.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(is_active), 0) AS active FROM products"),
    db.prepare("SELECT COUNT(*) AS pending FROM orders WHERE status = 'pending'"),
  ]);
  return json({
    ok: true,
    totalProducts: p.results[0].total,
    activeProducts: p.results[0].active,
    pendingOrders: o.results[0].pending,
  });
}
