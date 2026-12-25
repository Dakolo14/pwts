import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { fail, json, readBody } from '@/lib/util';

// { gender }: who a code was sold to: male, female, or null to clear it
// (owner, or the admin who holds the code). Works before the buyer registers too.
// { sellerId }: move the code to another admin (owner only). A registered guest
// moves with it; their code and pass stay the same.
export const PATCH = adminRoute(async (req, { params }, admin) => {
  const { code } = await params;
  const row = await db.prepare('SELECT code, seller_id AS sellerId FROM codes WHERE code = ?').get(String(code).toUpperCase());
  if (!row) return fail("That code doesn't exist.", 404);
  if (admin.role !== 'owner' && admin.sellerId !== row.sellerId) return fail('Not your code.', 403);
  const body = await readBody(req);
  if (body?.sellerId !== undefined) {
    if (admin.role !== 'owner') return fail('Only the owner can move codes.', 403);
    const to = await db.prepare('SELECT id, name FROM sellers WHERE id = ?').get(Number(body.sellerId));
    if (!to) return fail('Admin not found.', 404);
    // The registration copies whatever the code says, so the two can never disagree.
    await db.batch([
      ['UPDATE codes SET seller_id = ? WHERE code = ?', [to.id, row.code]],
      ['UPDATE registrations SET seller_id = (SELECT seller_id FROM codes WHERE code = ?) WHERE code = ?', [row.code, row.code]],
    ]);
    return json({ ok: true, seller: to.name });
  }
  const gender = body?.gender;
  if (![null, 'male', 'female'].includes(gender)) return fail('Pick male or female.');
  await db.prepare('UPDATE codes SET gender = ? WHERE code = ?').run(gender, row.code);
  return json({ ok: true, gender });
});
