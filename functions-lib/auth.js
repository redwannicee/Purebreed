// Guards every admin endpoint. Returns { user } or { error, status }.
import { readSession } from "./session.js";

export async function requireAdmin(request, env) {
  let session;
  try {
    session = await readSession(env, request);
  } catch {
    return { error: "Server is not configured (SESSION_SECRET).", status: 500 };
  }
  if (!session) return { error: "Sign in as admin first.", status: 401 };

  // CSRF defence on top of SameSite=Strict: state-changing calls must be same-origin JSON.
  if (!["GET", "HEAD"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return { error: "Cross-site request blocked.", status: 403 };
    if (!(request.headers.get("content-type") || "").includes("application/json")) {
      return { error: "Expected a JSON request.", status: 415 };
    }
  }
  return { user: session };
}
