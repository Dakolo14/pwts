import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { pushToAll } from '@/lib/push';
import { announcementEmail, sendMany } from '@/lib/mail';
import { clean, fail, json, readBody } from '@/lib/util';

export const POST = adminRoute(
  async (req) => {
    const b = await readBody(req);
    const title = clean(b?.title, 80);
    const body = String(b?.body || '').trim().slice(0, 1000);
    if (!title || !body) return fail('Add a title and a message.');
    const { lastInsertRowid } = (await db
      .prepare('INSERT INTO announcements (title, body, pushed) VALUES (?, ?, ?)')
      .run(title, body, b?.push ? 1 : 0));
    let push = null;
    if (b?.push) push = await pushToAll({ title, body });
    let email = null;
    if (b?.email) {
      const guests = (await db.prepare("SELECT full_name AS fullName, email, pass_id AS passId FROM registrations WHERE email IS NOT NULL AND email != '' AND revoked_at IS NULL").all());
      email = await sendMany(guests.map((g) => ({ to: g.email, ...announcementEmail({ title, body }, g) })));
    }
    return json({ ok: true, id: Number(lastInsertRowid), push, email });
  },
  { ownerOnly: true }
);
