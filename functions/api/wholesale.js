// POST /api/wholesale   (public B2B quote request)
import { isLimited, recordHit } from "../../functions-lib/db.js";
import { clientIp, cut, fail, getDb, json, readJson } from "../../functions-lib/http.js";

export async function onRequestPost({ request, env }) {
  const b = await readJson(request);
  if (!b) return fail("Invalid request.");
  const name = cut(b.name, 100);
  const phone = cut(b.phone, 40);
  if (!name || !phone) return fail("Name and phone number are required.");

  const db = getDb(env);
  const key = `wholesale:${clientIp(request)}`;
  if (await isLimited(db, key, 5, 3600)) return fail("Too many requests. Please try again later.", 429);

  await db
    .prepare(
      "INSERT INTO wholesale_requests (id, name, company, phone, estimated_qty, partnership_type, notes, status, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,'new',?8)"
    )
    .bind(crypto.randomUUID(), name, cut(b.company, 200), phone, cut(b.estimatedQty, 100), cut(b.partnershipType, 60), cut(b.notes, 2000), new Date().toISOString())
    .run();
  await recordHit(db, key, 3600);
  return json({ ok: true });
}
