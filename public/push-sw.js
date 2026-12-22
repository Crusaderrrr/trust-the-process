// Loaded into the generated service worker (vite.config.ts → workbox.importScripts).
// iOS drops a push subscription whose pushes show nothing, so every push shows a notification.
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "Time's up!", {
      body: data.body || 'Rest is over — back to it.',
      icon: '/icon-192.png',
      // A rest alert has the in-app notification's tag, so the two never stack.
      tag: data.tag || 'ttp-rest-timer',
      // where a tap should lead, if anywhere in particular (the monthly report)
      data: { path: data.path },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data && event.notification.data.path;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      if (!open.length) return self.clients.openWindow('/#' + (path || '/workout'));
      if (path) open[0].postMessage({ type: 'ttp-open', path }); // App.tsx navigates there
      return open[0].focus();
    }),
  );
});
