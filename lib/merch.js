import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { MERCH, MERCH_SOLD_OUT } from './event';

// Attach a product photo if one has been dropped into public/merch/<id>.(jpg|jpeg|png|webp).
// Runs at build time in production (pages are static), and on every request in dev.
export function merchWithImages() {
  const dir = path.join(process.cwd(), 'public/merch');
  return MERCH.map((m) => {
    const ext = ['jpg', 'jpeg', 'png', 'webp'].find((e) => fs.existsSync(path.join(dir, `${m.id}.${e}`)));
    return { ...m, soldOut: MERCH_SOLD_OUT || Boolean(m.soldOut), image: ext ? `/merch/${m.id}.${ext}` : null };
  });
}
