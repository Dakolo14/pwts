import { db, getSetting, verifySecret } from '@/lib/db';
import { createSession, destroySession, getAdmin } from '@/lib/auth';
import { fail, json, rateLimited, readBody } from '@/lib/util';

export async function GET() {
  return json({ admin: await getAdmin() });
}

export async function POST(req) {
  if (await rateLimited('login', 12)) return fail('Too many attempts. Wait a few minutes.', 429);
  const b = await readBody(req);
  const secret = String(b?.secret || '').trim();
  if (!secret) return fail('Enter your PIN or owner password.');

  if (/^\d{6}$/.test(secret)) {
    const seller = (await db.prepare('SELECT id, name FROM sellers WHERE pin = ?').get(secret));
    if (seller) {
      await createSession('seller', seller.id);
      return json({ ok: true });
    }
  } else if (verifySecret(secret, await getSetting('owner_hash'))) {
    await createSession('owner');
    return json({ ok: true });
  }
  return fail('That PIN or password is not right.', 401);
}

export async function DELETE() {
  await destroySession();
  return json({ ok: true });
}
