// The production build replaces these two values with a hash and asset list.
const BUILD_ID = 'beea25a79f16622f';
const PRE_CACHE = ["./.nojekyll","./assets/academy-corpus-kLqF4Us1.js","./assets/document-corpus-CO_CYwRG.js","./assets/english-corpus-CW_KQPoT.js","./assets/ibm-plex-mono-latin-400-normal-DTeCSTVy.woff2","./assets/ibm-plex-mono-latin-500-normal-drBo8nZk.woff2","./assets/ibm-plex-mono-latin-600-normal-CFPHnSnT.woff2","./assets/index-89ChJ1Rd.css","./assets/index-fk8yJb46.js","./assets/inter-latin-400-normal-BUn-TCDi.woff2","./assets/inter-latin-500-normal-Blzu4CY6.woff2","./assets/inter-latin-600-normal-Wun7TJiI.woff2","./assets/inter-latin-700-normal-BjA58v-Z.woff2","./assets/kokoro-worker-DF1MZSMc.js","./assets/newsreader-extra-opsz-italic-P6Vvy10C.woff2","./assets/newsreader-extra-opsz-normal-3Y0GWhed.woff2","./assets/newsreader-latin-ext-opsz-italic-8VXUid7T.woff2","./assets/newsreader-latin-ext-opsz-normal-CzgWZRbS.woff2","./assets/newsreader-latin-opsz-italic-BFLuzrn2.woff2","./assets/newsreader-latin-opsz-normal-D38HFczc.woff2","./assets/newsreader-vietnamese-opsz-italic-igMsB39K.woff2","./assets/newsreader-vietnamese-opsz-normal-D5HVKHcW.woff2","./assets/simulation-corpus-B-OfNFUq.js","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./licenses/flite-voice.txt","./licenses/ibm-plex-mono-OFL.txt","./licenses/inter-OFL.txt","./licenses/kokoro-APACHE-2.0.txt","./licenses/newsreader-OFL.txt","./licenses/phonemizer-APACHE-2.0.txt","./licenses/transformers-APACHE-2.0.txt","./manifest.json","./media/academy/arbitration.webp","./media/academy/babylon.webp","./media/academy/banking.webp","./media/academy/competition.webp","./media/academy/constitutions-history.webp","./media/academy/constitutions.webp","./media/academy/contract.webp","./media/academy/court.webp","./media/academy/crash.webp","./media/academy/edo.webp","./media/academy/egypt.webp","./media/academy/haiti.webp","./media/academy/indus.webp","./media/academy/labor-uk.webp","./media/academy/labor-us.webp","./media/academy/law-reports.webp","./media/academy/litigation.webp","./media/academy/ma.webp","./media/academy/norman.webp","./media/academy/ocean.webp","./media/academy/salomon.webp","./media/academy/silk.webp","./media/academy/snail.webp","./media/academy/tech.webp","./media/academy/timbuktu.webp","./media/academy/understatement.webp","./media/academy/zimbabwe.webp","./media/english/a2-grammar.webp","./media/english/a2-spelling.webp","./media/english/a2-verbs.webp","./media/english/b1-grammar.webp","./media/english/b1-spelling.webp","./media/english/b1-verbs.webp","./media/english/b2-grammar.webp","./media/english/b2-spelling.webp","./media/english/b2-verbs.webp","./media/english/c1-grammar.webp","./media/english/c1-spelling.webp","./media/english/c1-verbs.webp","./media/kokoro/af_heart-00.mp3","./media/kokoro/af_heart-01.mp3","./media/kokoro/bf_emma-00.mp3","./media/lexascend-architecture.webp","./media/lexascend-briefing.webp","./media/lexascend-study.webp","./media/oral/studio-01.mp3","./media/oral/studio-02.mp3","./media/oral/studio-03.mp3","./media/oral/studio-04.mp3","./media/oral/studio-05.mp3","./media/oral/studio-06.mp3","./media/oral/studio-07.mp3","./watch.json"];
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
