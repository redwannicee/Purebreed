// One tiny fetch wrapper for every call to our own backend (Cloudflare Pages Functions in /functions).
// The admin session is an HttpOnly cookie, so nothing here ever touches a token.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Network error. Check your connection and try again.", 0);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    // not JSON (e.g. `next dev` has no /api routes and answers with an HTML 404)
  }
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status}).`, res.status);
  return data;
}

// In `npm run dev` there is no backend (use `npm run preview` for the full stack), so the
// storefront falls back to demo data. This NEVER happens in a production build.
export const isDev = process.env.NODE_ENV === "development";
export const backendMissing = (err) => isDev && (err?.status === 0 || err?.status === 404);
