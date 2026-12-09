self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Party With The Squad', body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Party With The Squad', {
      body: data.body || '',
      icon: '/brand/icon-192.png',
      badge: '/brand/icon-192.png',
      data: { url: data.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const passClient = all.find((c) => c.url.includes('/pass/'));
      if (passClient) return passClient.focus();
      return self.clients.openWindow('/register');
    })()
  );
});
