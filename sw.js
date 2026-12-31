// The production build replaces these two values with a hash and asset list.
const BUILD_ID = '454e1dac1620060e';
const PRE_CACHE = ["./.nojekyll","./assets/academy-corpus-kLqF4Us1.js","./assets/document-corpus-CO_CYwRG.js","./assets/english-corpus-CDtZSfOy.js","./assets/ibm-plex-mono-latin-400-normal-DTeCSTVy.woff2","./assets/ibm-plex-mono-latin-500-normal-drBo8nZk.woff2","./assets/ibm-plex-mono-latin-600-normal-CFPHnSnT.woff2","./assets/index-D9VuX5kR.css","./assets/index-Dmi3ur0Q.js","./assets/inter-latin-400-normal-BUn-TCDi.woff2","./assets/inter-latin-500-normal-Blzu4CY6.woff2","./assets/inter-latin-600-normal-Wun7TJiI.woff2","./assets/inter-latin-700-normal-BjA58v-Z.woff2","./assets/kokoro-worker-DF1MZSMc.js","./assets/newsreader-extra-opsz-italic-P6Vvy10C.woff2","./assets/newsreader-extra-opsz-normal-3Y0GWhed.woff2","./assets/newsreader-latin-ext-opsz-italic-8VXUid7T.woff2","./assets/newsreader-latin-ext-opsz-normal-CzgWZRbS.woff2","./assets/newsreader-latin-opsz-italic-BFLuzrn2.woff2","./assets/newsreader-latin-opsz-normal-D38HFczc.woff2","./assets/newsreader-vietnamese-opsz-italic-igMsB39K.woff2","./assets/newsreader-vietnamese-opsz-normal-D5HVKHcW.woff2","./assets/simulation-corpus-B-OfNFUq.js","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./licenses/flite-voice.txt","./licenses/ibm-plex-mono-OFL.txt","./licenses/inter-OFL.txt","./licenses/kokoro-APACHE-2.0.txt","./licenses/newsreader-OFL.txt","./licenses/phonemizer-APACHE-2.0.txt","./licenses/transformers-APACHE-2.0.txt","./manifest.json","./media/academy/arbitration.webp","./media/academy/babylon.webp","./media/academy/banking.webp","./media/academy/competition.webp","./media/academy/constitutions-history.webp","./media/academy/constitutions.webp","./media/academy/contract.webp","./media/academy/court.webp","./media/academy/crash.webp","./media/academy/edo.webp","./media/academy/egypt.webp","./media/academy/haiti.webp","./media/academy/indus.webp","./media/academy/labor-uk.webp","./media/academy/labor-us.webp","./media/academy/law-reports.webp","./media/academy/litigation.webp","./media/academy/ma.webp","./media/academy/norman.webp","./media/academy/ocean.webp","./media/academy/salomon.webp","./media/academy/silk.webp","./media/academy/snail.webp","./media/academy/tech.webp","./media/academy/timbuktu.webp","./media/academy/understatement.webp","./media/academy/zimbabwe.webp","./media/english/a2-grammar.webp","./media/english/a2-spelling.webp","./media/english/a2-verbs.webp","./media/english/b1-grammar.webp","./media/english/b1-spelling.webp","./media/english/b1-verbs.webp","./media/english/b2-grammar.webp","./media/english/b2-spelling.webp","./media/english/b2-verbs.webp","./media/english/c1-grammar.webp","./media/english/c1-spelling.webp","./media/english/c1-verbs.webp","./media/kokoro/af_heart-00.mp3","./media/kokoro/af_heart-01.mp3","./media/kokoro/bf_emma-00.mp3","./media/lexascend-architecture.webp","./media/lexascend-briefing.webp","./media/lexascend-study.webp","./media/oral/studio-01.mp3","./media/oral/studio-02.mp3","./media/oral/studio-03.mp3","./media/oral/studio-04.mp3","./media/oral/studio-05.mp3","./media/oral/studio-06.mp3","./media/oral/studio-07.mp3","./watch.json"];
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
