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

// Cut an admin's codes down to `keep` in total by deleting unused codes,
// newest first. Codes someone registered with are never deleted.
export const DELETE = adminRoute(
  async (req, { params }) => {
    const { id } = await params;
    const sellerId = Number(id);
    if (!(await db.prepare('SELECT 1 FROM sellers WHERE id = ?').get(sellerId))) return fail('Admin not found.', 404);
    const b = await readBody(req);
    const keep = parseInt(b?.keep);
    if (!Number.isFinite(keep) || keep < 0) return fail('Say how many codes to keep.');
    const { total } = (await db.prepare('SELECT COUNT(*) AS total FROM codes WHERE seller_id = ?').get(sellerId));
    const unused = (await db
      .prepare(
        `SELECT c.code FROM codes c LEFT JOIN registrations r ON r.code = c.code
         WHERE c.seller_id = ? AND r.id IS NULL ORDER BY c.created_at DESC, c.rowid DESC`
      )
      .all(sellerId));
    const drop = unused.slice(0, Math.max(0, Math.min(total - keep, unused.length))).map((r) => r.code);
    if (drop.length) await db.batch(drop.map((code) => ['DELETE FROM codes WHERE code = ?', [code]]));
    return json({ ok: true, removed: drop.length, total: total - drop.length });
  },
  { ownerOnly: true }
);
