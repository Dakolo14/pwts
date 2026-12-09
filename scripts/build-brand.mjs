// Builds the PWTS brand marks from the Unbounded Black font.
// Outputs:
//   lib/brand-paths.json   glyph outlines used by the <Logo/> component
//   public/brand/*.svg     standalone logo files
//   public/brand/*.png     PNGs (emails, social, app icons)
//   app/icon.svg, app/apple-icon.png
// Run: node scripts/build-brand.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { wordmarkSvg, badgeSvg, iconSvg } from '../lib/brand-svg.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const buf = fs.readFileSync(path.join(root, 'scripts/fonts/Unbounded-Black.ttf'));
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

function outline(text, size = 100, tracking = -0.045) {
  let x = 0;
  const parts = [];
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    parts.push(g.getPath(x, 0, size));
    x += (g.advanceWidth / font.unitsPerEm) * size + tracking * size;
  }
  const p = new opentype.Path();
  parts.forEach((q) => p.extend(q));
  const bb = p.getBoundingBox();
  // shift so the ink box starts at 0,0
  const shifted = new opentype.Path();
  for (const c of p.commands) {
    const n = { ...c };
    for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) {
      if (n[k] !== undefined) n[k] = +(n[k] - (k.startsWith('x') ? bb.x1 : bb.y1)).toFixed(2);
    }
    shifted.commands.push(n);
  }
  return { d: shifted.toPathData(2), w: +(bb.x2 - bb.x1).toFixed(2), h: +(bb.y2 - bb.y1).toFixed(2) };
}

// Circular rim text for the badge, laid out around a circle (viewBox 200, centre 100,100).
// Returns one path for the letters and the angles where sparkle separators go.
function ring(segments, { r = 75, size = 15.5, cx = 100, cy = 100, gapUnits = 1.6 } = {}) {
  const tracking = 0.02 * size;
  const glyphs = [];
  let units = 0; // arc length used by letters
  const seps = [];
  segments.forEach((seg) => {
    for (const ch of seg) {
      const g = font.charToGlyph(ch);
      const adv = (g.advanceWidth / font.unitsPerEm) * size + tracking;
      glyphs.push({ g, adv, at: units });
      units += adv;
    }
    seps.push(units);
    units += gapUnits * size; // room for a sparkle
  });
  const scale = (2 * Math.PI * r) / units; // stretch spacing to close the circle exactly
  const offset = -((seps[0] * scale) / 2) / r; // centre the first segment over the top
  const p = new opentype.Path();
  for (const { g, adv, at } of glyphs) {
    const gp = g.getPath(0, 0, size);
    const w = (g.advanceWidth / font.unitsPerEm) * size;
    const theta = (at * scale + (adv * scale) / 2) / r + offset;
    const cos = Math.cos(theta), sin = Math.sin(theta);
    const tx = (x, y) => {
      const lx = x - w / 2, ly = y - r;
      return [cx + lx * cos - ly * sin, cy + lx * sin + ly * cos];
    };
    for (const c of gp.commands) {
      const n = { ...c };
      for (const [kx, ky] of [['x', 'y'], ['x1', 'y1'], ['x2', 'y2']]) {
        if (n[kx] !== undefined) [n[kx], n[ky]] = tx(n[kx], n[ky]).map((v) => +v.toFixed(2));
      }
      p.commands.push(n);
    }
  }
  const sepAngles = seps.map((u) => +(((u + (gapUnits * size) / 2) * scale) / r + offset).toFixed(4));
  return { d: p.toPathData(2), seps: sepAngles, r, size };
}

const paths = {
  pwts: outline('PWTS'),
  ring: ring(['PARTY WITH THE SQUAD', 'ALL WHITE', 'DEC 28']),
};
fs.writeFileSync(path.join(root, 'lib/brand-paths.json'), JSON.stringify(paths));

const out = path.join(root, 'public/brand');
fs.mkdirSync(out, { recursive: true });

const files = {
  'pwts-light.svg': wordmarkSvg(paths.pwts, { face: '#FFFFFF', id: 'l' }),
  'pwts-dark.svg': wordmarkSvg(paths.pwts, { face: '#0E1116', id: 'd' }),
  'badge.svg': badgeSvg(paths.ring, { id: 'b' }),
  'icon.svg': iconSvg({ id: 'i' }),
};
for (const [name, svg] of Object.entries(files)) fs.writeFileSync(path.join(out, name), svg);

const png = (svg, file, width, bg) => {
  let img = sharp(Buffer.from(svg), { density: 400 }).resize({ width });
  if (bg) img = img.flatten({ background: bg });
  return img.png().toFile(path.join(out, file));
};

await png(files['pwts-light.svg'], 'pwts-light.png', 480);
await png(files['pwts-dark.svg'], 'pwts-dark.png', 480);
await png(files['badge.svg'], 'badge.png', 1024);
await png(files['icon.svg'], 'icon-512.png', 512);
await png(files['icon.svg'], 'icon-192.png', 192);

fs.writeFileSync(path.join(root, 'app/icon.svg'), files['icon.svg']);
fs.writeFileSync(path.join(root, 'public/icon.svg'), files['icon.svg']);
await sharp(Buffer.from(files['icon.svg']), { density: 400 })
  .resize(180, 180)
  .flatten({ background: '#0E1116' })
  .png()
  .toFile(path.join(root, 'app/apple-icon.png'));

console.log('Brand built:', Object.keys(files).join(', '));
