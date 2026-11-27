// GET /api/admin/wholesale — latest B2B requests
import { requireAdmin } from "../../../functions-lib/auth.js";
import { fail, getDb, json } from "../../../functions-lib/http.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  const rows = (await getDb(env).prepare("SELECT * FROM wholesale_requests ORDER BY created_at DESC LIMIT 200").all()).results;
  return json({
    ok: true,
    requests: rows.map((r) => ({
      id: r.id, name: r.name, company: r.company, phone: r.phone, estimatedQty: r.estimated_qty,
      partnershipType: r.partnership_type, notes: r.notes, status: r.status, createdAt: r.created_at,
    })),
  });
}
