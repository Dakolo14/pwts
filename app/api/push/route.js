import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
import { publicVapidKey } from '@/lib/push';
import { fail, json, readBody } from '@/lib/util';

export async function GET() {
  return json({ publicKey: await publicVapidKey() });
}

export async function POST(req) {
  const b = await readBody(req);
  const sub = b?.subscription;
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return fail('Invalid subscription.');
  const reg = (await db.prepare('SELECT id FROM registrations WHERE pass_id = ? AND revoked_at IS NULL').get(String(b.passId || '').toUpperCase()));
  if (!reg) return fail('Pass not found.', 404);
  (await db.prepare(
    `INSERT INTO push_subs (endpoint, registration_id, sub_json) VALUES (?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET registration_id = excluded.registration_id, sub_json = excluded.sub_json`
  ).run(sub.endpoint, reg.id, JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys })));
  return json({ ok: true });
}
