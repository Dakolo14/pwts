import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { confirmationEmail, sendMail } from '@/lib/mail';
import { fail, json } from '@/lib/util';

// Resend a guest's confirmation email (owner, or the admin who sold the ticket).
export const POST = adminRoute(async (_req, { params }, admin) => {
  const { passId } = await params;
  const r = (await db
    .prepare('SELECT full_name AS fullName, email, session, code, pass_id AS passId, seller_id AS sellerId FROM registrations WHERE pass_id = ?')
    .get(String(passId).toUpperCase()));
  if (!r) return fail('No pass with that ID.', 404);
  if (admin.role !== 'owner' && admin.sellerId !== r.sellerId) return fail('Not your guest.', 403);
  if (!r.email) return fail('This guest has no email.');
  try {
    const out = await sendMail({ to: r.email, ...confirmationEmail(r) });
    return json({ ok: true, mode: out.mode });
  } catch (e) {
    return fail(`Sending failed: ${e.message}`, 502);
  }
});
