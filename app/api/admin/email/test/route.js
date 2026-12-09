import { adminRoute } from '@/lib/admin';
import { confirmationEmail, sendMail } from '@/lib/mail';
import { fail, json, readBody } from '@/lib/util';

// Owner sends themselves a sample confirmation email to check the setup.
export const POST = adminRoute(
  async (req) => {
    const b = await readBody(req);
    const to = String(b?.to || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return fail('Enter a valid email address.');
    try {
      const r = await sendMail({ to, ...confirmationEmail({ fullName: 'Test Guest', session: 'day', code: 'SQD-TEST1', passId: 'TESTPASS01' }) });
      return json({ ok: true, mode: r.mode });
    } catch (e) {
      return fail(`Sending failed: ${e.message}`, 502);
    }
  },
  { ownerOnly: true }
);
