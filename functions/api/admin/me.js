// GET /api/admin/me — who is signed in? (used by the admin panel on load)
import { requireAdmin } from "../../../functions-lib/auth.js";
import { fail, json } from "../../../functions-lib/http.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);
  return json({ ok: true, user: { email: auth.user.email } });
}
