// The production build replaces these two values with a hash and asset list.
const BUILD_ID = '__LEXASCEND_BUILD_ID__';
const PRE_CACHE = /* precache:start */ ['./index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'] /* precache:end */;
const CACHE_PREFIX = 'lexascend-shell:' + self.registration.scope + ':';
const CACHE_NAME = CACHE_PREFIX + BUILD_ID;
const AUDIO_CACHE = 'lexascend-studio-banks-v1:' + self.registration.scope;
const STUDIO_PREFIX = new URL('./media/kokoro-library/', self.registration.scope).href;
const SHELL_URL = new URL('./index.html', self.registration.scope).href;
const ASSET_URLS = new Set(PRE_CACHE.map(path => new URL(path, self.registration.scope).href));

const INTEGRITY = /* integrity:start */ [] /* integrity:end */;
const VERIFIED_HEADER = 'X-LexAscend-Shell-SHA';
const WATCH_CACHE = 'lexascend-watch:' + self.registration.scope;
const WATCH_URL = new URL('./watch.json', self.registration.scope).href;
const records = INTEGRITY.map(entry=>({...entry,url:new URL(entry.path,self.registration.scope).href}));
const recordByUrl = new Map(records.map(entry=>[entry.url,entry]));
async function verified(cache,entry){
  const found=await cache.match(entry.url);
  return found?.ok && found.headers.get(VERIFIED_HEADER)===entry.sha ? found : null;
}
async function downloadVerified(cache,entry){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);
  try{
    const response=await fetch(entry.url,{cache:'reload',signal:ctl.signal,credentials:'same-origin'});
    if(!response.ok||response.type==='opaque')throw Error('HTTP '+response.status);
    const bytes=await response.arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(bytes.byteLength!==entry.bytes||digest!==entry.sha)throw Error('Ressource incompatible : '+entry.path);
    const headers=new Headers(response.headers);
    headers.delete('Content-Encoding');headers.delete('Content-Length');headers.delete('Vary');
    headers.set(VERIFIED_HEADER,digest);
    await cache.put(entry.url,new Response(bytes,{status:200,headers}));
  }finally{clearTimeout(timer);}
}
async function inspectShell(){
  const cache=await caches.open(CACHE_NAME);
  const missing=[];let bytes=0;
  await Promise.all(records.map(async entry=>{
    if(await verified(cache,entry))bytes+=entry.bytes;else missing.push(entry);
  }));
  return {build:BUILD_ID,total:records.length,count:records.length-missing.length,bytes,expectedBytes:records.reduce((n,e)=>n+e.bytes,0),ready:records.length>0&&missing.length===0,missing};
}
let repairing=null;
async function repairShell(progress=()=>{}){
  if(repairing)return repairing;
  repairing=(async()=>{
    const initial=await inspectShell(),cache=await caches.open(CACHE_NAME);
    let cursor=0,count=initial.count;const failures=[];
    const work=async()=>{while(cursor<initial.missing.length){
      const entry=initial.missing[cursor++];
      try{await downloadVerified(cache,entry);count++;progress({count,total:initial.total});}
      catch{failures.push(entry.path);}
    }};
    await Promise.all(Array.from({length:4},work));
    return {...await inspectShell(),failures};
  })();
  try{return await repairing;}finally{repairing=null;}
}
async function cachedWatch(){
  const cache=await caches.open(WATCH_CACHE);
  const current=await cache.match(WATCH_URL);if(current)return current;
  // Migrate the last copy from installations predating the dedicated cache.
  for(const name of (await caches.keys()).reverse()){
    if(!name.startsWith(CACHE_PREFIX))continue;
    const saved=await (await caches.open(name)).match(WATCH_URL);
    if(saved){await cache.put(WATCH_URL,saved.clone());return saved;}
  }
  return null;
}
async function updateWatch(request){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),7000);
  try{
    const response=await fetch(request,{cache:'no-store',signal:ctl.signal});
    if(!response.ok)throw Error('watch unavailable');
    const text=await response.clone().text();
    if(text.length>500000)throw Error('watch too large');
    const input=JSON.parse(text);
    if(input.version!==1||!Number.isFinite(Date.parse(input.checkedAt))||!Array.isArray(input.articles)||input.articles.length>300)throw Error('watch invalid');
    const previous=await cachedWatch();
    if(previous){
      try{if(Date.parse((await previous.clone().json()).checkedAt)>Date.parse(input.checkedAt))return previous;}catch{}
    }
    await (await caches.open(WATCH_CACHE)).put(WATCH_URL,response.clone());
    return response;
  }finally{clearTimeout(timer);}
}

self.addEventListener('install', event => {
  // Activate only a complete, verified release. Retrying retains valid files.
  event.waitUntil((async()=>{
    const result=await repairShell();
    if(!result.ready)throw Error('Installation incomplète : '+result.failures.join(', '));
    try{await updateWatch(WATCH_URL);}catch{}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try{await cachedWatch();}catch{}
    const keys = await caches.keys();
    // Keep the preceding shell for tabs still running the preceding bundle.
    // Pinned audio packs, runtime, watch and progress are never removed here.
    const older=keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME);
    await Promise.all(older.slice(0,-1).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message',event=>{
  const port=event.ports[0],type=event.data?.type;
  if(!port||!['LEX_OFFLINE_STATUS','LEX_OFFLINE_REPAIR'].includes(type))return;
  event.waitUntil((async()=>{
    try{
      const answer=type==='LEX_OFFLINE_REPAIR'
        ?await repairShell(progress=>port.postMessage({type:'progress',...progress}))
        :await inspectShell();
      const {missing,...result}=answer;
      port.postMessage({type:'result',...result,missing:missing.map(e=>e.path)});
    }catch{port.postMessage({type:'error',message:'Stockage de l’application inaccessible.'});}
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
      const cache = await caches.open(CACHE_NAME);
      // The HTML and its versioned assets must come from the same build.
      const cached=await verified(cache,recordByUrl.get(SHELL_URL));
      if(cached)return cached;
      try{
        await downloadVerified(cache,recordByUrl.get(SHELL_URL));
        return await cache.match(SHELL_URL)||Response.error();
      }catch{
        // If the browser evicted the HTML and a newer release was published,
        // allow a fresh online navigation while the worker update runs.
        try{return await fetch(request,{cache:'no-cache'});}catch{return Response.error();}
      }
    })());
    return;
  }

  if (url.pathname === new URL(WATCH_URL).pathname) {
    event.respondWith((async () => {
      try {return await updateWatch(request);}
      catch {
        const cached=await cachedWatch();
        if (!cached) return Response.error();
        const headers = new Headers(cached.headers);
        headers.delete('Content-Encoding');headers.delete('Content-Length');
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
      const cache = await caches.open(CACHE_NAME),entry=recordByUrl.get(url.href);
      try{
        const cached=await verified(cache,entry);
        if(cached)return cached;
        await downloadVerified(cache,entry);
        return await cache.match(entry.url)||Response.error();
      }catch{return Response.error();}
    })());
    return;
  }
  // Old open tabs may still need a hashed chunk from the prior build.
  const path=url.href.slice(self.registration.scope.length);
  if(/^assets\/[^/?]+-[A-Za-z0-9_-]{8,}\.[a-z0-9]+$/i.test(path)){
    event.respondWith((async()=>{
      for(const name of (await caches.keys()).reverse()){
        if(!name.startsWith(CACHE_PREFIX)||name===CACHE_NAME)continue;
        const response=await (await caches.open(name)).match(request);
        if(response?.ok)return response;
      }
      return fetch(request);
    })());
  }
});
