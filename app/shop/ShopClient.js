'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Logo from '@/components/Logo';
import MerchArt from '@/components/MerchArt';
import { MERCH_CATEGORIES, MERCH_WHATSAPP, naira } from '@/lib/event';

const BAG_KEY = 'pwts_bag';
const waLink = (text) => `https://wa.me/${MERCH_WHATSAPP.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

function orderText(lines) {
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  return [
    'Hi! I want to pre-order PWTS merch (Drop 01):',
    '',
    ...lines.map((l) => `• ${l.qty} × ${l.name}${l.size ? ` (${l.size})` : ''}: ${naira(l.price * l.qty)}`),
    '',
    `Total: ${naira(total)}`,
    'Name: ',
  ].join('\n');
}

export default function ShopClient({ products, children }) {
  const [filter, setFilter] = useState('All');
  const [sizes, setSizes] = useState({});
  const [bag, setBag] = useState([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_KEY) || '[]');
      // Drop anything that sold out since the bag was saved.
      setBag(saved.filter((l) => products.some((p) => p.id === l.id && !p.soldOut)));
    } catch {}
  }, [products]);
  useEffect(() => {
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
  }, [bag]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const list = useMemo(() => {
    return products.filter((p) => filter === 'All' || p.category === filter);
  }, [products, filter]);

  const allSoldOut = products.every((p) => p.soldOut);
  const count = bag.reduce((s, l) => s + l.qty, 0);
  const total = bag.reduce((s, l) => s + l.price * l.qty, 0);

  function lineFor(p) {
    const size = p.sizes ? sizes[p.id] || 'M' : null;
    return { key: `${p.id}:${size || ''}`, id: p.id, name: p.name, price: p.price, size, qty: 1 };
  }
  function add(p) {
    const line = lineFor(p);
    setBag((b) => {
      const hit = b.find((l) => l.key === line.key);
      return hit ? b.map((l) => (l.key === line.key ? { ...l, qty: l.qty + 1 } : l)) : [...b, line];
    });
    setToast(`${p.name}${line.size ? ` (${line.size})` : ''} added to bag`);
  }
  const setQty = (key, qty) => setBag((b) => (qty <= 0 ? b.filter((l) => l.key !== key) : b.map((l) => (l.key === key ? { ...l, qty } : l))));

  return (
    <div className="shop">
      {/* ── Hero (same structure as the landing hero, shorter) ── */}
      <section className="hero hero-shop">
        <div className="hero-bg" aria-hidden="true">
          <video autoPlay muted loop playsInline preload="auto" poster="/video/shop-poster.jpg">
            <source src="/video/shop.mp4" type="video/mp4" />
          </video>
        </div>

        <header className="nav">
          <Logo />
          <div className="nav-cta">
            <Link href="/" className="nav-link">Event</Link>
            {!allSoldOut && (
              <button className="bag-btn" onClick={() => setOpen(true)} aria-label={`Open bag, ${count} items`}>
                Bag{count > 0 && <span className="bag-count">{count}</span>}
              </button>
            )}
          </div>
        </header>

        <div className="hero-body">
          <p className="hero-kicker">Drop 01 · Ilashe Edition</p>
          <h1 className="hero-title">The squad<br />shop</h1>
          <p className="hero-script">All White</p>
        </div>

        <p className="hero-shop-note">{allSoldOut ? 'Drop 01 is sold out.' : 'Pre-order on WhatsApp. Pick up on the island, Dec 28.'}</p>
      </section>

      {/* ── Filters + grid ── */}
      <section className="shop-body" id="products">
        <div className="wrap">
          <div className="shop-tabs" role="tablist" aria-label="Categories">
            {['All', ...MERCH_CATEGORIES.filter((c) => products.some((p) => p.category === c))].map((c) => {
              const n = c === 'All' ? products.length : products.filter((p) => p.category === c).length;
              return (
                <button key={c} role="tab" aria-selected={filter === c} className={filter === c ? 'on' : ''} onClick={() => setFilter(c)}>
                  {c} <sup>{n}</sup>
                </button>
              );
            })}
          </div>

          <div className="product-grid">
            {list.map((p) => (
              <article className={`product ${p.soldOut ? 'is-sold-out' : ''}`} key={p.id}>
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
                {!p.soldOut && (<div className="sizes" role="radiogroup" aria-label={`${p.name} size`}>
                  {p.sizes ? (
                    p.sizes.map((s) => (
                      <button
                        key={s}
                        role="radio"
                        aria-checked={(sizes[p.id] || 'M') === s}
                        className={(sizes[p.id] || 'M') === s ? 'on' : ''}
                        onClick={() => setSizes((x) => ({ ...x, [p.id]: s }))}
                      >
                        {s}
                      </button>
                    ))
                  ) : (
                    <span className="sizes-one">One size</span>
                  )}
                </div>)}
                {!p.soldOut && (<div className="product-actions">
                  <button className="btn btn-dark btn-sm" onClick={() => add(p)}>Add to bag</button>
                  <a className="btn btn-ghost btn-sm" href={waLink(orderText([lineFor(p)]))} target="_blank" rel="noreferrer">
                    Buy now
                  </a>
                </div>)}
              </article>
            ))}
          </div>
        </div>
      </section>

      {children}

      {/* ── Bag drawer ── */}
      <div className={`drawer-scrim ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open} aria-label="Your bag">
        <div className="drawer-head">
          <h2>Your bag {count > 0 && <span>({count})</span>}</h2>
          <button className="icon-close" onClick={() => setOpen(false)} aria-label="Close bag">×</button>
        </div>
        {bag.length === 0 ? (
          <p className="empty">Your bag is empty.</p>
        ) : (
          <>
            <ul className="bag-lines">
              {bag.map((l) => {
                const p = products.find((x) => x.id === l.id);
                return (
                  <li key={l.key}>
                    <div className="bag-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p?.image ? <img src={p.image} alt="" /> : <MerchArt id={l.id} />}
                    </div>
                    <div className="bag-info">
                      <strong>{l.name}</strong>
                      <span>{l.size ? `Size ${l.size}` : 'One size'} · {naira(l.price)}</span>
                      <div className="qty">
                        <button onClick={() => setQty(l.key, l.qty - 1)} aria-label="Less">−</button>
                        <span>{l.qty}</span>
                        <button onClick={() => setQty(l.key, l.qty + 1)} aria-label="More">+</button>
                      </div>
                    </div>
                    <strong className="bag-line-total">{naira(l.price * l.qty)}</strong>
                  </li>
                );
              })}
            </ul>
            <div className="drawer-foot">
              <div className="bag-total">
                <span>Total</span>
                <strong>{naira(total)}</strong>
              </div>
              <a className="btn btn-gold btn-lg btn-block" href={waLink(orderText(bag))} target="_blank" rel="noreferrer">
                Send order on WhatsApp
              </a>
              <p className="micro center">We confirm your order and payment details on WhatsApp. Pick up on the island.</p>
            </div>
          </>
        )}
      </aside>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
