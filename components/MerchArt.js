import paths from '@/lib/brand-paths.json';
import { wordmarkSvg } from '@/lib/brand-svg.mjs';

// Drawn product mockups with the PWTS wordmark, used until real photos are added.
const logo = (cx, cy, w, id, face = '#0E1116') => {
  const svg = wordmarkSvg(paths.pwts, { face, id: `m-${id}` });
  const [, , vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const h = (w * vh) / vw;
  return svg.replace('<svg ', `<svg x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" `);
};

const EDGE = '#D8CFBF';
const defs = `<defs>
  <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#F7F4EE"/><stop offset="1" stop-color="#E9E2D5"/></linearGradient>
  <linearGradient id="fold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  <linearGradient id="lens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A4520"/><stop offset="1" stop-color="#B98A2E"/></linearGradient>
  <radialGradient id="floor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0E1116" stop-opacity=".16"/><stop offset="1" stop-color="#0E1116" stop-opacity="0"/></radialGradient>
</defs>`;
const floor = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.14}" fill="url(#floor)"/>`;

const shapes = {
  tee: `${floor(120, 204, 80)}
    <path d="M70 40 L100 28 Q120 44 140 28 L170 40 L206 74 L184 100 L166 88 L166 196 L74 196 L74 88 L56 100 L34 74 Z" fill="url(#shade)" stroke="${EDGE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M100 28 Q120 50 140 28" fill="none" stroke="${EDGE}" stroke-width="2"/>
    ${logo(120, 82, 50, 'tee')}`,
  shirt: `${floor(120, 204, 80)}
    <path d="M72 40 L102 26 L120 44 L138 26 L168 40 L204 76 L184 100 L166 88 L166 196 L74 196 L74 88 L56 100 L36 76 Z" fill="url(#shade)" stroke="${EDGE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M102 26 L112 52 L120 44 L128 52 L138 26" fill="#fff" stroke="${EDGE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M120 46 V196" stroke="${EDGE}" stroke-width="1.5"/>
    ${[70, 98, 126, 154, 182].map((y) => `<circle cx="124" cy="${y}" r="2.2" fill="#E2D8C6"/>`).join('')}
    <rect x="134" y="70" width="22" height="24" rx="2" fill="none" stroke="${EDGE}" stroke-width="1.5"/>
    ${logo(145, 80, 16, 'shirt', '#C9952B')}`,
  hat: `${floor(120, 170, 86)}
    <path d="M78 70 Q120 50 162 70 L172 132 L68 132 Z" fill="url(#shade)" stroke="${EDGE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M38 142 Q120 110 202 142 Q208 160 190 164 Q120 142 50 164 Q32 160 38 142 Z" fill="url(#shade)" stroke="${EDGE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M70 122 Q120 110 170 122" fill="none" stroke="${EDGE}" stroke-width="1.5" stroke-dasharray="3 4"/>
    ${logo(120, 98, 52, 'hat', '#D4A139')}`,
  shades: `${floor(120, 160, 90)}
    <path d="M34 92 Q34 84 42 84 H108 Q114 84 114 90 V104 Q114 132 86 132 H58 Q34 132 34 108 Z" fill="#F7F4EE" stroke="${EDGE}" stroke-width="1.5"/>
    <path d="M206 92 Q206 84 198 84 H132 Q126 84 126 90 V104 Q126 132 154 132 H182 Q206 132 206 108 Z" fill="#F7F4EE" stroke="${EDGE}" stroke-width="1.5"/>
    <path d="M44 94 H104 V106 Q104 122 84 122 H60 Q44 122 44 106 Z" fill="url(#lens)"/>
    <path d="M196 94 H136 V106 Q136 122 156 122 H180 Q196 122 196 106 Z" fill="url(#lens)"/>
    <path d="M114 94 Q120 88 126 94" fill="none" stroke="${EDGE}" stroke-width="5"/>
    <path d="M52 100 l14 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <path d="M144 100 l14 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
  tote: `${floor(120, 204, 70)}
    <path d="M92 74 Q92 30 120 30 Q148 30 148 74" fill="none" stroke="#EFE7D6" stroke-width="9" stroke-linecap="round"/>
    <rect x="66" y="70" width="108" height="128" rx="6" fill="#F4EEE2" stroke="${EDGE}" stroke-width="1.5"/>
    <rect x="66" y="70" width="108" height="10" fill="#000" opacity=".03"/>
    ${logo(120, 136, 70, 'tote')}`,
  fan: `${floor(120, 206, 50)}
    <rect x="114" y="128" width="12" height="74" rx="6" fill="#C9A15A"/>
    <circle cx="120" cy="96" r="64" fill="url(#shade)" stroke="${EDGE}" stroke-width="1.5"/>
    <circle cx="120" cy="96" r="54" fill="none" stroke="${EDGE}" stroke-width="1.2" stroke-dasharray="2 4"/>
    ${logo(120, 96, 76, 'fan')}`,
};

export default function MerchArt({ id }) {
  return (
    <span
      className="merch-art"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220">${defs}${shapes[id] || ''}</svg>` }}
    />
  );
}
