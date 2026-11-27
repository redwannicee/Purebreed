// PATCH /api/admin/orders/<id>   { status }
import { requireAdmin } from "../../../../functions-lib/auth.js";
import { fail, getDb, json, readJson } from "../../../../functions-lib/http.js";
import { ORDER_STATUSES } from "../../../../src/lib/utils.js";

export async function onRequestPatch({ request, env, params }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const body = await readJson(request);
  if (!body || !ORDER_STATUSES.includes(body.status)) return fail("Invalid status.");
  const res = await getDb(env)
    .prepare("UPDATE orders SET status = ?1, updated_at = ?2 WHERE id = ?3")
    .bind(body.status, new Date().toISOString(), params.id)
    .run();
  if (res.meta.changes !== 1) return fail("Order not found.", 404);
  return json({ ok: true, status: body.status });
}
