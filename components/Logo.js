import Link from 'next/link';
import paths from '@/lib/brand-paths.json';
import { badgeSvg, wordmarkSvg } from '@/lib/brand-svg.mjs';

/** PWTS wordmark. dark=true for light backgrounds. */
export default function Logo({ dark = false, href = '/', className = '' }) {
  const svg = wordmarkSvg(paths.pwts, {
    face: dark ? '#0E1116' : '#FFFFFF',
    id: dark ? 'nav-d' : 'nav-l',
    attrs: 'role="img" aria-hidden="true"',
  });
  return (
    <Link href={href} className={`logo ${className}`} aria-label="Party With The Squad, home">
      <span className="logo-svg" dangerouslySetInnerHTML={{ __html: svg }} />
    </Link>
  );
}

/** Round stamp badge: rim text + sunset smiley. */
export function Badge({ className = '', id = 'badge' }) {
  return (
    <span
      className={`badge ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: badgeSvg(paths.ring, { id }) }}
    />
  );
}
