import { db } from '@/lib/db';
import { adminRoute } from '@/lib/admin';
import { json } from '@/lib/util';

export const DELETE = adminRoute(
  async (_req, { params }) => {
    (await db.prepare('DELETE FROM announcements WHERE id = ?').run(Number((await params).id)));
    return json({ ok: true });
  },
  { ownerOnly: true }
);
