import { db, newPin } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { clean, fail, json, readBody } from '@/lib/util';

export const PATCH = adminRoute(
  async (req, { params }) => {
    const { id } = await params;
    const seller = (await db.prepare('SELECT * FROM sellers WHERE id = ?').get(Number(id)));
    if (!seller) return fail('Admin not found.', 404);
    const b = await readBody(req);
    const name = b?.name !== undefined ? clean(b.name, 40) || seller.name : seller.name;
    const phone = b?.phone !== undefined ? clean(b.phone, 20) || null : seller.phone;
    const pin = b?.resetPin ? await newPin() : seller.pin;
    (await db.prepare('UPDATE sellers SET name = ?, phone = ?, pin = ? WHERE id = ?').run(name, phone, pin, seller.id));
    if (b?.resetPin) (await db.prepare('DELETE FROM admin_sessions WHERE seller_id = ?').run(seller.id));
    return json({ ok: true, pin });
  },
  { ownerOnly: true }
);

// Remove an admin with their codes and logins. Refused while any guest
// registered with one of their codes, so no guest record goes missing.
export const DELETE = adminRoute(
  async (req, { params }) => {
    const { id } = await params;
    const seller = (await db.prepare('SELECT id, name FROM sellers WHERE id = ?').get(Number(id)));
    if (!seller) return fail('Admin not found.', 404);
    const { n } = (await db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE seller_id = ?').get(seller.id));
    if (n > 0) {
      return fail(`${seller.name} has ${n} registered guest${n === 1 ? '' : 's'}. Delete those guests first, or keep this admin.`, 409);
    }
    await db.batch([
      ['DELETE FROM admin_sessions WHERE seller_id = ?', [seller.id]],
      ['DELETE FROM codes WHERE seller_id = ?', [seller.id]],
      ['DELETE FROM sellers WHERE id = ?', [seller.id]],
    ]);
    return json({ ok: true });
  },
  { ownerOnly: true }
);
