import { db, generateCodes } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { fail, json, readBody } from '@/lib/util';

export const POST = adminRoute(
  async (req, { params }) => {
    const { id } = await params;
    if (!(await db.prepare('SELECT 1 FROM sellers WHERE id = ?').get(Number(id)))) return fail('Admin not found.', 404);
    const b = await readBody(req);
    const count = Math.min(Math.max(parseInt(b?.count) || 5, 1), 100);
    const codes = await generateCodes(Number(id), count);
    return json({ ok: true, codes });
  },
  { ownerOnly: true }
);
