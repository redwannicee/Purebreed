// Small response/request helpers shared by the Pages Functions.
export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

export const fail = (message, status = 400) => json({ ok: false, error: message }, status);

export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

export const clientIp = (request) => request.headers.get("cf-connecting-ip") || "local";

export const cut = (value, max) => String(value ?? "").trim().slice(0, max);

// D1 is optional at the type level; give a clear message if the binding is missing.
export function getDb(env) {
  if (!env.DB) throw new Error("D1 database binding `DB` is missing (see DEPLOY.md).");
  return env.DB;
}
