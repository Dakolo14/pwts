import 'server-only';
import * as webpushModule from 'web-push';
const webpush = webpushModule.default ?? webpushModule;
import { db, getSetting, setSetting } from './db';

function vapid() {
  let pub = getSetting(db, 'vapid_public');
  let priv = getSetting(db, 'vapid_private');
  if (!pub || !priv) {
    const keys = webpush.generateVAPIDKeys();
    pub = keys.publicKey;
    priv = keys.privateKey;
    setSetting(db, 'vapid_public', pub);
    setSetting(db, 'vapid_private', priv);
  }
  webpush.setVapidDetails(process.env.PUSH_CONTACT || 'mailto:hello@partywiththesquad.local', pub, priv);
  return pub;
}

export const publicVapidKey = () => vapid();

export async function pushToAll(payload) {
  vapid();
  const subs = db.prepare('SELECT endpoint, sub_json FROM push_subs').all();
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(JSON.parse(s.sub_json), JSON.stringify(payload), { TTL: 60 * 60 * 24 });
        sent++;
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          db.prepare('DELETE FROM push_subs WHERE endpoint = ?').run(s.endpoint);
        }
      }
    })
  );
  return { sent, total: subs.length };
}
