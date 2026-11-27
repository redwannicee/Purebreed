// Steadfast merchant API client for Cloudflare Workers.
// Auth is two headers on every call (no login/token step): Api-Key / Secret-Key.
// Keys come from the function's environment (Cloudflare secrets) — never from the browser.

export class SteadfastError extends Error {
  constructor(message, { status = 502, details = null } = {}) {
    super(message);
    this.name = "SteadfastError";
    this.status = status;
    this.details = details;
  }
}

const baseUrl = (env) => (env.STEADFAST_BASE_URL || "https://portal.packzy.com/api/v1").replace(/\/+$/, "");

// Steadfast locks the client out for 60 minutes after 10 rejected-key calls in 5 minutes.
// Stop ourselves well before that: after 3 rejections, pause all calls for 10 minutes.
// (State lives in this Worker instance; changing the secrets redeploys and clears it.)
const authGuard = { count: 0, since: 0, pausedUntil: 0 };

function assertNotPaused() {
  const left = authGuard.pausedUntil - Date.now();
  if (left > 0) {
    throw new SteadfastError(
      `Steadfast calls are paused for ${Math.ceil(left / 60000)} more minute(s) because the API keys were rejected repeatedly (Steadfast locks accounts out for an hour after 10 failures). Fix STEADFAST_API_KEY / STEADFAST_SECRET_KEY, then redeploy.`,
      { status: 503 }
    );
  }
}

function recordAuthFailure() {
  const now = Date.now();
  if (now - authGuard.since > 5 * 60 * 1000) {
    authGuard.count = 0;
    authGuard.since = now;
  }
  authGuard.count += 1;
  if (authGuard.count >= 3) authGuard.pausedUntil = now + 10 * 60 * 1000;
}

// {"errors": {"recipient_phone": ["...invalid"]}} -> "recipient_phone: ...invalid"
function describeErrors(errors) {
  if (!errors) return "";
  if (typeof errors === "string") return errors;
  try {
    return Object.entries(errors)
      .map(([field, msg]) => `${field}: ${[].concat(msg).join(" ")}`)
      .join("; ");
  } catch {
    return JSON.stringify(errors);
  }
}

async function request(env, path, { method = "GET", body } = {}) {
  assertNotPaused();
  const apiKey = env.STEADFAST_API_KEY;
  const secretKey = env.STEADFAST_SECRET_KEY;
  if (!apiKey || !secretKey) {
    throw new SteadfastError("Steadfast keys are not configured on the server.", { status: 500 });
  }

  let res;
  try {
    res = await fetch(`${baseUrl(env)}${path}`, {
      method,
      headers: {
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new SteadfastError(
      "Could not reach Steadfast (timeout/network). The parcel may or may not have been created — check your Steadfast dashboard for this invoice before retrying. Retrying is safe: duplicate invoices are refused.",
      { status: 504 }
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON body; handled below
  }

  if (res.status === 401) {
    recordAuthFailure();
    throw new SteadfastError(
      "Steadfast rejected the API keys (401). Check STEADFAST_API_KEY / STEADFAST_SECRET_KEY. Do not retry repeatedly — repeated failures lock the account out for an hour.",
      { status: 502 }
    );
  }
  if (res.status === 429) {
    throw new SteadfastError("Steadfast is rate-limiting this account (429). Wait a while before trying again.", { status: 429 });
  }
  if (res.status === 403) {
    throw new SteadfastError("Steadfast says the account is inactive or needs its ownership (KYC) details resubmitted (403).", { status: 502 });
  }

  // Field rejections are documented as {"status": 400, "errors": {...}}; the response-code
  // table lists 422; and Steadfast notes some failures arrive inside a 200. Check all three.
  const bodyCode = typeof data?.status === "number" ? data.status : null;
  if (res.status === 400 || res.status === 422 || (res.ok && bodyCode !== null && bodyCode >= 400)) {
    const detail = describeErrors(data?.errors);
    throw new SteadfastError(
      `Steadfast rejected the request: ${[data?.message, detail].filter(Boolean).join(" — ") || "validation failed"}`,
      { status: 422, details: data?.errors || null }
    );
  }
  if (!res.ok) {
    throw new SteadfastError(data?.message || `Steadfast error (HTTP ${res.status}).`, { status: 502 });
  }
  authGuard.count = 0; // keys are fine
  return data;
}

// "Eleven digits beginning 01". Accepts +8801..., 8801..., spaces, dashes and Bangla numerals.
export function normalizePhone(raw) {
  const ascii = String(raw || "").replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  let digits = ascii.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) digits = `0${digits.slice(3)}`;
  if (digits.length === 10 && digits.startsWith("1")) digits = `0${digits}`;
  return /^01\d{9}$/.test(digits) ? digits : null;
}

export async function createParcel(env, payload) {
  const data = await request(env, "/create_order", { method: "POST", body: payload });
  const c = data?.consignment;
  if (!c || c.consignment_id == null) {
    throw new SteadfastError(
      `Steadfast did not book the parcel: ${[data?.message, describeErrors(data?.errors)].filter(Boolean).join(" — ") || "no consignment returned"}`,
      { status: 502 }
    );
  }
  return {
    consignmentId: String(c.consignment_id),
    trackingCode: c.tracking_code || null,
    trackingLink: c.tracking_link || null,
    status: c.status || "in_review",
  };
}

// Current delivery status for a booked parcel: GET /status_by_cid/{id} -> {"delivery_status": "..."}.
export async function fetchParcelStatus(env, consignmentId) {
  const data = await request(env, `/status_by_cid/${encodeURIComponent(consignmentId)}`);
  const status = [data?.delivery_status, data?.consignment?.delivery_status, data?.consignment?.status].find(
    (v) => typeof v === "string" && v
  );
  if (!status) {
    throw new SteadfastError(
      `Steadfast replied, but no delivery status was found in the response (keys: ${Object.keys(data || {}).join(", ") || "none"}).`,
      { status: 502 }
    );
  }
  return status;
}

// GET /ping needs no credentials: it only proves the address and network work.
export async function pingSteadfast(env) {
  try {
    const res = await fetch(`${baseUrl(env)}/ping`, { signal: AbortSignal.timeout(10000) });
    const data = await res.json();
    return res.ok && data?.message === "pong";
  } catch {
    return false;
  }
}

// GET /get_balance answers 401 if the keys are wrong and books nothing —
// the safe way to verify keys (every create_order books a REAL parcel).
export async function fetchBalance(env) {
  const data = await request(env, "/get_balance");
  return typeof data?.current_balance === "number" ? data.current_balance : null;
}
