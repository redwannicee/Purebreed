// POST /api/admin/logout — clears the session cookie.
import { json } from "../../../functions-lib/http.js";
import { sessionCookie } from "../../../functions-lib/session.js";

export async function onRequestPost({ request }) {
  const secure = new URL(request.url).protocol === "https:";
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", { maxAge: 0, secure }) });
}
