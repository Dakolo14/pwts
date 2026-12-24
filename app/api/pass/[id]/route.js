import { db } from '@/lib/db';
import { fail, json } from '@/lib/util';

export async function GET(_req, { params }) {
  const { id } = await params;
  const r = (await db
    .prepare(
      `SELECT r.pass_id AS passId, r.full_name AS fullName, r.phone, r.session, r.created_at AS createdAt,
              r.checked_in_at AS checkedInAt, r.code,
              r.revoked_at AS revokedAt, r.revoke_reason AS revokeReason, s.name AS seller
       FROM registrations r JOIN sellers s ON s.id = r.seller_id WHERE r.pass_id = ?`
    )
    .get(String(id).toUpperCase()));
  if (!r) return fail('Pass not found.', 404);
  r.phone = r.phone.replace(/^(\+\d{6})\d+(\d{2})$/, '$1••••$2');
  if (r.revokedAt) return json({ pass: r, announcements: [] });
  const announcements = (await db
    .prepare('SELECT id, title, body, created_at AS createdAt FROM announcements ORDER BY id DESC LIMIT 20')
    .all());
  return json({ pass: r, announcements });
}
