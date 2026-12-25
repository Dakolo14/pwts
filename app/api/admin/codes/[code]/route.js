import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { fail, json, readBody } from '@/lib/util';

// Set who a code was sold to: male, female, or null to clear it
// (owner, or the admin who holds the code). Works before the buyer registers too.
export const PATCH = adminRoute(async (req, { params }, admin) => {
  const { code } = await params;
  const row = await db.prepare('SELECT code, seller_id AS sellerId FROM codes WHERE code = ?').get(String(code).toUpperCase());
  if (!row) return fail("That code doesn't exist.", 404);
  if (admin.role !== 'owner' && admin.sellerId !== row.sellerId) return fail('Not your code.', 403);
  const gender = (await readBody(req))?.gender;
  if (![null, 'male', 'female'].includes(gender)) return fail('Pick male or female.');
  await db.prepare('UPDATE codes SET gender = ? WHERE code = ?').run(gender, row.code);
  return json({ ok: true, gender });
});
