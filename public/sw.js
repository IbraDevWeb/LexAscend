// The production build replaces these two values with a hash and asset list.
const BUILD_ID = '__LEXASCEND_BUILD_ID__';
const PRE_CACHE = /* precache:start */ ['./index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'] /* precache:end */;
const CACHE_PREFIX = 'lexascend-shell:' + self.registration.scope + ':';
const CACHE_NAME = CACHE_PREFIX + BUILD_ID;
const AUDIO_CACHE = 'lexascend-studio-banks-v1:' + self.registration.scope;
const STUDIO_PREFIX = new URL('./media/kokoro-library/', self.registration.scope).href;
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

  if(url.href.startsWith(STUDIO_PREFIX)){
    // Explicit refresh bypasses both offline packs and the transient cache.
    if(url.searchParams.has('lexascend-refresh'))return;
    const name=url.pathname.split('/').pop();
    const bank=/^(?:bf_emma|af_heart)-[0-9a-f]{24}\.mp3$/.test(name);
    const index=/^(?:bf_emma|af_heart|coverage)\.json$/.test(name);
    if(!bank&&!index)return;
    event.respondWith((async()=>{
      let cache;try{cache=await caches.open(AUDIO_CACHE);}catch{}
      // Explicitly downloaded banks are independent of the 96-bank rolling cache.
      if(bank){
        try{const voice=name.split('-')[0],pinned=await caches.open('lexascend-offline-studio-v1:'+self.registration.scope+':'+voice);const saved=await pinned.match(request);if(saved?.headers.get('X-LexAscend-Verified')==='1')return saved;}catch{}
        const cached=await cache?.match(request);if(cached)return cached;
      }
      try{
        const response=await fetch(request);
        if(response.ok&&cache){
          try{await cache.put(request,response.clone());const entries=await cache.keys();
            // The two voice indexes are retained; limit immutable banks to 96.
            const audio=entries.filter(k=>k.url.endsWith('.mp3'));
            for(const k of audio.slice(0,Math.max(0,audio.length-96)))await cache.delete(k);
          }catch{}
        }
        return response;
      }catch{
        const saved=await cache?.match(request);if(saved)return saved;
        if(index&&name!=='coverage.json'){try{const voice=name.slice(0,-5),pinned=await caches.open('lexascend-offline-studio-v1:'+self.registration.scope+':'+voice);const r=await pinned.match(request);if(r)return r;}catch{}}
        return Response.error();
      }
    })());return;
  }

  if (ASSET_URLS.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
