import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { boatEmail, mailStatus, sendMail, sendMany } from '@/lib/mail';
import { fail, json, readBody } from '@/lib/util';

export const maxDuration = 300;
const GROUP = 12;

// Boat email. { to, as } sends one test to that address, exactly as the
// guest with pass ID `as` would get it. { all: true } sends it to every
// guest who hasn't had it yet, so pressing send twice never emails anyone twice. It works
// through them in small groups, because the mail server can take 20 seconds per email and a
// request is cut off at 5 minutes: pass the returned `next` back as `after` until it is null.
export const POST = adminRoute(
  async (req) => {
    const b = await readBody(req);
    if (b?.to !== undefined) {
      const to = String(b.to).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return fail('Enter a valid email address.');
      const guest = await db
        .prepare('SELECT full_name AS fullName, pass_id AS passId FROM registrations WHERE pass_id = ? AND revoked_at IS NULL')
        .get(String(b.as || '').toUpperCase());
      if (!guest) return fail('Pick a guest to show in the test.');
      try {
        const r = await sendMail({ to, ...boatEmail(guest) });
        return json({ ok: true, mode: r.mode });
      } catch (e) {
        return fail(`Sending failed: ${e.message}`, 502);
      }
    }
    if (b?.all !== true) return fail('Say who to send it to.');
    if (process.env.VERCEL && !mailStatus().configured) return fail('Email is not connected yet.');

    const guests = await db
      .prepare(
        `SELECT id, full_name AS fullName, email, pass_id AS passId FROM registrations
         WHERE email IS NOT NULL AND email != '' AND revoked_at IS NULL AND boat_email_at IS NULL AND id > ?
         ORDER BY id LIMIT ?`
      )
      .all(Number(b.after) || 0, GROUP);
    // Mark each guest just before sending, and unmark if it fails so it can be retried.
    const claim = (g) => async () => {
      const r = await db.prepare('UPDATE registrations SET boat_email_at = ? WHERE id = ? AND boat_email_at IS NULL AND revoked_at IS NULL').run(new Date().toISOString(), g.id);
      return r.changes === 1;
    };
    const release = (g) => () => db.prepare('UPDATE registrations SET boat_email_at = NULL WHERE id = ?').run(g.id);
    const r = await sendMany(guests.map((g) => ({ to: g.email, ...boatEmail(g), claim: claim(g), release: release(g) })));
    return json({ ok: true, ...r, next: guests.length === GROUP ? guests.at(-1).id : null });
  },
  { ownerOnly: true }
);
