import 'server-only';
import * as webpushModule from 'web-push';
const webpush = webpushModule.default ?? webpushModule;
import { db, getSetting, setSetting } from './db';

async function vapid() {
  let pub = await getSetting('vapid_public');
  let priv = await getSetting('vapid_private');
  if (!pub || !priv) {
    const keys = webpush.generateVAPIDKeys();
    pub = keys.publicKey;
    priv = keys.privateKey;
    await setSetting('vapid_public', pub);
    await setSetting('vapid_private', priv);
  }
  webpush.setVapidDetails(process.env.PUSH_CONTACT || 'mailto:info@partywiththesquad.com', pub, priv);
  return pub;
}

export const publicVapidKey = () => vapid(); // async

export async function pushToAll(payload) {
  await vapid();
  const subs = (await db
    .prepare('SELECT p.endpoint, p.sub_json, r.pass_id AS passId FROM push_subs p JOIN registrations r ON r.id = p.registration_id WHERE r.revoked_at IS NULL')
    .all());
  let sent = 0;
  let failed = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(JSON.parse(s.sub_json), JSON.stringify({ ...payload, url: `/pass/${s.passId}` }), { TTL: 60 * 60 * 24 });
        sent++;
      } catch (err) {
        // 404/410: the guest turned notifications off or removed the app, so drop the sign-up.
        if (err.statusCode === 404 || err.statusCode === 410) {
          (await db.prepare('DELETE FROM push_subs WHERE endpoint = ?').run(s.endpoint));
        } else {
          failed++;
          console.error('[push] failed', new URL(s.endpoint).host, err.statusCode || '', err.body || err.message);
        }
      }
    })
  );
  return { sent, failed, total: subs.length };
}
