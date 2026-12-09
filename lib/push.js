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
  webpush.setVapidDetails(process.env.PUSH_CONTACT || 'mailto:hello@partywiththesquad.local', pub, priv);
  return pub;
}

export const publicVapidKey = () => vapid();  // async

export async function pushToAll(payload) {
  await vapid();
  const subs = (await db.prepare('SELECT endpoint, sub_json FROM push_subs').all());
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(JSON.parse(s.sub_json), JSON.stringify(payload), { TTL: 60 * 60 * 24 });
        sent++;
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          (await db.prepare('DELETE FROM push_subs WHERE endpoint = ?').run(s.endpoint));
        }
      }
    })
  );
  return { sent, total: subs.length };
}
