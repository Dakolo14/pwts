import { db } from '@/lib/db';
import { fail, json, normalizeCode, rateLimited, readBody } from '@/lib/util';

export async function POST(req) {
  if (await rateLimited('code', 200)) return fail('Too many attempts. Please wait a few minutes and try again.', 429);
  const body = await readBody(req);
  const code = normalizeCode(body?.code);
  if (!code) return fail('Codes look like SQD-XXXXX. Please check and try again.');
  const row = (await db
    .prepare(
      `SELECT c.code, s.name AS seller, r.pass_id AS passId
       FROM codes c JOIN sellers s ON s.id = c.seller_id
       LEFT JOIN registrations r ON r.code = c.code WHERE c.code = ?`
    )
    .get(code));
  if (!row) return fail("We couldn't find that code. Check with the admin you paid.", 404);
  if (row.passId) return fail('This code has already been used to register. Use "Find my pass" if it was you.', 409);
  return json({ ok: true, code: row.code, seller: row.seller });
}
