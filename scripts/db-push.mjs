// Copies the local database (data/squad.db) up to Turso, so production has the same
// admins, PINs and codes that were already handed out.
//
//   Put TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env.turso (not .env.local, which
//   would point your local dev server at the live database), then: npm run db:push
//
// Refuses to run if Turso already has admins, unless you pass --force (which wipes Turso first).
import path from 'node:path';
import { createClient } from '@libsql/client';
import { SCHEMA, DATA_TABLES, migrate } from '../lib/schema.mjs';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error('Put TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env.turso first.');
  process.exit(1);
}
const force = process.argv.includes('--force');

const local = createClient({ url: `file:${path.join(process.cwd(), 'data/squad.db')}` });
const remote = createClient({ url, authToken });

await remote.executeMultiple(SCHEMA);
await migrate(remote);
await migrate(local);
const existing = Number((await remote.execute('SELECT COUNT(*) FROM sellers')).rows[0][0]);
if (existing > 0 && !force) {
  console.error(`Turso already has ${existing} admins. Not overwriting. Use --force to replace everything.`);
  process.exit(1);
}

const wipe = [...DATA_TABLES, 'admin_sessions'].reverse().map((t) => `DELETE FROM ${t}`);
const inserts = [];
for (const table of DATA_TABLES) {
  const rs = await local.execute(`SELECT * FROM ${table}`);
  const cols = rs.columns;
  for (const row of rs.rows) {
    inserts.push({
      sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      args: cols.map((_, i) => row[i]),
    });
  }
  console.log(`${table}: ${rs.rows.length} rows`);
}
await remote.batch([...wipe, ...inserts], 'write');
console.log('Done. Turso now matches your local database.');
