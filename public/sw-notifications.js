// SKSSF Guide Game — PWA Service Worker Notification Handler
// Loaded inside VitePWA generated sw.js via workbox.importScripts

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data || data.type !== 'SKSSF_SHOW_NOTIFICATION') return;
  const title = typeof data.title === 'string' && data.title.trim() ? data.title : 'SKSSF Guide Game';
  const body = typeof data.body === 'string' ? data.body : '';
  const tag = typeof data.tag === 'string' ? data.tag : 'skssf-social-update';
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: './pwa-192x192.png',
      badge: './pwa-192x192.png',
      tag,
      renotify: true,
      data: { openHub: data.openHub || 'peers' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetHub = (event.notification.data && event.notification.data.openHub) || 'peers';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'SKSSF_OPEN_SOCIAL_HUB', hub: targetHub });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./');
      }
      return undefined;
    })
  );
});
