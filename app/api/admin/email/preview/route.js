import { adminRoute } from '@/lib/admin';
import { announcementEmail, boatEmail, confirmationEmail, revokedEmail } from '@/lib/mail';

const sample = { fullName: 'Adaeze Okafor', session: 'extended', code: 'SQD-7KQ4M', passId: 'K7M2QXR9PA' };

// Owner-only HTML preview of the emails guests receive. ?type=confirm|announce|revoke|boat
export const GET = adminRoute(
  async (req) => {
    const type = new URL(req.url).searchParams.get('type');
    const opts = { logoSrc: '/brand/pwts-light.png' };
    const pics = { 'pwts-dark': '/brand/pwts-dark.png', 'boat-hero': '/email/boat-hero.jpg' };
    const mail =
      type === 'boat'
        ? boatEmail(sample, { img: (name) => pics[name] })
        : type === 'revoke'
        ? revokedEmail(sample, 'This code was sent to you twice by mistake and the second registration is a duplicate.', opts)
        : type === 'announce'
        ? announcementEmail({ title: 'Boat point confirmed 🚤', body: 'Boats leave from Lekki Phase 1 jetty at 1:30PM sharp.\nBring your pass and wear white.' }, sample, opts)
        : confirmationEmail(sample, opts);
    return new Response(mail.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  },
  { ownerOnly: true }
);
