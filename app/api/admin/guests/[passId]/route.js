import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { sessionLabel } from '@/lib/event';
import { fail, json, readBody } from '@/lib/util';

const find = async (passId) =>
  (await db
    .prepare(
      `SELECT r.id, r.pass_id AS passId, r.full_name AS fullName, r.session, r.checked_in_at AS checkedInAt,
              r.revoked_at AS revokedAt, r.revoke_reason AS revokeReason,
              r.seller_id AS sellerId, s.name AS seller
       FROM registrations r JOIN sellers s ON s.id = r.seller_id WHERE r.pass_id = ?`
    )
    .get(String(passId).toUpperCase().replace(/^SQUAD:/, '')));

// Door lookup: any admin can look up any pass to check people in.
export const GET = adminRoute(async (_req, { params }) => {
  const g = await find((await params).passId);
  if (!g) return fail('No pass with that ID.', 404);
  return json({ guest: { ...g, id: undefined, sessionLabel: sessionLabel(g.session) } });
});

export const PATCH = adminRoute(async (req, { params }) => {
  const g = await find((await params).passId);
  if (!g) return fail('No pass with that ID.', 404);
  const b = await readBody(req);
  if (b?.checkedIn && g.revokedAt) return fail(`This pass was revoked: ${g.revokeReason}`, 409);
  const at = b?.checkedIn ? new Date().toISOString() : null;
  (await db.prepare('UPDATE registrations SET checked_in_at = ? WHERE id = ?').run(at, g.id));
  return json({ ok: true, checkedInAt: at });
});

// Owner can delete a registration, which frees the code to be used again.
export const DELETE = adminRoute(
  async (_req, { params }) => {
    const g = await find((await params).passId);
    if (!g) return fail('No pass with that ID.', 404);
    await db.batch([
      ['DELETE FROM push_subs WHERE registration_id = ?', [g.id]],
      // The freed code may go to someone else, so forget the gender picked for this guest.
      ['UPDATE codes SET gender = NULL WHERE code = (SELECT code FROM registrations WHERE id = ?)', [g.id]],
      ['DELETE FROM registrations WHERE id = ?', [g.id]],
    ]);
    return json({ ok: true });
  },
  { ownerOnly: true }
);
