import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { revokedEmail, sendMail } from '@/lib/mail';
import { fail, json, readBody } from '@/lib/util';

const find = async (passId) =>
  db
    .prepare(
      `SELECT id, full_name AS fullName, email, code, pass_id AS passId, seller_id AS sellerId, revoked_at AS revokedAt
       FROM registrations WHERE pass_id = ?`
    )
    .get(String(passId).toUpperCase());

// Revoke a pass (owner, or the admin who sold the ticket). The reason is saved and emailed to the guest.
// The code stays used, so it can't be registered again. Delete the registration instead to free it.
export const POST = adminRoute(async (req, { params }, admin) => {
  const r = await find((await params).passId);
  if (!r) return fail('No pass with that ID.', 404);
  if (admin.role !== 'owner' && admin.sellerId !== r.sellerId) return fail('Not your guest.', 403);
  if (r.revokedAt) return fail('This pass is already revoked.', 409);
  const b = await readBody(req);
  const reason = String(b?.reason || '').trim().slice(0, 1000);
  if (reason.length < 5) return fail('Type the reason for revoking. The guest will see it.');

  const at = new Date().toISOString();
  await db.batch([
    ['UPDATE registrations SET revoked_at = ?, revoke_reason = ?, checked_in_at = NULL WHERE id = ?', [at, reason, r.id]],
    ['DELETE FROM push_subs WHERE registration_id = ?', [r.id]],
  ]);

  let email = 'none';
  if (r.email && b?.notify !== false) {
    try {
      email = (await sendMail({ to: r.email, ...revokedEmail(r, reason) })).mode;
    } catch (e) {
      console.error('[mail] revoke email failed', r.passId, e.message);
      email = 'failed';
    }
  }
  return json({ ok: true, revokedAt: at, email });
});

// Undo a revoke (owner only). No email is sent.
export const DELETE = adminRoute(
  async (_req, { params }) => {
    const r = await find((await params).passId);
    if (!r) return fail('No pass with that ID.', 404);
    await db.prepare('UPDATE registrations SET revoked_at = NULL, revoke_reason = NULL WHERE id = ?').run(r.id);
    return json({ ok: true });
  },
  { ownerOnly: true }
);
