// POST /api/steadfast/check   (admin only)
// Verifies connectivity and API keys WITHOUT booking a parcel
// (Steadfast has no sandbox: every create_order is a real parcel).
import { requireAdmin } from "../../../functions-lib/auth.js";
import { fail, json } from "../../../functions-lib/http.js";
import { fetchBalance, pingSteadfast, SteadfastError } from "../../../functions-lib/steadfast.js";

export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return fail(auth.error, auth.status);

  const reachable = await pingSteadfast(env);
  if (!reachable) {
    return json({ ok: true, reachable: false, keysValid: false, message: "Could not reach Steadfast. Check STEADFAST_BASE_URL." });
  }
  try {
    const balance = await fetchBalance(env);
    return json({ ok: true, reachable: true, keysValid: true, balance, message: "Connected. API keys work." });
  } catch (err) {
    if (err instanceof SteadfastError) return json({ ok: true, reachable: true, keysValid: false, message: err.message });
    return fail("Unexpected error while checking Steadfast.", 500);
  }
}
