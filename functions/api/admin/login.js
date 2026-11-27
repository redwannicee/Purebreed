// POST /api/admin/login   { email, password }
// A single admin account, defined by the secrets ADMIN_EMAIL and ADMIN_PASSWORD.
// 5 wrong attempts per IP per 15 minutes -> 429.
import { clearHits, isLimited, recordHit } from "../../../functions-lib/db.js";
import { clientIp, fail, getDb, json, readJson } from "../../../functions-lib/http.js";
import { createSessionToken, safeEqual, sessionCookie } from "../../../functions-lib/session.js";

const MAX_FAILS = 5;
const WINDOW = 15 * 60;
const SESSION_SECONDS = 7 * 24 * 3600;

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || (env.SESSION_SECRET || "").length < 32) {
    return fail("Admin login is not configured on the server (ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET).", 500);
  }
  const body = await readJson(request);
  if (!body) return fail("Invalid request.");

  const db = getDb(env);
  const key = `login:${clientIp(request)}`;
  if (await isLimited(db, key, MAX_FAILS, WINDOW)) {
    return fail("Too many failed attempts. Try again in 15 minutes.", 429);
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  // Evaluate both comparisons every time (no early exit) so timing doesn't reveal which was wrong.
  const [emailOk, passOk] = await Promise.all([
    safeEqual(env, email, String(env.ADMIN_EMAIL).trim().toLowerCase()),
    safeEqual(env, password, env.ADMIN_PASSWORD),
  ]);
  if (!(emailOk && passOk)) {
    await recordHit(db, key, WINDOW);
    return fail("Wrong email or password.", 401);
  }

  await clearHits(db, key);
  const token = await createSessionToken(env, String(env.ADMIN_EMAIL).trim(), SESSION_SECONDS);
  const secure = new URL(request.url).protocol === "https:";
  return json({ ok: true, user: { email: String(env.ADMIN_EMAIL).trim() } }, 200, {
    "Set-Cookie": sessionCookie(token, { maxAge: SESSION_SECONDS, secure }),
  });
}
