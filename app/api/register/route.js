import { after } from 'next/server';
import { db, randomToken } from '@/lib/db';
import { confirmationEmail, sendMail } from '@/lib/mail';
import { SESSIONS } from '@/lib/event';
import { clean, fail, json, normalizeCode, normalizePhone, rateLimited, readBody } from '@/lib/util';

export const maxDuration = 120; // room for the email retries

export async function POST(req) {
  if (await rateLimited('register', 100)) return fail('Too many attempts. Please wait a few minutes.', 429);
  const b = await readBody(req);
  if (!b) return fail('Invalid request.');

  const code = normalizeCode(b.code);
  const fullName = clean(b.fullName, 80);
  const phone = normalizePhone(b.phone);
  const email = clean(b.email, 120).toLowerCase();
  const instagram = clean(b.instagram, 40).replace(/^@+/, '');
  const session = SESSIONS[b.session] ? b.session : null;

  if (!code) return fail('Missing ticket code.');
  if (fullName.length < 3 || !fullName.includes(' ')) return fail('Please enter your full name (first and last).');
  if (!phone) return fail('Please enter a valid phone number, e.g. 0803 123 4567.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email. Your pass and boat details go there.');
  if (!session) return fail('Pick your session.');

  const codeRow = (await db.prepare('SELECT code, seller_id FROM codes WHERE code = ?').get(code));
  if (!codeRow) return fail("That code doesn't exist.", 404);

  const passId = randomToken(10);
  try {
    (await db.prepare(
      `INSERT INTO registrations (pass_id, code, seller_id, full_name, phone, email, instagram, session)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(passId, code, codeRow.seller_id, fullName, phone, email, instagram || null, session));
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return fail('This code has already been used to register.', 409);
    throw e;
  }
  after(async () => {
    // Runs after the guest already has their pass. Retry, in case the mail server is busy.
    for (const wait of [0, 5000, 20000]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      try {
        await sendMail({ to: email, ...confirmationEmail({ fullName, session, code, passId }) });
        return;
      } catch (e) {
        console.error('[mail] confirmation failed', passId, e.message);
      }
    }
  });
  return json({ ok: true, passId });
}
