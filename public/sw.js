// The production build replaces these two values with a hash and asset list.
const BUILD_ID = '__LEXASCEND_BUILD_ID__';
const PRE_CACHE = /* precache:start */ ['./index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'] /* precache:end */;
const CACHE_PREFIX = 'lexascend-shell:' + self.registration.scope + ':';
const CACHE_NAME = CACHE_PREFIX + BUILD_ID;
const SHELL_URL = new URL('./index.html', self.registration.scope).href;
const ASSET_URLS = new Set(PRE_CACHE.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  // A new release is not activated until all local assets have been cached.
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll([...ASSET_URLS].map(url=>new Request(url,{cache:'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never cache Gemini calls, Firebase data, audio uploads or unrelated URLs.
  if (!url.href.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(request,{cache:'no-cache'});
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(SHELL_URL)) || Response.error();
      }
    })());
    return;
  }

  if (url.pathname === new URL('./watch.json', self.registration.scope).pathname) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (!response.ok) throw new Error('watch unavailable');
        await cache.put(new URL('./watch.json', self.registration.scope).href, response.clone());
        return response;
      } catch {
        const cached = await cache.match(new URL('./watch.json', self.registration.scope).href);
        if (!cached) return Response.error();
        const headers = new Headers(cached.headers);
        headers.set('X-LexAscend-Offline', '1');
        return new Response(await cached.blob(), {status:200, headers});
      }
    })());
    return;
  }

  if (ASSET_URLS.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
