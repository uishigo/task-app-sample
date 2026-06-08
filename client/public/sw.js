// Service Worker: Web Push 通知の受信と表示を担当する

self.addEventListener('push', event => {
  const data = event.data?.json() ?? {};
  const title = data.title ?? 'タスクの期限アラート';
  const options = {
    body: data.body ?? '',
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    tag: data.tag ?? 'deadline-alert',
    data: { url: '/' },
    requireInteraction: false,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      return clients.openWindow('/');
    })
  );
});
