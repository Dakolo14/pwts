import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { json } from '@/lib/util';
import { mailStatus } from '@/lib/mail';

export const GET = adminRoute(async (_req, _ctx, admin) => {
  const owner = admin.role === 'owner';
  const where = owner ? '' : 'WHERE s.id = ?';
  const args = owner ? [] : [admin.sellerId];

  const sellers = (await db
    .prepare(`SELECT s.id, s.name, s.phone, s.pin FROM sellers s ${where} ORDER BY s.id`)
    .all(...args))
    .map((s) => (owner ? s : { ...s, pin: undefined }));

  const codes = (await db
    .prepare(
      `SELECT c.code, c.seller_id AS sellerId, c.gender, r.pass_id AS passId, r.full_name AS guest, r.revoked_at AS revokedAt
       FROM codes c JOIN sellers s ON s.id = c.seller_id LEFT JOIN registrations r ON r.code = c.code
       ${where} ORDER BY c.created_at, c.rowid`
    )
    .all(...args));

  const guests = (await db
    .prepare(
      `SELECT r.pass_id AS passId, r.code, r.full_name AS fullName, r.phone, r.email, r.instagram, r.session,
              r.created_at AS createdAt, r.checked_in_at AS checkedInAt, r.revoked_at AS revokedAt,
              r.revoke_reason AS revokeReason, s.name AS seller, s.id AS sellerId,
              EXISTS(SELECT 1 FROM push_subs p WHERE p.registration_id = r.id) AS push
       FROM registrations r JOIN sellers s ON s.id = r.seller_id ${where} ORDER BY r.id DESC`
    )
    .all(...args));

  const announcements = (await db
    .prepare('SELECT id, title, body, pushed, created_at AS createdAt FROM announcements ORDER BY id DESC')
    .all());

  const pushCount = (await db.prepare('SELECT COUNT(*) AS n FROM push_subs').get()).n;

  const emailCount = (await db.prepare("SELECT COUNT(*) AS n FROM registrations WHERE email IS NOT NULL AND email != '' AND revoked_at IS NULL").get()).n;
  const boatEmailLeft = (await db.prepare("SELECT COUNT(*) AS n FROM registrations WHERE email IS NOT NULL AND email != '' AND revoked_at IS NULL AND boat_email_at IS NULL").get()).n;
  return json({ admin, sellers, codes, guests, announcements, pushCount, emailCount, boatEmailLeft, mail: owner ? mailStatus() : null });
});
