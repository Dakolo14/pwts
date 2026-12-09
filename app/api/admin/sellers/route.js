import { db, generateCodes, newPin } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { clean, fail, json, readBody } from '@/lib/util';

export const POST = adminRoute(
  async (req) => {
    const b = await readBody(req);
    const name = clean(b?.name, 40);
    if (!name) return fail('Give the admin a name.');
    const count = Math.min(Math.max(parseInt(b?.count) || 10, 1), 100);
    const pin = await newPin();
    const { lastInsertRowid } = (await db
      .prepare('INSERT INTO sellers (name, phone, pin) VALUES (?, ?, ?)')
      .run(name, clean(b?.phone, 20) || null, pin));
    await generateCodes(Number(lastInsertRowid), count);
    return json({ ok: true, pin });
  },
  { ownerOnly: true }
);
