import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from './db';

const COOKIE = 'squad_admin';

export async function createSession(role, sellerId = null) {
  const token = crypto.randomBytes(32).toString('hex');
  (await db.prepare('INSERT INTO admin_sessions (token, role, seller_id) VALUES (?, ?, ?)').run(token, role, sellerId));
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) (await db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token));
  jar.delete(COOKIE);
}

/** Returns { role: 'owner' | 'seller', sellerId, sellerName } or null */
export async function getAdmin() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = (await db
    .prepare(
      `SELECT a.role, a.seller_id AS sellerId, s.name AS sellerName
       FROM admin_sessions a LEFT JOIN sellers s ON s.id = a.seller_id WHERE a.token = ?`
    )
    .get(token));
  if (!s) return null;
  if (s.role === 'seller' && !s.sellerName) return null; // seller removed
  return s;
}
