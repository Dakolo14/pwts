// PWTS brand marks as SVG strings. Shared by the site (<Logo/>), the email templates
// and scripts/build-brand.mjs so every copy of the logo is identical.
//
// The look: Unbounded Black letters with a hard gold extrusion (3D drop) and
// "sunset" slices cut through the lower half, wider toward the bottom.

export const GOLD = '#E8B84A';
export const INK = '#0E1116';

const DEPTH = 9; // extrusion steps
const DX = 0.5; // extrusion direction per step
const DY = 1;

// Slices cut out of the letters, as fractions of letter height (gaps grow toward the bottom).
const GAPS = [
  [0.58, 0.63],
  [0.72, 0.785],
  [0.86, 0.94],
];

function sliceMask(id, x, y, w, h, totalW, totalH) {
  const gaps = GAPS.map(([a, b]) => `<rect x="0" y="${(y + a * h).toFixed(2)}" width="${totalW}" height="${((b - a) * h).toFixed(2)}" fill="#000"/>`).join('');
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${totalW}" height="${totalH}"><rect width="${totalW}" height="${totalH}" fill="#fff"/>${gaps}</mask>`;
}

function extruded(d, x, y, face, gold = GOLD) {
  let layers = '';
  for (let i = DEPTH; i >= 1; i--) layers += `<path d="${d}" transform="translate(${(x + i * DX).toFixed(2)} ${(y + i * DY).toFixed(2)})"/>`;
  return `<g fill="${gold}">${layers}</g><path d="${d}" fill="${face}" transform="translate(${x} ${y})"/>`;
}

/** Horizontal PWTS wordmark. face = letter colour. */
export function wordmarkSvg({ d, w, h }, { face = '#FFFFFF', gold = GOLD, id = 'w', attrs = '' } = {}) {
  const pad = 2;
  const W = +(w + DEPTH * DX + pad * 2).toFixed(2);
  const H = +(h + DEPTH * DY + pad * 2).toFixed(2);
  const mid = `pwts-${id}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${attrs}><defs>${sliceMask(mid, pad, pad, w, h, W, H)}</defs><g mask="url(#${mid})">${extruded(d, pad, pad, face, gold)}</g></svg>`;
}

// ── Sunset smiley: a gold sun in shades, sinking into a sliced horizon ──
function sparkle(x, y, size, fill = GOLD) {
  const k = size, q = size * 0.22;
  return `<path d="M${x} ${y - k} C${x + q} ${y - q} ${x + q} ${y - q} ${x + k} ${y} C${x + q} ${y + q} ${x + q} ${y + q} ${x} ${y + k} C${x - q} ${y + q} ${x - q} ${y + q} ${x - k} ${y} C${x - q} ${y - q} ${x - q} ${y - q} ${x} ${y - k} Z" fill="${fill}"/>`;
}

export function sunsetSmiley(cx, cy, R, id, { rays = true, tilt = -8 } = {}) {
  const f = (n) => +n.toFixed(2);
  const mid = `sun-${id}`;
  // horizon slices: gaps (in units of R, from the centre) grow toward the bottom
  const gaps = [
    [0.5, 0.58],
    [0.67, 0.77],
    [0.85, 0.97],
  ];
  const mask = `<mask id="${mid}" maskUnits="userSpaceOnUse" x="${f(cx - R - 2)}" y="${f(cy - R - 2)}" width="${f(2 * R + 4)}" height="${f(2 * R + 4)}">
    <rect x="${f(cx - R - 2)}" y="${f(cy - R - 2)}" width="${f(2 * R + 4)}" height="${f(2 * R + 4)}" fill="#fff"/>
    ${gaps.map(([a, b]) => `<rect x="${f(cx - R - 2)}" y="${f(cy + a * R)}" width="${f(2 * R + 4)}" height="${f((b - a) * R)}" fill="#000"/>`).join('')}
  </mask>`;
  // wayfarer shades
  const lw = 0.6 * R, lh = 0.32 * R, gy = cy - 0.22 * R, gap = 0.1 * R;
  const lens = (x0, flip) => {
    const x1 = x0 + (flip ? -lw : lw);
    return `M${f(x0)} ${f(gy)} L${f(x1)} ${f(gy - 0.04 * R)} L${f(x1 + (flip ? 0.06 : -0.06) * R)} ${f(gy + lh * 0.55)} Q${f(x1 + (flip ? 0.16 : -0.16) * R)} ${f(gy + lh)} ${f((x0 + x1) / 2)} ${f(gy + lh)} Q${f(x0 + (flip ? -0.1 : 0.1) * R)} ${f(gy + lh)} ${f(x0)} ${f(gy + lh * 0.45)} Z`;
  };
  const shades = `<path d="${lens(cx - gap / 2, true)} ${lens(cx + gap / 2, false)}" fill="${INK}"/>
    <path d="M${f(cx - gap / 2 - 0.02 * R)} ${f(gy + 0.02 * R)} Q${f(cx)} ${f(gy - 0.08 * R)} ${f(cx + gap / 2 + 0.02 * R)} ${f(gy + 0.02 * R)}" stroke="${INK}" stroke-width="${f(0.07 * R)}" fill="none"/>
    <path d="M${f(cx - gap / 2 - lw - 0.02 * R)} ${f(gy - 0.02 * R)} h${f(lw * 2 + gap + 0.04 * R)}" stroke="${INK}" stroke-width="${f(0.08 * R)}" stroke-linecap="round"/>
    <path d="M${f(cx - 0.72 * R)} ${f(gy + 0.1 * R)} l${f(0.14 * R)} ${f(-0.06 * R)}" stroke="#fff" stroke-width="${f(0.06 * R)}" stroke-linecap="round" opacity=".85"/>`;
  // big cheeky grin with a dimple at one end
  const grin = `<path d="M${f(cx - 0.38 * R)} ${f(cy + 0.2 * R)} Q${f(cx - 0.02 * R)} ${f(cy + 0.5 * R)} ${f(cx + 0.4 * R)} ${f(cy + 0.14 * R)}" stroke="${INK}" stroke-width="${f(0.1 * R)}" fill="none" stroke-linecap="round"/>
    <path d="M${f(cx + 0.34 * R)} ${f(cy + 0.06 * R)} q${f(0.1 * R)} ${f(0.04 * R)} ${f(0.12 * R)} ${f(0.14 * R)}" stroke="${INK}" stroke-width="${f(0.07 * R)}" fill="none" stroke-linecap="round"/>`;
  const rayEls = rays
    ? `<g stroke="${GOLD}" stroke-width="${f(0.09 * R)}" stroke-linecap="round">${[-150, -120, -90, -60, -30]
        .map((deg) => {
          const t = (deg * Math.PI) / 180;
          const r1 = R * 1.14, r2 = R * (deg === -90 ? 1.36 : 1.28);
          return `<path d="M${f(cx + r1 * Math.cos(t))} ${f(cy + r1 * Math.sin(t))} L${f(cx + r2 * Math.cos(t))} ${f(cy + r2 * Math.sin(t))}"/>`;
        })
        .join('')}</g>`
    : '';
  return `<defs>${mask}</defs>${rayEls}<g transform="rotate(${tilt} ${cx} ${cy})"><g mask="url(#${mid})"><circle cx="${cx}" cy="${cy}" r="${R}" fill="${GOLD}"/>${shades}${grin}</g></g>`;
}

/** Round stamp: rim text + sparkles + sunset smiley. ring = { d, seps, r, size } from build. */
export function badgeSvg(ring, { id = 'b', attrs = '' } = {}) {
  const sparkR = ring.r + ring.size * 0.36;
  const sparks = ring.seps.map((t) => sparkle(+(100 + sparkR * Math.sin(t)).toFixed(2), +(100 - sparkR * Math.cos(t)).toFixed(2), 5.2)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ${attrs}>
  <circle cx="100" cy="100" r="96" fill="${INK}" stroke="#FFFFFF" stroke-width="4"/>
  <circle cx="100" cy="100" r="69" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="2 3.2"/>
  <path d="${ring.d}" fill="#FFFFFF"/>
  ${sparks}
  ${sunsetSmiley(100, 106, 40, id)}
</svg>`;
}

/** App icon / favicon: just the sunset smiley on ink. */
export function iconSvg({ id = 'i', attrs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" ${attrs}><rect width="128" height="128" rx="28" fill="${INK}"/>${sunsetSmiley(64, 72, 38, id)}</svg>`;
}
