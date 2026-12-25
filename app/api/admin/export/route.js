import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { sessionLabel } from '@/lib/event';

const esc = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET = adminRoute(async (_req, _ctx, admin) => {
  const owner = admin.role === 'owner';
  const rows = (await db
    .prepare(
      `SELECT r.full_name, r.phone, r.email, r.instagram, c.gender, r.session, r.code, r.pass_id, s.name AS seller,
              r.created_at, r.checked_in_at, r.revoked_at, r.revoke_reason
       FROM registrations r JOIN sellers s ON s.id = r.seller_id JOIN codes c ON c.code = r.code ${owner ? '' : 'WHERE s.id = ?'} ORDER BY r.id`
    )
    .all(...(owner ? [] : [admin.sellerId])));
  const header = ['Full name', 'Phone', 'Email', 'Instagram', 'Gender', 'Session', 'Code', 'Pass ID', 'Sold by', 'Registered (UTC)', 'Checked in', 'Revoked', 'Revoke reason'];
  const lines = [header, ...rows.map((r) => [r.full_name, r.phone, r.email, r.instagram, r.gender || '', sessionLabel(r.session), r.code, r.pass_id, r.seller, r.created_at, r.checked_in_at || '', r.revoked_at || '', r.revoke_reason || ''])];
  return new Response(lines.map((l) => l.map(esc).join(',')).join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="squad-guests.csv"',
    },
  });
});
