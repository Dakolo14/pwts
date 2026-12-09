import { db } from '@/lib/db';
import { fail, json, normalizeCode, normalizePhone, rateLimited, readBody } from '@/lib/util';

export async function POST(req) {
  if (await rateLimited('find', 20)) return fail('Too many attempts. Please wait a few minutes.', 429);
  const b = await readBody(req);
  const code = normalizeCode(b?.code);
  const phone = normalizePhone(b?.phone);
  if (!code || !phone) return fail('Enter the code you registered with and your phone number.');
  const r = (await db.prepare('SELECT pass_id AS passId FROM registrations WHERE code = ? AND phone = ?').get(code, phone));
  if (!r) return fail("No pass matches that code and phone number.", 404);
  return json({ ok: true, passId: r.passId });
}
