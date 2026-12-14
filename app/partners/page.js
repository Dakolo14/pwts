import Link from 'next/link';
import Logo from '@/components/Logo';
import SiteFooter from '@/components/SiteFooter';
import { WhatsAppIcon } from '@/components/Icons';
import { EVENT } from '@/lib/event';

export const metadata = {
  title: 'Partner with us · Party With The Squad',
  description: 'Brand partnerships for the All White beach party at Beach House Ilashe, Dec 28.',
  robots: { index: false },
};

const CONTACT_EMAIL = 'info@partywiththesquad.com';
const waText = encodeURIComponent("Hi! I saw the Party With The Squad partner page and I'd like to talk about partnering for Dec 28.");

const VIDEOS = [
  { id: 'pool', label: 'The pool' },
  { id: 'balcony', label: 'Sea view from the house' },
  { id: 'grounds', label: 'The lawn and house', wide: true },
];

const TIERS = [
  {
    name: 'Stand',
    give: 'A small fee or product (for example, two cartons of drinks).',
    get: ['A table to sell or sample at, all day', 'A mention on our Instagram'],
  },
  {
    name: 'Supplier',
    give: 'Product that covers something we need: drinks, food, ice, water, sunscreen, power or lighting.',
    get: ['"Official ___ of PWTS"', 'Your logo on the photo backdrop', 'A tag in our influencer posts'],
    featured: true,
  },
  {
    name: 'Headline partner',
    give: 'One partner only. Cover one big piece of the day, such as the boats, the backdrop or the wrist tags.',
    get: ['Your name on the event ("PWTS x You")', 'Your logo on every wrist tag', 'Shoutouts from the MC all day'],
  },
];

export default function Partners() {
  return (
    <main className="partners">
      <section className="partners-hero">
        <header className="nav wrap partners-nav">
          <Logo />
          <div className="nav-cta">
            <Link href="/" className="nav-link">The event</Link>
          </div>
        </header>
        <div className="wrap partners-intro">
          <p className="hero-kicker">Brand partners · Dec 28</p>
          <h1 className="hero-title">Partner with<br />the squad</h1>
          <p className="partners-lead">
            An All White beach party at {EVENT.venue}. Guests take a boat cruise to the island and spend the day by the pool,
            the hot tub and the sea. We&apos;re picking a few brands to be part of it. You don&apos;t need a cash budget.
          </p>
        </div>
      </section>

      <section className="info">
        <div className="wrap">
          <dl className="facts">
            <div><dt>Date</dt><dd>Dec 28</dd></div>
            <div><dt>Hours</dt><dd>2PM – 9PM</dd></div>
            <div><dt>Getting there</dt><dd>Boat cruise</dd></div>
            <div><dt>Dress code</dt><dd>All white</dd></div>
          </dl>
        </div>
      </section>

      <section className="partners-section">
        <div className="wrap">
          <h2 className="partners-h2">The venue</h2>
          <p className="partners-sub">Filmed on our visit. Pool, hot tub, table tennis, pool floats and a big lawn by the sea.</p>
          <div className="venue-videos">
            {VIDEOS.map((v) => (
              <figure key={v.id} className={v.wide ? 'is-wide' : ''}>
                <video autoPlay muted loop playsInline preload="metadata" poster={`/venue/${v.id}.jpg`}>
                  <source src={`/venue/${v.id}.mp4`} type="video/mp4" />
                </video>
                <figcaption>{v.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="partners-section">
        <div className="wrap">
          <h2 className="partners-h2">Ways to partner</h2>
          <p className="partners-sub">Pick what suits you, or tell us what you have in mind.</p>
          <div className="tiers">
            {TIERS.map((t) => (
              <article key={t.name} className={`tier ${t.featured ? 'is-featured' : ''}`}>
                <h3>{t.name}</h3>
                <p className="tier-label">You give</p>
                <p>{t.give}</p>
                <p className="tier-label">You get</p>
                <ul>
                  {t.get.map((g) => <li key={g}>{g}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <p className="partners-sub" style={{ marginTop: 24 }}>
            Every partner also gets photos and video from the day, and our guest numbers after the party.
          </p>
        </div>
      </section>

      <section className="partners-section partners-cta">
        <div className="wrap">
          <h2 className="partners-h2">Let&apos;s talk</h2>
          <p className="partners-sub">Message us on WhatsApp or reply to our email.</p>
          <div className="partners-actions">
            <a className="btn btn-wa btn-lg" href={`https://wa.me/${EVENT.phones[0].replace(/\D/g, '')}?text=${waText}`} target="_blank" rel="noreferrer">
              <WhatsAppIcon /> {EVENT.phones[0]}
            </a>
            <a className="btn btn-ghost btn-lg" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Partnering with PWTS')}`}>
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
