import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { EVENT, SESSIONS } from './event';

// ───────────────── Config ─────────────────
// Set these in .env.local (see .env.example). Without SMTP settings, emails are
// saved to data/outbox/ as .html files instead of being sent.
const cfg = () => ({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  user: process.env.SMTP_USER,
  pass: process.env.SMTP_PASS,
  from: process.env.MAIL_FROM || process.env.SMTP_USER || 'Party With The Squad <no-reply@localhost>',
  site: (process.env.SITE_URL || 'http://localhost:3100').replace(/\/$/, ''),
});

export const mailStatus = () => {
  const c = cfg();
  return { configured: Boolean(c.host && c.user && c.pass), host: c.host || null, from: c.from, site: c.site };
};

let transporter;
function getTransport() {
  const c = cfg();
  transporter ??= nodemailer.createTransport({
    host: c.host,
    port: c.port,
    secure: c.port === 465,
    auth: { user: c.user, pass: c.pass },
  });
  return transporter;
}

const LOGO_FILE = path.join(process.cwd(), 'public/brand/pwts-light.png');
const OUTBOX = path.join(process.cwd(), 'data/outbox');
// Vercel's servers can't save files, so there the outbox is skipped (just logged).
const CAN_WRITE = !process.env.VERCEL;

/** Sends (or saves to outbox locally). Returns { mode: 'smtp' | 'outbox' | 'skipped', file? } */
export async function sendMail({ to, subject, html, text }) {
  const status = mailStatus();
  if (!status.configured) {
    if (!CAN_WRITE) {
      console.log(`[mail] SMTP not set up. Skipped "${subject}" for ${to}`);
      return { mode: 'skipped' };
    }
    fs.mkdirSync(OUTBOX, { recursive: true });
    const file = path.join(OUTBOX, `${Date.now()}-${to.replace(/[^a-z0-9@.]/gi, '_')}.html`);
    fs.writeFileSync(file, html.replaceAll('cid:pwts-logo', `${status.site}/brand/pwts-light.png`));
    console.log(`[mail] SMTP not set up. Saved "${subject}" for ${to} → ${file}`);
    return { mode: 'outbox', file };
  }
  // Logo is embedded in the email. Use the file when it's on disk, else fetch it from the live site.
  const logo = fs.existsSync(LOGO_FILE) ? LOGO_FILE : `${status.site}/brand/pwts-light.png`;
  await getTransport().sendMail({
    from: status.from,
    to,
    subject,
    html,
    text,
    attachments: [{ filename: 'pwts.png', path: logo, cid: 'pwts-logo' }],
  });
  return { mode: 'smtp' };
}

// ───────────────── Templates ─────────────────
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const INK = '#0E1116';
const GOLD = '#E8B84A';
const CREAM = '#F3EDE1';
const MUTED = '#6B6F76';
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function layout({ preheader, heading, body, cta, logoSrc = 'cid:pwts-logo' }) {
  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px"><tr><td style="background:${GOLD};border-radius:999px">
        <a href="${esc(cta.href)}" style="display:inline-block;padding:15px 30px;font:700 15px ${FONT};color:${INK};text-decoration:none">${esc(cta.label)}</a>
      </td></tr></table>`
    : '';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:${CREAM}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}"><tr><td align="center" style="padding:28px 14px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border-radius:24px;overflow:hidden;background:#FFFFFF">
    <tr><td style="background:${INK};padding:30px 32px 34px">
      <img src="${logoSrc}" width="120" alt="PWTS" style="display:block;width:120px;height:auto;border:0">
      <div style="font:600 11px ${FONT};letter-spacing:3px;text-transform:uppercase;color:${GOLD};margin-top:26px">All White Party · Beach House Ilashe</div>
      <div style="font:900 34px/1.05 ${FONT};color:#FFFFFF;margin-top:8px;text-transform:uppercase;letter-spacing:-0.5px">${esc(heading)}</div>
    </td></tr>
    <tr><td style="padding:30px 32px 34px;font:400 15px/1.6 ${FONT};color:${INK}">
      ${body}
      ${button}
    </td></tr>
    <tr><td style="padding:22px 32px;background:${CREAM};font:400 12px/1.6 ${FONT};color:${MUTED}">
      Questions? Call or WhatsApp ${EVENT.phones.map(esc).join(' · ')}<br>
      You&rsquo;re getting this because you registered a ticket for ${esc(EVENT.name)}.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

const row = (label, value) =>
  `<tr><td style="padding:10px 0;border-bottom:1px solid #EEE;font:400 13px ${FONT};color:${MUTED};width:42%">${esc(label)}</td>
   <td style="padding:10px 0;border-bottom:1px solid #EEE;font:700 14px ${FONT};color:${INK}">${esc(value)}</td></tr>`;

/** reg: { fullName, session, code, passId } */
export function confirmationEmail(reg, opts = {}) {
  const site = mailStatus().site;
  const first = reg.fullName.split(' ')[0];
  const s = SESSIONS[reg.session];
  const passUrl = `${site}/pass/${reg.passId}`;
  const body = `
    <p style="margin:0 0 18px">Your ticket is registered. See you on the island, ${esc(first)}.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
      ${row('Name', reg.fullName)}
      ${row('Session', `${s?.label} · ${s?.time}`)}
      ${row('Date', EVENT.dateLabel)}
      ${row('Venue', EVENT.venue)}
      ${row('Ticket code', reg.code)}
      ${row('Pass ID', reg.passId)}
    </table>
    <p style="margin:22px 0 0">Show your pass (the QR code) at the boat point and at the gate. We&rsquo;ll send the boat point and boarding time before the day.</p>
    <p style="margin:12px 0 0"><strong>Dress code: all white.</strong></p>`;
  return {
    subject: `You're in, ${first} · Party With The Squad, Dec 28`,
    html: layout({ preheader: `Your pass for Dec 28 at ${EVENT.venue}`, heading: `You're in, ${first}.`, body, cta: { label: 'Open my pass', href: passUrl }, ...opts }),
    text: `You're in, ${first}.\n\nName: ${reg.fullName}\nSession: ${s?.label} (${s?.time})\nDate: ${EVENT.dateLabel}\nVenue: ${EVENT.venue}\nTicket code: ${reg.code}\nPass ID: ${reg.passId}\n\nYour pass: ${passUrl}\n\nShow the QR code at the boat point and the gate. Dress code: all white.\nQuestions: ${EVENT.phones.join(' / ')}`,
  };
}

/** a: { title, body }, reg optional (adds a pass link) */
export function announcementEmail(a, reg, opts = {}) {
  const site = mailStatus().site;
  const passUrl = reg ? `${site}/pass/${reg.passId}` : `${site}/register?find=1`;
  const body = `<p style="margin:0;white-space:pre-wrap">${esc(a.body)}</p>`;
  return {
    subject: `${a.title} · Party With The Squad`,
    html: layout({ preheader: a.body.slice(0, 90), heading: a.title, body, cta: { label: 'Open my pass', href: passUrl }, ...opts }),
    text: `${a.title}\n\n${a.body}\n\nYour pass: ${passUrl}`,
  };
}

/** reg: { fullName, code, passId }, reason: the admin's own words */
export function revokedEmail(reg, reason, opts = {}) {
  const first = reg.fullName.split(' ')[0];
  const body = `
    <p style="margin:0 0 18px">Hi ${esc(first)}, your pass for ${esc(EVENT.name)} has been cancelled and can no longer be used at the boat point or the gate.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
      ${row('Name', reg.fullName)}
      ${row('Ticket code', reg.code)}
      ${row('Pass ID', reg.passId)}
    </table>
    <p style="margin:22px 0 6px;font:700 13px ${FONT};letter-spacing:1px;text-transform:uppercase;color:${MUTED}">Reason</p>
    <p style="margin:0;padding:14px 16px;background:${CREAM};border-radius:12px;white-space:pre-wrap">${esc(reason)}</p>
    <p style="margin:22px 0 0">If you think this is a mistake, call or WhatsApp us on one of the numbers below.</p>`;
  return {
    subject: `Your pass has been cancelled · Party With The Squad`,
    html: layout({ preheader: `Your pass ${reg.passId} has been cancelled`, heading: 'Pass cancelled', body, ...opts }),
    text: `Hi ${first}, your pass for ${EVENT.name} has been cancelled and can no longer be used.\n\nName: ${reg.fullName}\nTicket code: ${reg.code}\nPass ID: ${reg.passId}\n\nReason:\n${reason}\n\nIf you think this is a mistake, call or WhatsApp us on ${EVENT.phones.join(' / ')}.`,
  };
}

/** Send to many with light concurrency. Returns counts. */
export async function sendMany(items, concurrency = 4) {
  let sent = 0;
  let failed = 0;
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (queue.length) {
        const m = queue.shift();
        try {
          await sendMail(m);
          sent++;
        } catch (e) {
          failed++;
          console.error('[mail] failed for', m.to, e.message);
        }
      }
    })
  );
  return { sent, failed };
}
