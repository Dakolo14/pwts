'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Logo from '@/components/Logo';
import { CheckIcon, CopyIcon, WhatsAppIcon } from '@/components/Icons';
import { api } from '@/lib/api';
import { EVENT, SESSIONS } from '@/lib/event';

const fmt = (iso) =>
  iso
    ? new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`).toLocaleString('en-NG', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

const LIVE_MS = 5000;

const waNumber = (phone) => phone.replace(/\D/g, '');

// Clipboard that also works over plain http (e.g. phones on the same Wi-Fi via an IP address).
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

function useToast() {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), 2400);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg, setMsg];
}

export default function AdminApp() {
  const [state, setState] = useState('loading'); // loading | login | ready | error
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useToast();

  const latest = useRef(0); // number of the newest load; older replies are ignored
  const loading = useRef(0);
  const saving = useRef(0); // gender picks still being saved

  const load = useCallback(async ({ quiet = false } = {}) => {
    const mine = ++latest.current;
    const stale = () => mine !== latest.current || saving.current > 0;
    loading.current++;
    try {
      const d = await api('/api/admin/data');
      if (stale()) return;
      setData(d);
      setState('ready');
    } catch (e) {
      if (stale()) return;
      if (e.status === 401) return setState('login');
      if (quiet) return; // background refresh: the next one will try again
      // First load failed: show an error screen. Later refreshes: keep the dashboard, show a toast.
      setLoadError(e.message || 'Could not load the dashboard.');
      setState((s) => (s === 'ready' ? s : 'error'));
      setToast(e.message);
    } finally {
      loading.current--;
    }
  }, [setToast]);

  useEffect(() => {
    load();
  }, [load]);

  // Keep the dashboard live: refresh while the page is on screen, and as soon as it comes back.
  useEffect(() => {
    if (state !== 'ready') return;
    const refresh = () => {
      if (!document.hidden && !loading.current && !saving.current) load({ quiet: true });
    };
    const t = setInterval(refresh, LIVE_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [state, load]);

  // Shows the pick straight away, then saves it. Totals reload once every pick is saved.
  const setGender = useCallback(async (code, gender) => {
    saving.current++;
    setData((d) => ({ ...d, codes: d.codes.map((c) => (c.code === code ? { ...c, gender } : c)) }));
    try {
      await api(`/api/admin/codes/${code}`, { method: 'PATCH', body: { gender } });
    } catch (e) {
      setToast(e.message);
    } finally {
      saving.current--;
    }
    if (!saving.current) load();
  }, [load, setToast]);

  if (state === 'loading') return <div className="login-shell" />;
  if (state === 'login') return <Login onDone={load} />;
  if (state === 'error')
    return (
      <div className="login-shell">
        <div className="panel center">
          <h1>Can&apos;t load</h1>
          <p className="sub">{loadError} Check your connection and try again.</p>
          <button className="btn btn-dark" onClick={() => { setState('loading'); load(); }}>Try again</button>
        </div>
      </div>
    );

  const owner = data.admin.role === 'owner';
  const tabs = [
    ['overview', 'Overview'],
    ['codes', owner ? 'Admins & codes' : 'My codes'],
    ['guests', 'Guests'],
    ['door', 'Door check-in'],
    ...(owner ? [['announce', 'Announcements']] : []),
  ];

  async function logout() {
    await api('/api/admin/login', { method: 'DELETE' });
    latest.current++; // ignore any refresh still on its way
    setState('login');
    setData(null);
  }

  const ctx = { data, owner, reload: load, toast: setToast, setTab, setGender };

  return (
    <div className="admin">
      <header className="admin-top">
        <div className="admin-top-row">
          <Logo />
          <div className="admin-who">
            <span>
              Signed in as <strong>{owner ? 'Owner' : data.admin.sellerName}</strong>
            </span>
            <button className="btn btn-ghost-light btn-sm" onClick={logout}>Log out</button>
          </div>
        </div>
        <nav className="tabs" role="tablist">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main className="admin-main">
        {tab === 'overview' && <Overview {...ctx} />}
        {tab === 'codes' && <Codes {...ctx} />}
        {tab === 'guests' && <Guests {...ctx} />}
        {tab === 'door' && <Door {...ctx} />}
        {tab === 'announce' && owner && <Announce {...ctx} />}
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

/* ─────────────── Login ─────────────── */
function Login({ onDone }) {
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/login', { method: 'POST', body: { secret } });
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <div className="login-shell">
      <form className="panel" onSubmit={submit}>
        <div style={{ marginBottom: 26 }}><Logo dark /></div>
        <h1>Admin</h1>
        <p className="sub">Ticket admins: enter your 6-digit PIN. Owner: enter the owner password.</p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="secret">PIN or password</label>
          <input id="secret" className="input" type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoFocus autoComplete="current-password" required />
        </div>
        <button className="btn btn-dark btn-lg btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}

/* ─────────────── Gender ─────────────── */
// Revoked guests aren't coming, so they aren't counted.
function countGender(codes) {
  const live = codes.filter((c) => !c.revokedAt);
  return {
    male: live.filter((c) => c.gender === 'male').length,
    female: live.filter((c) => c.gender === 'female').length,
    toPick: live.filter((c) => c.passId && !c.gender).length,
  };
}

function GenderPick({ code, gender, who, setGender }) {
  return (
    <div className="gender-pick" role="group" aria-label={`Gender for ${who}`}>
      {[['male', 'Male'], ['female', 'Female']].map(([k, label]) => (
        <button key={k} type="button" aria-pressed={gender === k} title={gender === k ? 'Tap again to clear' : undefined} onClick={() => setGender(code, gender === k ? null : k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function GenderBox({ data, owner, setTab }) {
  const all = countGender(data.codes);
  return (
    <section className="box">
      <div className="box-head">
        <div>
          <h2>Gender</h2>
          <p>
            {owner ? 'Picked by each admin for the people they sold to. Updates by itself.' : 'Pick male or female for each person you sold to.'}
            {all.toPick > 0 && ` ${all.toPick} registered ${all.toPick === 1 ? 'guest' : 'guests'} still to pick.`}
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setTab('codes')}>Pick gender →</button>
      </div>
      <div className="gender-totals">
        <div><span>Male</span><strong>{all.male}</strong></div>
        <div><span>Female</span><strong>{all.female}</strong></div>
      </div>
      {owner && (
        <div className="table-wrap" style={{ marginTop: 14 }}>
          <table>
            <thead><tr><th>Admin</th><th>Male</th><th>Female</th><th>Still to pick</th></tr></thead>
            <tbody>
              {data.sellers.map((s) => {
                const n = countGender(data.codes.filter((c) => c.sellerId === s.id));
                return (
                  <tr key={s.id}><td><strong>{s.name}</strong></td><td>{n.male}</td><td>{n.female}</td><td>{n.toPick}</td></tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ─────────────── Overview ─────────────── */
function Overview({ data, owner, setTab }) {
  const { codes, guests, sellers, pushCount } = data;
  const used = codes.filter((c) => c.passId).length;
  const checkedIn = guests.filter((g) => g.checkedInAt).length;
  const revoked = guests.filter((g) => g.revokedAt).length;
  const extended = guests.filter((g) => g.session === 'extended').length;

  return (
    <>
      <div className="stats">
        <div className="stat stat-dark"><strong>{used}<small style={{ fontSize: 18, opacity: 0.5 }}> / {codes.length}</small></strong><span>Codes registered{revoked ? ` · ${revoked} revoked` : ''}</span></div>
        <div className="stat stat-gold"><strong>{codes.length - used}</strong><span>Codes waiting</span></div>
        <div className="stat"><strong>{checkedIn}</strong><span>Checked in</span></div>
        <div className="stat"><strong>{owner ? pushCount : extended}</strong><span>{owner ? 'Notification subscribers' : 'Pre-After access'}</span></div>
      </div>

      <GenderBox data={data} owner={owner} setTab={setTab} />

      <section className="box">
        <div className="box-head">
          <div>
            <h2>{owner ? 'Registration by admin' : 'Your progress'}</h2>
            <p>How many of each admin&apos;s buyers have registered their code.</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setTab('codes')}>See codes →</button>
        </div>
        <div className="seller-rows">
          {sellers.map((s) => {
            const mine = codes.filter((c) => c.sellerId === s.id);
            const done = mine.filter((c) => c.passId).length;
            const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
            return (
              <div className="seller-row" key={s.id}>
                <strong>{s.name}</strong>
                <div className="bar" aria-label={`${pct}%`}><span style={{ width: `${pct}%` }} /></div>
                <span className="mono" style={{ textAlign: 'right' }}>{done}/{mine.length}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="box">
        <div className="box-head">
          <h2>Latest registrations</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => setTab('guests')}>All guests →</button>
        </div>
        {guests.length === 0 ? (
          <p className="empty">No one has registered yet. Share your codes!</p>
        ) : (
          <div className="table-wrap">
            <table>
              <tbody>
                {guests.slice(0, 6).map((g) => (
                  <tr key={g.passId}>
                    <td><strong>{g.fullName}</strong>{g.revokedAt && <> <span className="pill pill-out">Revoked</span></>}</td>
                    <td>{SESSIONS[g.session]?.label}</td>
                    <td>{g.seller}</td>
                    <td style={{ color: 'var(--muted)' }}>{fmt(g.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

/* ─────────────── Codes ─────────────── */
// No emojis in WhatsApp messages: WhatsApp Web/desktop can turn them into "�" when opened from a link.
function shareText(code, origin) {
  return `Hey! Here's your ticket code for Party With The Squad (All White Party, Beach House Ilashe, Dec 28):\n\n*${code}*\n\nRegister here to get your pass: ${origin}/register?code=${code}\n\nOne code per person. See you on the island!`;
}

function loginText(s, free, origin) {
  return `Hi ${s.name}! Your PWTS admin access:\n\nLogin: ${origin}/admin\nYour PIN: ${s.pin}\n\nYou have ${free.length} ticket codes. Send ONE code to each person who paid you (use the WhatsApp button next to each code in the dashboard, it sends the register link too).\n\nYour unused codes:\n${free.map((c) => c.code).join('\n')}`;
}

function Codes({ data, owner, reload, toast, setGender }) {
  const [origin, setOrigin] = useState('');
  const [newName, setNewName] = useState('');
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(''), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  useEffect(() => setOrigin(window.location.origin), []);

  const copy = async (text, label = 'Copied') => {
    const ok = await copyText(text);
    toast(ok ? label : 'Copy failed. Long-press to copy instead.');
    return ok;
  };

  async function rename(s) {
    const name = prompt('Admin name', s.name);
    if (name === null) return;
    const phone = prompt('Admin phone (optional)', s.phone || '');
    if (phone === null) return;
    await api(`/api/admin/sellers/${s.id}`, { method: 'PATCH', body: { name, phone } });
    toast('Saved');
    reload();
  }
  async function resetPin(s) {
    if (!confirm(`Give ${s.name} a new PIN? Their old PIN stops working.`)) return;
    const r = await api(`/api/admin/sellers/${s.id}`, { method: 'PATCH', body: { resetPin: true } });
    toast(`New PIN: ${r.pin}`);
    reload();
  }
  async function addCodes(s) {
    const n = prompt(`How many new codes for ${s.name}?`, '5');
    if (!n) return;
    await api(`/api/admin/sellers/${s.id}/codes`, { method: 'POST', body: { count: Number(n) } });
    toast(`${n} codes added`);
    reload();
  }
  async function trimCodes(s, mine) {
    const used = mine.filter((c) => c.passId).length;
    const n = prompt(`${s.name} has ${mine.length} codes (${used} registered). Keep how many in total? Unused codes above that are deleted.`, String(mine.length));
    if (n === null || n.trim() === '') return;
    const keep = Number(n);
    if (!Number.isInteger(keep) || keep < 0) return toast('Type a whole number.');
    try {
      const r = await api(`/api/admin/sellers/${s.id}/codes`, { method: 'DELETE', body: { keep } });
      toast(r.removed ? `${r.removed} unused codes deleted · ${r.total} left` : `Nothing to delete · ${r.total} codes`);
      reload();
    } catch (err) {
      toast(err.message);
    }
  }
  async function moveCode(c, from, toId) {
    const to = data.sellers.find((x) => String(x.id) === toId);
    if (!to || !confirm(`Move ${c.code}${c.guest ? ` (${c.guest})` : ''} from ${from.name} to ${to.name}?${c.guest ? ' Their pass stays the same.' : ''}`)) return;
    try {
      await api(`/api/admin/codes/${c.code}`, { method: 'PATCH', body: { sellerId: to.id } });
      toast(`${c.guest || c.code} moved to ${to.name}`);
      reload();
    } catch (err) {
      toast(err.message);
    }
  }
  async function removeSeller(s) {
    if (!confirm(`Remove ${s.name} as an admin? Their PIN stops working and all their unused codes are deleted.`)) return;
    try {
      await api(`/api/admin/sellers/${s.id}`, { method: 'DELETE' });
      toast(`${s.name} removed`);
      reload();
    } catch (err) {
      toast(err.message);
    }
  }
  async function addSeller(e) {
    e.preventDefault();
    const r = await api('/api/admin/sellers', { method: 'POST', body: { name: newName, count: 10 } });
    setNewName('');
    toast(`Admin added · PIN ${r.pin}`);
    reload();
  }

  return (
    <>
      {!owner && (
        <section className="box">
          <div className="box-head">
            <div>
              <h2>How to use your codes</h2>
              <p>Send one code to each person who paid you. Tap the green WhatsApp button to send it with the register link, or the copy button to paste it anywhere. Then pick Male or Female on the code for the person you sold it to.</p>
            </div>
          </div>
        </section>
      )}

      {data.sellers.map((s) => {
        const mine = data.codes.filter((c) => c.sellerId === s.id);
        const free = mine.filter((c) => !c.passId);
        return (
          <section className="box" key={s.id}>
            <div className="seller-card-head">
              <div>
                <h3>{s.name}</h3>
                <div className="meta">
                  {mine.length - free.length}/{mine.length} registered
                  {owner && <> · PIN <span className="mono">{s.pin}</span></>}
                  {s.phone && <> · {s.phone}</>}
                </div>
              </div>
              <div className="actions">
                <button className="btn btn-ghost btn-sm" onClick={() => copy(free.map((c) => c.code).join('\n'), `${free.length} unused codes copied`)} disabled={!free.length}>
                  Copy unused
                </button>
                {owner && (
                  <>
                    <a className="btn btn-gold btn-sm" href={`https://wa.me/${s.phone ? waNumber(s.phone) : ''}?text=${encodeURIComponent(loginText(s, free, origin))}`} target="_blank" rel="noreferrer">
                      Send login on WhatsApp
                    </a>
                    <button className="btn btn-ghost btn-sm" onClick={() => copy(loginText(s, free, origin), 'Login + codes copied')}>Copy login</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => addCodes(s)}>+ Codes</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => rename(s)}>Edit</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => trimCodes(s, mine)}>Trim codes</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => resetPin(s)}>Reset PIN</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => removeSeller(s)}>Remove</button>
                  </>
                )}
              </div>
            </div>
            <div className="code-grid">
              {mine.map((c) => (
                <div className={`code-tile ${c.passId ? 'used' : ''}`} key={c.code}>
                  <div>
                    <span className="c">{c.code}</span>
                    <span className="g">{c.passId ? (c.revokedAt ? `✕ Revoked · ${c.guest}` : `✓ ${c.guest}`) : 'Not registered'}</span>
                  </div>
                  {!c.passId && (
                    <div className="tile-actions">
                      <button
                        className={`icon-btn ${copied === c.code ? 'is-done' : ''}`}
                        title="Copy message with link"
                        aria-label={`Copy message for ${c.code}`}
                        onClick={async () => {
                          if (await copy(shareText(c.code, origin), 'Message copied')) setCopied(c.code);
                        }}
                      >
                        {copied === c.code ? <CheckIcon /> : <CopyIcon />}
                      </button>
                      <a className="icon-btn icon-btn-wa" title="Send on WhatsApp" aria-label={`Send ${c.code} on WhatsApp`} href={`https://wa.me/?text=${encodeURIComponent(shareText(c.code, origin))}`} target="_blank" rel="noreferrer"><WhatsAppIcon /></a>
                    </div>
                  )}
                  {!c.revokedAt && <GenderPick code={c.code} gender={c.gender} who={c.guest || c.code} setGender={setGender} />}
                  {owner && data.sellers.length > 1 && (
                    <select className="move-code" aria-label={`Move ${c.guest || c.code} to another admin`} value="" onChange={(e) => moveCode(c, s, e.target.value)}>
                      <option value="">Move to…</option>
                      {data.sellers.filter((x) => x.id !== s.id).map((x) => (
                        <option key={x.id} value={String(x.id)}>{x.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {owner && (
        <section className="box">
          <div className="box-head">
            <div>
              <h2>Add another admin</h2>
              <p>They get a PIN to log in and 10 fresh codes.</p>
            </div>
          </div>
          <form className="toolbar" onSubmit={addSeller}>
            <input className="input" placeholder="Admin name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
            <button className="btn btn-dark btn-sm">Add admin</button>
          </form>
        </section>
      )}
    </>
  );
}

/* ─────────────── Guests ─────────────── */
function Guests({ data, owner, reload, toast, setGender }) {
  const [q, setQ] = useState('');
  const [seller, setSeller] = useState('all');
  const [revoking, setRevoking] = useState(null);
  const genders = useMemo(() => new Map(data.codes.map((c) => [c.code, c.gender])), [data.codes]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.guests.filter(
      (g) =>
        (seller === 'all' || String(g.sellerId) === seller) &&
        (!s || [g.fullName, g.phone, g.code, g.passId, g.email, g.instagram].some((v) => v && v.toLowerCase().includes(s)))
    );
  }, [data.guests, q, seller]);

  async function toggle(g) {
    await api(`/api/admin/guests/${g.passId}`, { method: 'PATCH', body: { checkedIn: !g.checkedInAt } });
    toast(g.checkedInAt ? 'Check-in undone' : `${g.fullName} checked in`);
    reload();
  }
  async function remove(g) {
    if (!confirm(`Delete ${g.fullName}'s registration? Their code ${g.code} becomes free to use again.`)) return;
    await api(`/api/admin/guests/${g.passId}`, { method: 'DELETE' });
    toast('Registration removed, code freed');
    reload();
  }
  async function restore(g) {
    if (!confirm(`Restore ${g.fullName}'s pass? It works again at the gate. No email is sent.`)) return;
    try {
      await api(`/api/admin/guests/${g.passId}/revoke`, { method: 'DELETE' });
      toast('Pass restored');
      reload();
    } catch (e) {
      toast(e.message);
    }
  }
  const copyPhones = async () => {
    await copyText(list.map((g) => g.phone).join('\n'));
    toast(`${list.length} numbers copied`);
  };
  async function resend(g) {
    try {
      const r = await api(`/api/admin/guests/${g.passId}/email`, { method: 'POST' });
      toast(r.mode === 'smtp' ? `Email sent to ${g.email}` : 'Not sent: email not set up yet');
    } catch (e) {
      toast(e.message);
    }
  }

  return (
    <section className="box">
      <div className="box-head">
        <div>
          <h2>Guests ({list.length})</h2>
          <p>Everyone who has registered a code.</p>
        </div>
        <div className="toolbar">
          <input className="input" placeholder="Search name, phone, code…" value={q} onChange={(e) => setQ(e.target.value)} />
          {owner && (
            <select className="input" value={seller} onChange={(e) => setSeller(e.target.value)}>
              <option value="all">All admins</option>
              {data.sellers.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.name}</option>
              ))}
            </select>
          )}
          <button className="btn btn-ghost btn-sm" onClick={copyPhones} disabled={!list.length}>Copy phones</button>
          <a className="btn btn-dark btn-sm" href="/api/admin/export">Export CSV</a>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="empty">No guests match.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Gender</th>
                <th>Phone</th>
                <th>Session</th>
                <th>Code</th>
                {owner && <th>Sold by</th>}
                <th>Registered</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((g) => (
                <tr key={g.passId}>
                  <td>
                    <strong>{g.fullName}</strong>
                    {(g.instagram || g.email) && (
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {g.instagram && `@${g.instagram}`} {g.email}
                      </div>
                    )}
                  </td>
                  <td>{!g.revokedAt && <GenderPick code={g.code} gender={genders.get(g.code)} who={g.fullName} setGender={setGender} />}</td>
                  <td className="mono">
                    <a href={`https://wa.me/${waNumber(g.phone)}`} target="_blank" rel="noreferrer">{g.phone}</a>
                  </td>
                  <td><span className={`pill ${g.session === 'extended' ? 'pill-gold' : ''}`}>{SESSIONS[g.session]?.label}</span></td>
                  <td className="mono">{g.code}</td>
                  {owner && <td>{g.seller}</td>}
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>{fmt(g.createdAt)}</td>
                  <td>
                    {g.revokedAt ? (
                      <span className="pill pill-out" title={g.revokeReason}>Revoked · {fmt(g.revokedAt)}</span>
                    ) : g.checkedInAt ? (
                      <span className="pill pill-in">In · {fmt(g.checkedInAt)}</span>
                    ) : (
                      <span className="pill">Registered</span>
                    )}
                    {g.revokedAt && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, maxWidth: 260, whiteSpace: 'normal' }}>{g.revokeReason}</div>}
                    {g.push ? <span title="Notifications on" style={{ marginLeft: 6 }}>🔔</span> : null}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {!g.revokedAt && (
                      <>
                        <button className="btn btn-ghost btn-sm" onClick={() => toggle(g)}>{g.checkedInAt ? 'Undo' : 'Check in'}</button>{' '}
                        {g.email && <button className="btn btn-ghost btn-sm" onClick={() => resend(g)}>Resend email</button>}{' '}
                        <button className="btn btn-danger btn-sm" onClick={() => setRevoking(g)}>Revoke</button>{' '}
                      </>
                    )}
                    {g.revokedAt && owner && <><button className="btn btn-ghost btn-sm" onClick={() => restore(g)}>Restore</button>{' '}</>}
                    {owner && <button className="btn btn-danger btn-sm" onClick={() => remove(g)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {revoking && (
        <RevokeDialog
          guest={revoking}
          onClose={() => setRevoking(null)}
          onDone={(msg) => {
            setRevoking(null);
            toast(msg);
            reload();
          }}
        />
      )}
    </section>
  );
}

function RevokeDialog({ guest, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState(Boolean(guest.email));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api(`/api/admin/guests/${guest.passId}/revoke`, { method: 'POST', body: { reason, notify } });
      const mail =
        r.email === 'smtp' ? ` · emailed ${guest.email}` :
        r.email === 'failed' ? ' · email failed to send' :
        r.email === 'none' ? '' :
        r.email === 'outbox' ? ' · email saved to data/outbox (email not set up)' : ' · email not set up, not sent';
      onDone(`${guest.fullName}'s pass revoked${mail}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="dialog-backdrop" onClick={() => !busy && onClose()}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="revoke-title" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
        <h2 id="revoke-title">Revoke {guest.fullName}&apos;s pass?</h2>
        <p className="sub">
          Pass <span className="mono">{guest.passId}</span> · code <span className="mono">{guest.code}</span>. Their pass stops working at the boat point and the gate. The code stays used.
        </p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="revoke-reason">Reason (the guest sees this)</label>
          <textarea
            id="revoke-reason"
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="This code was sent to you twice by mistake, so this second registration has been cancelled. Your other pass still works."
            maxLength={1000}
            minLength={5}
            required
            autoFocus
          />
        </div>
        <label className="choice" style={{ marginBottom: 18 }}>
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} disabled={!guest.email} />
          <div>
            <strong>Email the reason to the guest</strong>
            <span>{guest.email || 'This guest has no email'}</span>
          </div>
        </label>
        <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn btn-danger-solid btn-sm" disabled={busy || reason.trim().length < 5}>{busy ? 'Revoking…' : 'Revoke pass'}</button>
        </div>
      </form>
    </div>
  );
}

/* ─────────────── Door check-in ─────────────── */
function Door({ reload, toast }) {
  const [id, setId] = useState('');
  const [guest, setGuest] = useState(null);
  const [error, setError] = useState('');

  async function lookup(e) {
    e?.preventDefault();
    setError('');
    setGuest(null);
    try {
      const r = await api(`/api/admin/guests/${encodeURIComponent(id.trim())}`);
      setGuest(r.guest);
    } catch (err) {
      setError(err.message);
    }
  }
  async function checkIn() {
    let r;
    try {
      r = await api(`/api/admin/guests/${guest.passId}`, { method: 'PATCH', body: { checkedIn: true } });
    } catch (err) {
      return setError(err.message);
    }
    setGuest({ ...guest, checkedInAt: r.checkedInAt, just: true });
    toast(`${guest.fullName} is in 🎉`);
    reload();
  }

  return (
    <section className="box" style={{ maxWidth: 640 }}>
      <div className="box-head">
        <div>
          <h2>Door check-in</h2>
          <p>Type the Pass ID from the guest&apos;s pass (under the QR code). Works for every guest, not just yours.</p>
        </div>
      </div>
      <form className="toolbar" onSubmit={lookup}>
        <input className="input mono" style={{ flex: 1, textTransform: 'uppercase', letterSpacing: '.1em' }} placeholder="PASS ID" value={id} onChange={(e) => setId(e.target.value)} autoFocus />
        <button className="btn btn-dark btn-sm">Look up</button>
      </form>
      {error && <div className="form-error" style={{ marginTop: 16 }}>{error}</div>}
      {guest && (
        <div className={`check-result ${guest.revokedAt ? 'bad' : guest.checkedInAt ? (guest.just ? 'ok' : 'warn') : ''}`}>
          <div>
            <strong>{guest.fullName}</strong>
            <span style={{ fontSize: 14 }}>{guest.sessionLabel} · sold by {guest.seller}</span>
            {guest.revokedAt && <div style={{ fontSize: 13, marginTop: 4 }}>⛔ Pass revoked {fmt(guest.revokedAt)}: {guest.revokeReason}</div>}
            {guest.checkedInAt && !guest.just && <div style={{ fontSize: 13, marginTop: 4 }}>⚠️ Already checked in at {fmt(guest.checkedInAt)}</div>}
          </div>
          {guest.revokedAt ? (
            <span className="pill pill-out">Do not admit</span>
          ) : !guest.checkedInAt ? (
            <button className="btn btn-gold" onClick={checkIn}>Check in</button>
          ) : (
            <span className="pill pill-in">✓ Checked in</span>
          )}
        </div>
      )}
    </section>
  );
}

/* ─────────────── Announcements ─────────────── */
function Announce({ data, reload, toast }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [push, setPush] = useState(true);
  const [email, setEmail] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testTo, setTestTo] = useState('');
  const [boatTo, setBoatTo] = useState('');
  const boatGuests = useMemo(() => data.guests.filter((g) => !g.revokedAt).sort((a, b) => a.fullName.localeCompare(b.fullName)), [data.guests]);
  const [boatAs, setBoatAs] = useState('');
  const testAs = boatGuests.some((g) => g.passId === boatAs) ? boatAs : boatGuests[0]?.passId || '';

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api('/api/admin/announcements', { method: 'POST', body: { title, body, push, email } });
      setTitle('');
      setBody('');
      const bits = ['Posted'];
      if (r.push) bits.push(`pushed to ${r.push.sent}${r.push.failed ? ` (${r.push.failed} failed)` : ''}`);
      if (r.email) bits.push(`emailed ${r.email.sent}${r.email.failed ? ` (${r.email.failed} failed)` : ''}`);
      toast(bits.join(' · '));
      reload();
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function sendBoat(body) {
    setBusy(true);
    try {
      if (body.to) {
        const r = await api('/api/admin/email/boat', { method: 'POST', body });
        toast(r.mode === 'smtp' ? `Test sent to ${body.to}` : 'Not sent: email not connected yet');
      } else {
        // Goes out in small groups; the counts on screen move after each one.
        let sent = 0, failed = 0, after = 0;
        while (after !== null) {
          const r = await api('/api/admin/email/boat', { method: 'POST', body: { all: true, after } });
          sent += r.sent;
          failed += r.failed;
          after = r.next;
          reload();
        }
        toast(`Boat email sent to ${sent}${failed ? ` · ${failed} failed, press send again to retry` : ''}`);
      }
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }
  const boatLeft = data.boatEmailLeft;
  const sendBoatAll = () => {
    if (confirm(`Send the boat email to ${boatLeft} guest${boatLeft === 1 ? '' : 's'} now? This can't be undone. Keep this page open until it finishes.`)) sendBoat({ all: true });
  };
  async function sendTest(e) {
    e.preventDefault();
    try {
      const r = await api('/api/admin/email/test', { method: 'POST', body: { to: testTo } });
      toast(r.mode === 'smtp' ? `Test sent to ${testTo}` : 'Not sent: email not connected yet');
    } catch (err) {
      toast(err.message);
    }
  }
  async function remove(a) {
    if (!confirm('Delete this announcement?')) return;
    await api(`/api/admin/announcements/${a.id}`, { method: 'DELETE' });
    reload();
  }
  const allPhones = async () => {
    const active = data.guests.filter((g) => !g.revokedAt);
    await copyText(active.map((g) => g.phone).join('\n'));
    toast(`${active.length} numbers copied for broadcast`);
  };

  return (
    <>
      <section className="box">
        <div className="box-head">
          <div>
            <h2>Send an update</h2>
            <p>
              Shows on every guest&apos;s pass page. With push on, it also pops up on the {data.pushCount} phone{data.pushCount === 1 ? '' : 's'} that turned on notifications.
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={allPhones}>Copy all phones (for WhatsApp broadcast)</button>
        </div>
        <form onSubmit={send}>
          <div className="field">
            <label htmlFor="t">Title</label>
            <input id="t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Boat point confirmed 🚤" maxLength={80} required />
          </div>
          <div className="field">
            <label htmlFor="b">Message</label>
            <textarea id="b" className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Boats leave from … at 1:30PM sharp. Bring your pass." maxLength={1000} required />
          </div>
          <label className="choice" style={{ marginBottom: 16 }}>
            <input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} />
            <div>
              <strong>Send as push notification</strong>
              <span>Goes to {data.pushCount} subscribed phone{data.pushCount === 1 ? '' : 's'}</span>
            </div>
          </label>
          <label className="choice" style={{ marginBottom: 16 }}>
            <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} />
            <div>
              <strong>Also email every guest</strong>
              <span>
                {data.emailCount} guest{data.emailCount === 1 ? '' : 's'} with email
                {!data.mail?.configured && ' · email not connected yet'}
              </span>
            </div>
          </label>
          <button className="btn btn-dark" disabled={busy}>{busy ? 'Sending…' : 'Post update'}</button>
        </form>
      </section>

      <section className="box">
        <div className="box-head">
          <div>
            <h2>Boat email</h2>
            <p>Boat time, pick-up and what to bring. Each guest gets it once: {data.emailCount - boatLeft} sent, {boatLeft} still to send.</p>
          </div>
          <a className="btn btn-ghost btn-sm" href="/api/admin/email/preview?type=boat" target="_blank" rel="noreferrer">Preview</a>
        </div>
        <form className="toolbar" onSubmit={(e) => { e.preventDefault(); sendBoat({ to: boatTo, as: testAs }); }}>
          <input className="input" type="email" aria-label="Email for the test" placeholder="your@email.com" value={boatTo} onChange={(e) => setBoatTo(e.target.value)} required />
          <select className="input" aria-label="Guest to show in the test" value={testAs} onChange={(e) => setBoatAs(e.target.value)}>
            {boatGuests.map((g) => (
              <option key={g.passId} value={g.passId}>As {g.fullName}</option>
            ))}
          </select>
          <button className="btn btn-ghost btn-sm" disabled={busy || !testAs}>Send me a test</button>
          <button type="button" className="btn btn-dark btn-sm" onClick={sendBoatAll} disabled={busy || !boatLeft}>{busy ? 'Sending…' : `Send to ${boatLeft} guest${boatLeft === 1 ? '' : 's'}`}</button>
        </form>
      </section>

      <section className="box">
        <div className="box-head">
          <div>
            <h2>Emails</h2>
            <p>
              Guests get a confirmation email with their pass as soon as they register, plus any update you send with &quot;Also email&quot;.
            </p>
          </div>
          <span className={`pill ${data.mail?.configured ? 'pill-in' : 'pill-gold'}`}>
            {data.mail?.configured ? `Connected · ${data.mail.host}` : 'Not connected'}
          </span>
        </div>
        {!data.mail?.configured && (
          <p className="micro" style={{ marginTop: 0 }}>
            Emails are not being sent yet. Add the SMTP settings (see <code>.env.example</code>) in Vercel or <code>.env.local</code> to send for real.
          </p>
        )}
        <div className="toolbar" style={{ marginBottom: 14 }}>
          <a className="btn btn-ghost btn-sm" href="/api/admin/email/preview?type=confirm" target="_blank" rel="noreferrer">Preview confirmation email</a>
          <a className="btn btn-ghost btn-sm" href="/api/admin/email/preview?type=announce" target="_blank" rel="noreferrer">Preview update email</a>
          <a className="btn btn-ghost btn-sm" href="/api/admin/email/preview?type=revoke" target="_blank" rel="noreferrer">Preview revoked email</a>
        </div>
        <form className="toolbar" onSubmit={sendTest}>
          <input className="input" type="email" placeholder="your@email.com" value={testTo} onChange={(e) => setTestTo(e.target.value)} required />
          <button className="btn btn-dark btn-sm">Send me a test</button>
        </form>
        {data.mail && <p className="micro">Sending as <strong>{data.mail.from}</strong> · links point to <strong>{data.mail.site}</strong></p>}
      </section>
      <section className="box">
        <div className="box-head"><h2>Posted</h2></div>
        {data.announcements.length === 0 ? (
          <p className="empty">Nothing posted yet.</p>
        ) : (
          data.announcements.map((a) => (
            <div key={a.id} style={{ borderTop: '1px solid var(--line)', padding: '14px 0', display: 'flex', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <strong>{a.title}</strong> {a.pushed ? <span className="pill pill-gold">Pushed</span> : null}
                <p style={{ margin: '4px 0', whiteSpace: 'pre-wrap', color: 'var(--muted)' }}>{a.body}</p>
                <small style={{ color: 'var(--muted)' }}>{fmt(a.createdAt)}</small>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => remove(a)}>Delete</button>
            </div>
          ))
        )}
      </section>
      <p className="micro center">Event: {EVENT.name} · {EVENT.dateLabel} · {EVENT.venue}</p>
    </>
  );
}
