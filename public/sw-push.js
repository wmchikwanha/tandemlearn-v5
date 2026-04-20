// Push notification handler for service worker
self.addEventListener('push', function(event) {
  console.log('[Service Worker] Push received:', event);
  
  let data = {
    title: 'TandemLearn',
    body: 'A new session has started',
    icon: '/pwa-192x192.svg',
    badge: '/pwa-192x192.svg',
    data: { url: '/student' }
  };
  
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }
  
  const options = {
    body: data.body,
    icon: data.icon || '/pwa-192x192.svg',
    badge: data.badge || '/pwa-192x192.svg',
    vibrate: [100, 50, 100],
    data: data.data || { url: '/student' },
    actions: [
      { action: 'open', title: 'Open Session' },
      { action: 'dismiss', title: 'Dismiss' }
    ],
    requireInteraction: true,
    tag: 'session-notification'
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  console.log('[Service Worker] Notification click:', event.action);
  
  event.notification.close();
  
  if (event.action === 'dismiss') {
    return;
  }
  
  const urlToOpen = event.notification.data?.url || '/student';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(function(clientList) {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(urlToOpen);
            return client.focus();
          }
        }
        // Open new window if none exists
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

self.addEventListener('notificationclose', function(event) {
  console.log('[Service Worker] Notification closed');
});

// Pre-cache the 26 ASL fingerspelling clips so the ASL Bridge fallback
// works fully offline. Word-level clips remain lazy-cached on first use.
const ASL_LETTER_CACHE = 'asl-letters-v1';
const ASL_LETTER_URLS = 'abcdefghijklmnopqrstuvwxyz'
  .split('')
  .map((l) => `/asl/letters/${l}.webm`);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(ASL_LETTER_CACHE).then((cache) =>
      Promise.all(
        ASL_LETTER_URLS.map((url) =>
          fetch(url, { cache: 'force-cache' })
            .then((res) => (res.ok ? cache.put(url, res.clone()) : null))
            .catch(() => null)
        )
      )
    )
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith('/asl/letters/') || url.pathname === '/asl/manifest.json') {
    event.respondWith(
      caches.match(event.request).then((hit) => hit || fetch(event.request).then((res) => {
        const copy = res.clone();
        caches.open(ASL_LETTER_CACHE).then((c) => c.put(event.request, copy)).catch(() => null);
        return res;
      }).catch(() => caches.match(event.request)))
    );
  }
});
