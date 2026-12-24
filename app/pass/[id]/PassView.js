'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Countdown from '@/components/Countdown';
import Logo from '@/components/Logo'; // , { Badge } for the icon stamp (hidden for now)
import { api } from '@/lib/api';
import { EVENT, SESSIONS } from '@/lib/event';

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const fmt = (iso) =>
  new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export default function PassView({ id }) {
  const isNew = useSearchParams().get('new');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [push, setPush] = useState('idle'); // idle | unsupported | on | denied | busy | ios

  const load = useCallback(() => {
    api(`/api/pass/${id}`)
      .then((d) => {
        setData(d);
        localStorage.setItem('squad_pass', id);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setPush(ios && !standalone ? 'ios' : 'unsupported');
      return;
    }
    if (Notification.permission === 'denied') return setPush('denied');
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) return;
      // Save it again for this pass, so "On" always means our server really has it.
      await api('/api/push', { method: 'POST', body: { passId: id, subscription: sub.toJSON() } });
      setPush('on');
    }).catch(() => {});
  }, [id]);

  async function enablePush() {
    setPush('busy');
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return setPush('denied');
      const { publicKey } = await api('/api/push');
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
      await api('/api/push', { method: 'POST', body: { passId: id, subscription: sub.toJSON() } });
      setPush('on');
    } catch (e) {
      console.error(e);
      setPush('idle');
      alert('Could not turn on notifications on this browser. You will still see updates on this page.');
    }
  }

  if (error) {
    return (
      <div className="shell shell-dark">
        <header className="topbar"><Logo /></header>
        <main className="shell-main">
          <div className="panel center">
            <h1>Pass not found</h1>
            <p className="sub">This link doesn&apos;t match any pass. Check the link or find your pass with your code.</p>
            <Link href="/register?find=1" className="btn btn-dark">Find my pass</Link>
          </div>
        </main>
      </div>
    );
  }

  const p = data?.pass;
  const s = p && SESSIONS[p.session];

  return (
    <div className="shell shell-dark">
      <header className="topbar">
        <Logo />
        <Link href="/" className="topbar-link">Event info →</Link>
      </header>
      <main className="shell-main" style={{ alignItems: 'start' }}>
        <div className="pass-wrap">
          {isNew && p && !p.revokedAt && (
            <div className="form-ok" style={{ margin: 0 }}>
              🎉 You&apos;re in, {p.fullName.split(' ')[0]}! Screenshot this pass or bookmark this page.
            </div>
          )}

          <article className="pass" aria-label="Event pass">
            <div className="pass-top">
              <div className="pass-brand">
                <span>{EVENT.subtitle}</span>
                <span>Admit one</span>
              </div>
              {/* Icon stamp hidden for now: <Badge className="pass-sticker" id="pass" /> */}
              <h1 className="pass-title">
                Party with<br />the squad
                <em>All White Party</em>
              </h1>
            </div>
            <div className="pass-perf" />
            <div className="pass-body">
              {!p ? (
                <p className="empty">Loading your pass…</p>
              ) : (
                <>
                  <p className="pass-name">{p.fullName}</p>
                  <dl className="pass-grid">
                    <div><dt>Date</dt><dd>Dec 28</dd></div>
                    <div><dt>Venue</dt><dd>Ilashe Beach House</dd></div>
                    <div><dt>Session</dt><dd>{s?.label}</dd></div>
                    <div><dt>Time</dt><dd>{s?.time}</dd></div>
                    <div><dt>Ticket code</dt><dd className="mono">{p.code}</dd></div>
                    <div><dt>Sold by</dt><dd>{p.seller}</dd></div>
                  </dl>
                  {p.revokedAt ? (
                    <div className="pass-revoked" role="alert">
                      <strong>This pass has been cancelled</strong>
                      {p.revokeReason}
                      <div style={{ marginTop: 8 }}>Think this is a mistake? Call {EVENT.phones[0]}.</div>
                    </div>
                  ) : (
                  <div className="pass-qr">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/pass/${p.passId}/qr`} alt={`QR code for pass ${p.passId}`} />
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Pass ID</div>
                      <div className="pass-id">{p.passId}</div>
                      <span className={`pass-status ${p.checkedInAt ? 'in' : ''}`}>
                        {p.checkedInAt ? '✓ Checked in' : '● Confirmed'}
                      </span>
                    </div>
                  </div>
                  )}
                </>
              )}
            </div>
          </article>

          {!p?.revokedAt && (
          <>
          <div className="card-dark">
            <p style={{ marginBottom: 12 }}>Party starts in</p>
            <Countdown target={EVENT.startsAt} />
          </div>

          <div className="card-dark">
            <div className="notify-row">
              <div>
                <h2>Get updates</h2>
                <p>
                  {push === 'on' && 'Notifications are on. We will ping you with boat point and time.'}
                  {push === 'denied' && 'Notifications are blocked in your browser settings. Check this page for updates.'}
                  {push === 'unsupported' && 'This browser can’t do notifications. Check this page for updates.'}
                  {push === 'ios' && 'On iPhone: tap Share → “Add to Home Screen”, open it from there, then turn on notifications.'}
                  {(push === 'idle' || push === 'busy') && 'Boat point, time and updates, sent straight to your phone.'}
                </p>
              </div>
              {(push === 'idle' || push === 'busy') && (
                <button className="btn btn-gold btn-sm" onClick={enablePush} disabled={push === 'busy'}>
                  {push === 'busy' ? '…' : 'Turn on'}
                </button>
              )}
              {push === 'on' && <span className="pill pill-in">On</span>}
            </div>
          </div>

          <div className="card-dark">
            <h2 style={{ marginBottom: 6 }}>Announcements</h2>
            {!data?.announcements?.length ? (
              <p>No updates yet. Boat point and timing will be posted here.</p>
            ) : (
              data.announcements.map((a) => (
                <div className="ann" key={a.id}>
                  <strong>{a.title}</strong>
                  <p>{a.body}</p>
                  <time>{fmt(a.createdAt)}</time>
                </div>
              ))
            )}
          </div>
          </>
          )}

          <p className="center micro" style={{ color: 'rgba(255,255,255,.5)' }}>
            Questions? Call <a href={`tel:${EVENT.phones[0].replace(/\s/g, '')}`}>{EVENT.phones[0]}</a>
          </p>
        </div>
      </main>
    </div>
  );
}
