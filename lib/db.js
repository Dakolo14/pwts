import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { SCHEMA, migrate } from './schema.mjs';

// Database: Turso (libSQL) when TURSO_DATABASE_URL is set (production on Vercel),
// otherwise a local SQLite file at data/squad.db (development). Same SQL either way.
const DATA_DIR = path.join(process.cwd(), 'data');
const CREDS_PATH = path.join(DATA_DIR, 'ADMIN-ACCESS.txt');
const REMOTE = Boolean(process.env.TURSO_DATABASE_URL);

// Unambiguous characters: no 0/O, 1/I/L
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function randomToken(len) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function hashSecret(secret, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(secret, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}
export function verifySecret(secret, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(secret, salt, 32);
  const real = Buffer.from(hash, 'hex');
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

function makeClient() {
  if (REMOTE) {
    return createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  return createClient({ url: `file:${path.join(DATA_DIR, 'squad.db')}` });
}

// Plain objects keyed by column name (libSQL rows are array-like).
const toObjects = (rs) => rs.rows.map((row) => Object.fromEntries(rs.columns.map((c, i) => [c, row[i]])));

async function init() {
  const client = makeClient();
  await client.executeMultiple(SCHEMA);
  await migrate(client);
  if (!REMOTE) await client.execute('PRAGMA foreign_keys = ON');
  await seed(client);
  return client;
}
const ready = () => (globalThis.__squadDb ??= init().catch((e) => {
  globalThis.__squadDb = null; // retry on next request
  throw e;
}));

/**
 * Same shape as the old SQLite API, but async:
 *   await db.prepare(sql).get(...args)  → row | undefined
 *   await db.prepare(sql).all(...args)  → rows
 *   await db.prepare(sql).run(...args)  → { changes, lastInsertRowid }
 *   await db.batch([[sql, args], ...]) → runs atomically
 */
export const db = {
  prepare(sql) {
    const exec = async (args) => (await ready()).execute({ sql, args });
    return {
      get: async (...args) => toObjects(await exec(args))[0],
      all: async (...args) => toObjects(await exec(args)),
      run: async (...args) => {
        const rs = await exec(args);
        return { changes: rs.rowsAffected, lastInsertRowid: rs.lastInsertRowid == null ? null : Number(rs.lastInsertRowid) };
      },
    };
  },
  async batch(statements) {
    return (await ready()).batch(statements.map(([sql, args = []]) => ({ sql, args })), 'write');
  },
};

export async function newPin() {
  for (;;) {
    const pin = String(crypto.randomInt(100000, 1000000));
    if (!(await db.prepare('SELECT 1 FROM sellers WHERE pin = ?').get(pin))) return pin;
  }
}

export async function generateCodes(sellerId, count) {
  const made = [];
  while (made.length < count) {
    const code = `SQD-${randomToken(5)}`;
    try {
      await db.prepare('INSERT INTO codes (code, seller_id) VALUES (?, ?)').run(code, sellerId);
      made.push(code);
    } catch {
      /* collision, try again */
    }
  }
  return made;
}

export async function getSetting(key) {
  return (await db.prepare('SELECT value FROM settings WHERE key = ?').get(key))?.value ?? null;
}
export async function setSetting(key, value) {
  await db
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, value);
}

// First run only: create the owner login, 6 admins with PINs and 10 codes each.
// In production (Turso) the data is copied up from your laptop with `npm run db:push`
// instead, so the codes already handed out keep working.
async function seed(client) {
  const { rows } = await client.execute('SELECT COUNT(*) AS n FROM sellers');
  if (Number(rows[0][0]) > 0) return;
  if (REMOTE) {
    throw new Error('Turso database is empty. Run `npm run db:push` from your laptop to copy the admins and codes up.');
  }

  const ownerPassword = process.env.OWNER_PASSWORD || `squad-${randomToken(4)}-${randomToken(4)}`.toLowerCase();
  const pins = new Set();
  while (pins.size < 6) pins.add(String(crypto.randomInt(100000, 1000000)));
  const codes = new Set();
  while (codes.size < 60) codes.add(`SQD-${randomToken(5)}`);
  const pinList = [...pins];
  const codeList = [...codes];

  const stmts = [{ sql: 'INSERT INTO settings (key, value) VALUES (?, ?)', args: ['owner_hash', hashSecret(ownerPassword)] }];
  const lines = ['PARTY WITH THE SQUAD — ADMIN ACCESS', '====================================', 'Keep this file private. Log in at /admin', '', `OWNER (full access) password: ${ownerPassword}`, ''];
  for (let i = 1; i <= 6; i++) {
    const mine = codeList.slice((i - 1) * 10, i * 10);
    stmts.push({ sql: 'INSERT INTO sellers (id, name, pin) VALUES (?, ?, ?)', args: [i, `Admin ${i}`, pinList[i - 1]] });
    for (const c of mine) stmts.push({ sql: 'INSERT INTO codes (code, seller_id) VALUES (?, ?)', args: [c, i] });
    lines.push(`Admin ${i} — login PIN: ${pinList[i - 1]}`, `  Codes: ${mine.join(', ')}`, '');
  }
  await client.batch(stmts, 'write');
  fs.writeFileSync(CREDS_PATH, lines.join('\n'));
  console.log(`\n[squad] First run: admin logins written to ${CREDS_PATH}\n`);
}
