// Service Worker — handles Web Push notifications

self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const title   = data.title   ?? 'UV Alert';
  const options = {
    body:    data.body    ?? '',
    icon:    data.icon    ?? '/icon-192.png',
    badge:   data.badge   ?? '/icon-192.png',
    tag:     data.tag     ?? 'uv-alert',
    data:    data.url     ? { url: data.url } : {},
    actions: data.actions ?? [],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === url && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
