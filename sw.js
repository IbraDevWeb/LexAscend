const CACHE_NAME = 'lexascend-shell-v1';
const CORE_ASSETS = ['./', './index.html', './manifest.json', './icon.svg'];
const OPT_ASSETS = ['./icon-192.png', './icon-512.png'];
const API_BYPASS = ['generativelanguage.googleapis.com', 'firestore.googleapis.com', 'identitytoolkit.googleapis.com', 'firebaseinstallations.googleapis.com', 'securetoken.googleapis.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_ASSETS).catch(() => {});
    await Promise.allSettled(OPT_ASSETS.map((u) => cache.add(u)));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = req.url || '';
  if (!url.startsWith('http')) return;
  if (API_BYPASS.some((h) => url.includes(h))) return;
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) { const c = await caches.open(CACHE_NAME); c.put('./index.html', fresh.clone()); }
        return fresh;
      } catch {
        const c = await caches.open(CACHE_NAME);
        return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const c = await caches.open(CACHE_NAME);
    const cached = await c.match(req);
    const net = fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => cached);
    return cached || net;
  })());
});