import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// node:sqlite is built into Node 22.13+. getBuiltinModule keeps the bundler out of it.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'squad.db');
const CREDS_PATH = path.join(DATA_DIR, 'ADMIN-ACCESS.txt');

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

function init() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH, { timeout: 5000 });
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS sellers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      pin TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS codes (
      code TEXT PRIMARY KEY,
      seller_id INTEGER NOT NULL REFERENCES sellers(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pass_id TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE REFERENCES codes(code),
      seller_id INTEGER NOT NULL REFERENCES sellers(id),
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      instagram TEXT,
      session TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      checked_in_at TEXT
    );
    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      pushed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS push_subs (
      endpoint TEXT PRIMARY KEY,
      registration_id INTEGER NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
      sub_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      seller_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  seed(db);
  return db;
}

export function newPin(db) {
  for (;;) {
    const pin = String(crypto.randomInt(100000, 1000000));
    if (!db.prepare('SELECT 1 FROM sellers WHERE pin = ?').get(pin)) return pin;
  }
}

export function generateCodes(db, sellerId, count) {
  const insert = db.prepare('INSERT INTO codes (code, seller_id) VALUES (?, ?)');
  const made = [];
  while (made.length < count) {
    const code = `SQD-${randomToken(5)}`;
    try {
      insert.run(code, sellerId);
      made.push(code);
    } catch {
      /* collision, try again */
    }
  }
  return made;
}

export function getSetting(db, key) {
  return db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value ?? null;
}
export function setSetting(db, key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
}

function seed(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM sellers').get().n > 0) return;

  const ownerPassword = process.env.OWNER_PASSWORD || `squad-${randomToken(4)}-${randomToken(4)}`.toLowerCase();
  setSetting(db, 'owner_hash', hashSecret(ownerPassword));

  const lines = [
    'PARTY WITH THE SQUAD — ADMIN ACCESS',
    '====================================',
    'Keep this file private. Log in at /admin',
    '',
    `OWNER (full access) password: ${ownerPassword}`,
    '',
  ];
  db.exec('BEGIN');
  for (let i = 1; i <= 6; i++) {
    const pin = newPin(db);
    const { lastInsertRowid } = db.prepare('INSERT INTO sellers (name, pin) VALUES (?, ?)').run(`Admin ${i}`, pin);
    const codes = generateCodes(db, Number(lastInsertRowid), 10);
    lines.push(`Admin ${i} — login PIN: ${pin}`, `  Codes: ${codes.join(', ')}`, '');
  }
  db.exec('COMMIT');
  fs.writeFileSync(CREDS_PATH, lines.join('\n'));
  console.log(`\n[squad] First run: admin logins written to ${CREDS_PATH}\n`);
}

// Opened lazily on first use (not at import), and reused across hot reloads in dev.
function getDb() {
  return (globalThis.__squadDb ??= init());
}
export const db = new Proxy(
  {},
  {
    get(_t, key) {
      const real = getDb();
      const v = real[key];
      return typeof v === 'function' ? v.bind(real) : v;
    },
  }
);
