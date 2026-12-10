'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Logo from '@/components/Logo';
import { WhatsAppIcon } from '@/components/Icons';
import { api } from '@/lib/api';
import { EVENT, SESSIONS } from '@/lib/event';

// Plain text only, no emojis: they can break when WhatsApp opens the text from a link.
const BUY_TEXT = `Hi! I want to buy a ticket for ${EVENT.name} (${EVENT.edition}, Dec 28). I don't have a code yet. How do I pay?`;
const buyLink = (phone) => `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(BUY_TEXT)}`;

const formatCode = (v) => {
  let c = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.startsWith('SQD')) c = c.slice(3);
  c = c.slice(0, 5);
  return c ? `SQD-${c}` : '';
};

export default function RegisterFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState(params.get('find') ? 'find' : params.get('buy') ? 'buy' : 'code'); // code | details | find | buy
  const [code, setCode] = useState(formatCode(params.get('code') || ''));
  const [seller, setSeller] = useState('');
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', instagram: '', session: 'day' });
  const [findPhone, setFindPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    setSaved(localStorage.getItem('squad_pass'));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function checkCode(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api('/api/codes/check', { method: 'POST', body: { code } });
      setCode(r.code);
      setSeller(r.seller);
      setMode('details');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function register(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api('/api/register', { method: 'POST', body: { ...form, code } });
      localStorage.setItem('squad_pass', r.passId);
      router.push(`/pass/${r.passId}?new=1`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function findPass(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api('/api/pass/find', { method: 'POST', body: { code, phone: findPhone } });
      localStorage.setItem('squad_pass', r.passId);
      router.push(`/pass/${r.passId}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const step = mode === 'code' ? 1 : 2;

  return (
    <div className="shell shell-dark">
      <header className="topbar">
        <Logo />
        <Link href="/" className="topbar-link">← Back to event</Link>
      </header>
      <main className="shell-main">
        <div className="panel">
          {(mode === 'code' || mode === 'details') && (
            <div className="progress" aria-hidden="true">
              <span className="on" />
              <span className={step >= 2 ? 'on' : ''} />
            </div>
          )}

          {saved && mode === 'code' && (
            <div className="form-ok">
              You already have a pass on this phone. <Link href={`/pass/${saved}`}><strong>Open my pass →</strong></Link>
            </div>
          )}

          {mode === 'code' && (
            <form onSubmit={checkCode}>
              <p className="eyebrow">Step 1 of 2</p>
              <h1>Enter your code</h1>
              <p className="sub">The admin you paid gave you a one-time code. Pop it in below.</p>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="field">
                <label htmlFor="code">Ticket code</label>
                <input
                  id="code"
                  className="input code-input"
                  placeholder="SQD-XXXXX"
                  value={code}
                  onChange={(e) => setCode(formatCode(e.target.value))}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  autoFocus
                  required
                />
              </div>
              <button className="btn btn-dark btn-lg btn-block" disabled={busy || code.length < 9}>
                {busy ? 'Checking…' : 'Continue'}
              </button>
              <button type="button" className="btn btn-ghost btn-lg btn-block no-code" onClick={() => { setMode('buy'); setError(''); }}>
                I don&apos;t have a code
              </button>
              <p className="panel-foot">
                Registered before?{' '}
                <button type="button" className="linkish" onClick={() => { setMode('find'); setError(''); }}>
                  Find my pass
                </button>
              </p>
            </form>
          )}

          {mode === 'buy' && (
            <div>
              <p className="eyebrow">No code yet</p>
              <h1>Buy a ticket</h1>
              <p className="sub">Tickets are <strong>{EVENT.price}</strong>. You pay an admin, and they send you a code.</p>
              <ol className="buy-steps">
                <li>Message an admin on WhatsApp. Any of them can help.</li>
                <li>Pay with the details they send you.</li>
                <li>They confirm your payment and send your code.</li>
                <li>Come back here and enter it to get your pass.</li>
              </ol>
              <div className="buy-contacts">
                {EVENT.phones.map((p) => (
                  <a key={p} className="btn btn-wa btn-lg btn-block" href={buyLink(p)} target="_blank" rel="noreferrer" aria-label={`Message ${p} on WhatsApp`}>
                    <WhatsAppIcon /> {p}
                  </a>
                ))}
              </div>
              <p className="panel-foot">
                Got your code?{' '}
                <button type="button" className="linkish" onClick={() => setMode('code')}>
                  Enter it here
                </button>
              </p>
            </div>
          )}

          {mode === 'details' && (
            <form onSubmit={register}>
              <p className="eyebrow">Step 2 of 2</p>
              <h1>Your details</h1>
              <p className="sub">This is the name that will be on your pass, so use your real name.</p>
              <div className="seller-badge">
                <span className="dot" />
                <span>
                  Code <code>{code}</code> is valid · sold by <strong>{seller}</strong>
                </span>
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="field">
                <label htmlFor="fullName">Full name</label>
                <input id="fullName" className="input" value={form.fullName} onChange={set('fullName')} autoComplete="name" placeholder="Adaeze Okafor" required autoFocus />
              </div>
              <div className="field">
                <label htmlFor="email">Email <span className="hint">(we send your pass here)</span></label>
                <input id="email" className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@email.com" required />
              </div>
              <div className="row-2">
                <div className="field">
                  <label htmlFor="phone">Phone (WhatsApp)</label>
                  <input id="phone" className="input" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="0803 123 4567" required />
                </div>
                <div className="field">
                  <label htmlFor="ig">Instagram <span className="hint">(optional)</span></label>
                  <input id="ig" className="input" value={form.instagram} onChange={set('instagram')} placeholder="@handle" autoCapitalize="off" />
                </div>
              </div>
              <div className="field">
                <label>Your session</label>
                <div className="choice-group">
                  {Object.values(SESSIONS).map((s) => (
                    <label className="choice" key={s.key}>
                      <input type="radio" name="session" value={s.key} checked={form.session === s.key} onChange={set('session')} />
                      <div>
                        <strong>{s.label}</strong>
                        <span>{s.time}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <button className="btn btn-gold btn-lg btn-block" disabled={busy}>
                {busy ? 'Creating your pass…' : 'Get my pass'}
              </button>
              <p className="panel-foot">
                Wrong code?{' '}
                <button type="button" className="linkish" onClick={() => { setMode('code'); setError(''); }}>
                  Go back
                </button>
              </p>
            </form>
          )}

          {mode === 'find' && (
            <form onSubmit={findPass}>
              <p className="eyebrow">Already registered</p>
              <h1>Find my pass</h1>
              <p className="sub">Enter the code you registered with and the phone number you used.</p>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="field">
                <label htmlFor="fcode">Ticket code</label>
                <input id="fcode" className="input code-input" placeholder="SQD-XXXXX" value={code} onChange={(e) => setCode(formatCode(e.target.value))} autoComplete="off" required />
              </div>
              <div className="field">
                <label htmlFor="fphone">Phone number</label>
                <input id="fphone" className="input" type="tel" value={findPhone} onChange={(e) => setFindPhone(e.target.value)} placeholder="0803 123 4567" required />
              </div>
              <button className="btn btn-dark btn-lg btn-block" disabled={busy}>
                {busy ? 'Looking…' : 'Find my pass'}
              </button>
              <p className="panel-foot">
                New here?{' '}
                <button type="button" className="linkish" onClick={() => { setMode('code'); setError(''); }}>
                  Register a code
                </button>
              </p>
            </form>
          )}
        </div>
      </main>
      <p className="center micro" style={{ color: 'rgba(255,255,255,.5)', paddingBottom: 24 }}>
        Need help? Call {EVENT.phones[0]}
      </p>
    </div>
  );
}
