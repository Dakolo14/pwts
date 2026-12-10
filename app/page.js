import Link from 'next/link';
import Countdown from '@/components/Countdown';
import Logo from '@/components/Logo'; // , { Badge } for the icon stamp (hidden for now)
import MerchArt from '@/components/MerchArt';
import SiteFooter from '@/components/SiteFooter';
import { EVENT, naira } from '@/lib/event';
import { merchWithImages } from '@/lib/merch';



export default function Home() {
  const merch = merchWithImages();
  return (
    <main className="landing">
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <video autoPlay muted loop playsInline preload="auto" poster="/video/hero-poster.jpg">
            <source src="/video/hero.mp4" type="video/mp4" />
          </video>
        </div>

        <header className="nav">
          <Logo />
          <div className="nav-cta">
            <Link href="/shop" className="nav-link">Shop</Link>
            <Link href="/register" className="btn btn-light btn-sm">Register ticket</Link>
          </div>
        </header>

        <div className="hero-body">
          <p className="hero-kicker">Dec 28 · Beach House Ilashe</p>
          <h1 className="hero-title">
            Party with<br />the squad
          </h1>
          <p className="hero-script">
            All White
            {/* Icon stamp hidden for now, bring back later: <Badge className="hero-sticker" id="hero" /> */}
          </p>
        </div>

        <div className="hero-foot">
          <Countdown target={EVENT.startsAt} />
          <div className="hero-actions">
            <Link href="/register" className="btn btn-gold btn-lg">Register my ticket</Link>
            <Link href="/register?find=1" className="btn btn-ghost-light btn-lg">Find my pass</Link>
          </div>
        </div>
      </section>

      <section className="info">
        <div className="wrap">
          <dl className="facts">
            <div><dt>Date</dt><dd>Dec 28</dd></div>
            <div><dt>Day Gang</dt><dd>2PM – 7PM</dd></div>
            <div><dt>Pre-After</dt><dd>2PM – 9PM</dd></div>
            <div><dt>Ticket</dt><dd>{EVENT.price}</dd></div>
          </dl>

          <p className="note">
            <strong>Beach House, Ilashe.</strong> Boat cruise to and from the island included. Dress code: all white.
          </p>

          <p className="how">
            Paid an admin? They&apos;ll send you a code. Register it <Link href="/register">here</Link> to get your pass.
            No code yet? <Link href="/register?buy=1">Buy a ticket</Link>.
          </p>
        </div>
      </section>

      <section className="merch" id="merch">
        <div className="wrap">
          <div className="merch-head">
            <h2>Shop merch</h2>
            <Link href="/shop">View the full drop →</Link>
          </div>
          <div className="product-grid">
            {merch.slice(0, 3).map((p) => (
              <Link href="/shop#products" className={`product product-link ${p.soldOut ? 'is-sold-out' : ''}`} key={p.id}>
                <div className="product-img">
                  {p.soldOut && <span className="product-tag">Sold out</span>}
                  {p.tag && !p.soldOut && <span className={`product-tag ${p.tag === 'New' ? 'is-new' : ''}`}>{p.tag}</span>}
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt={p.name} loading="lazy" />
                  ) : (
                    <MerchArt id={p.id} />
                  )}
                </div>
                <div className="product-info">
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.note}</p>
                  </div>
                  {!p.soldOut && <strong>{naira(p.price)}</strong>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
