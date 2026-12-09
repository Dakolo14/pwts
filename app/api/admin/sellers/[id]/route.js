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
