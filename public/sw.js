/* Dr Gree service worker: app shell precache + runtime cache for images */
const VERSION = 'drgree-v1';
const SHELL = [
  '/', '/styles.css', '/app.js', '/data.js', '/manifest.json',
  '/fonts/grandstander.woff2', '/fonts/nunito.woff2',
  '/img/icon-192.png', '/img/icon-512.png', '/img/favicon.png', '/img/apple-touch-icon.png',
];
const IMAGES = [
  '/.netlify/images?url=/img/hero.png&w=520&fm=webp',
  '/.netlify/images?url=/img/celebrate.png&w=480&fm=webp',
  '/.netlify/images?url=/img/garden.png&w=800&fm=webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    // Images are optional: a failure here must not block install.
    await Promise.all(IMAGES.map((u) => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigations: network first, fall back to cached shell when offline.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put('/', copy));
      return res;
    }).catch(() => caches.match('/')));
    return;
  }

  // Everything else: stale-while-revalidate.
  event.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(req);
    const network = fetch(req).then((res) => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { c.navigate?.(target).catch(() => {}); return c.focus(); }
    }
    return self.clients.openWindow(target);
  })());
});
