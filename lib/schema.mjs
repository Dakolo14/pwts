// Database schema, shared by the app (lib/db.js) and scripts/db-push.mjs.
export const SCHEMA = `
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
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  gender TEXT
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
  checked_in_at TEXT,
  revoked_at TEXT,
  revoke_reason TEXT,
  boat_email_at TEXT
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
`;

// Columns added after launch. CREATE TABLE IF NOT EXISTS won't add them to a database
// that already exists, so they are added here (safe to run every time).
const ADDED_COLUMNS = [
  ['registrations', 'revoked_at', 'TEXT'],
  ['registrations', 'revoke_reason', 'TEXT'],
  ['codes', 'gender', 'TEXT'],
  ['registrations', 'boat_email_at', 'TEXT'],
];
export async function migrate(client) {
  for (const [table, column, type] of ADDED_COLUMNS) {
    const { rows } = await client.execute(`PRAGMA table_info(${table})`);
    if (rows.some((r) => r.name === column)) continue;
    try {
      await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    } catch (e) {
      // Another server instance starting at the same moment added it first.
      if (!/duplicate column/i.test(e.message)) throw e;
    }
  }
}

// Tables copied by scripts/db-push.mjs, in foreign-key order.
export const DATA_TABLES = ['settings', 'sellers', 'codes', 'registrations', 'announcements', 'push_subs'];
