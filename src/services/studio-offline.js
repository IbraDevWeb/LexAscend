import {STUDIO_VOICES,STUDIO_REVISION} from './kokoro-library-policy.js';
import {cacheName,makeOfflinePlan,readVerifiedSize,verifyBankBytes,OFFLINE_EXPECTED,validBankName} from './studio-offline-policy.js';

const pinnedIndices=new Map();
const abortError=()=>new DOMException('Téléchargement interrompu','AbortError');
const check=signal=>{if(signal?.aborted)throw abortError();};
export const offlineSupported=()=>typeof caches!=='undefined'&&!!globalThis.crypto?.subtle&&typeof window!=='undefined';
const scope=()=>new URL(import.meta.env.BASE_URL,document.baseURI).href;
const media=name=>new URL('media/kokoro-library/'+name,scope()).href;
const indexKey=voice=>media(voice+'.json');
const planKey=voice=>indexKey(voice)+'?lexascend-offline=plan';
const markerKey=voice=>indexKey(voice)+'?lexascend-offline=installed';
const open=voice=>caches.open(cacheName(scope(),voice));
const rolling=()=>caches.open('lexascend-studio-banks-v1:'+scope());
const jsonResponse=value=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
const readJSON=async(cache,key)=>{try{return await (await cache.match(key))?.json()||null;}catch{return null;}};
const invalidate=voice=>pinnedIndices.delete(voice);
let broadcaster=null;
function announce(voice){invalidate(voice);try{(broadcaster??=new BroadcastChannel('lexascend-offline-studio:'+scope())).postMessage(voice);}catch{}}
if(typeof window!=='undefined'&&typeof BroadcastChannel!=='undefined'){try{broadcaster=new BroadcastChannel('lexascend-offline-studio:'+scope());broadcaster.onmessage=e=>invalidate(e.data);}catch{}}

async function timedFetch(url,body,{signal,timeout=15000,bypass=false}={}){
 check(signal);const ctl=new AbortController(),onAbort=()=>ctl.abort();
 signal?.addEventListener('abort',onAbort,{once:true});const timer=setTimeout(()=>ctl.abort(),timeout);
 try{
  const path=new URL(url);if(bypass)path.searchParams.set('lexascend-refresh','1');
  const r=await fetch(path,{credentials:'same-origin',cache:bypass?'no-store':'default',signal:ctl.signal});
  if(!r.ok)throw Error('Fichier studio indisponible ('+r.status+').');
  const value=await r[body]();check(signal);return value;
 }catch(e){check(signal);if(e.name==='AbortError')throw Error('Connexion trop lente ; réessayez pour reprendre.');throw e;}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',onAbort);}
}
async function freshPlan(voice,signal){
 const [manifest,coverage]=await Promise.all([
  timedFetch(indexKey(voice),'json',{signal,bypass:true,timeout:10000}),
  timedFetch(media('coverage.json'),'json',{signal,bypass:true,timeout:10000})
 ]);
 return makeOfflinePlan(manifest,coverage,voice);
}
async function savedPlan(cache,voice){
 const value=await readJSON(cache,planKey(voice));
 if(!value)return null;
 try{return makeOfflinePlan(value.manifest,value.coverage,voice);}catch{return null;}
}
const metadata=plan=>({manifest:plan.manifest,coverage:{complete:plan.complete,digest:plan.digest,segments:plan.expected,coverage:{[plan.voice]:plan.segments}}});
export async function inspectOfflineVoice(voice,{signal,refresh=true}={}){
 if(!offlineSupported())throw Error('Le stockage hors ligne n’est pas disponible sur ce navigateur.');
 check(signal);const cache=await open(voice);
 const saved=await savedPlan(cache,voice),installed=await readJSON(cache,markerKey(voice));
 let plan=null,remote=false;
 if(refresh){try{plan=await freshPlan(voice,signal);remote=true;}catch(e){check(signal);}}
 // If offline, show the available plan (including interrupted downloads).
 plan??=saved;
 const keys=await cache.keys();
 const files=keys.map(k=>new URL(k.url)).filter(k=>validBankName(k.pathname.split('/').pop(),voice)&&!k.search);
 let storedBytes=0;const stored=new Map();
 for(const path of files){check(signal);const r=await cache.match(path.href);const n=readVerifiedSize(r,1);if(n){storedBytes+=n;stored.set(path.pathname.split('/').pop(),n);}}
 let done=0,bytes=0,missingBytes=0;
 for(const b of plan?.banks||[]){const n=stored.get(b.name)||0;if(n>=b.minBytes){done++;bytes+=n;}else missingBytes+=b.minBytes;}
 const oldManifest=await readJSON(cache,indexKey(voice));
 let installedReady=false,installedSegments=0,installedComplete=false;
 if(oldManifest&&installed){
  try{const p=makeOfflinePlan(oldManifest,installed.coverage,voice);installedSegments=p.segments;installedReady=p.banks.length>0&&p.banks.every(b=>(stored.get(b.name)||0)>=b.minBytes);installedComplete=installedReady&&p.complete;}catch{}
 }
 return {voice,plan,remote,done,total:plan?.banks.length||0,bytes,storedBytes,missingBytes,
   installedReady,installedSegments,installedComplete,complete:!!plan?.complete&&done===plan.banks.length&&installedComplete&&remote&&installed?.coverage?.digest===plan.digest,
   ready:!!plan&&plan.banks.length>0&&done===plan.banks.length&&installedReady&&installed?.coverage?.digest===plan.digest&&installedSegments===plan.segments};
}

// Only committed, verified indexes are preferred for ordinary offline playback.
// A partial download keeps the previously usable index intact.
export async function pinnedStudioIndex(voice){
 if(!offlineSupported()||!STUDIO_VOICES.includes(voice))return null;
 if(!pinnedIndices.has(voice))pinnedIndices.set(voice,(async()=>{
  try{const cache=await open(voice),m=await readJSON(cache,indexKey(voice));return m?.voice===voice&&m.revision===STUDIO_REVISION&&m.entries?m.entries:null;}catch{return null;}
 })());
 return pinnedIndices.get(voice);
}
export async function pinnedStudioBank(name,voice){
 if(!offlineSupported()||!validBankName(name,voice))return null;
 try{const cache=await open(voice),r=await cache.match(media(name));return readVerifiedSize(r,1)?r.blob():null;}catch{return null;}
}
export async function offlineStorageInfo(){
 try{const [estimate,persisted]=await Promise.all([navigator.storage?.estimate?.(),navigator.storage?.persisted?.()]);return {usage:estimate?.usage,quota:estimate?.quota,persisted:!!persisted};}catch{return {};}
}
export async function requestOfflinePersistence(){try{return !!await navigator.storage?.persist?.();}catch{return false;}}
async function voiceLock(voice,signal,fn){
 if(navigator.locks?.request)return navigator.locks.request(cacheName(scope(),voice),signal?{signal}: {},fn);
 return fn();
}
export async function deleteOfflineVoice(voice){if(!offlineSupported())return false;return voiceLock(voice,null,async()=>{const result=await caches.delete(cacheName(scope(),voice));announce(voice);return result;});}

// A limited pool downloads only missing immutable banks; integrity verification
// runs before Cache.put. Stop aborts in-flight requests but retains saved banks.
export async function downloadOfflineVoice(voice,options={}){
 if(!offlineSupported())throw Error('Le stockage hors ligne n’est pas disponible sur ce navigateur.');
 if(!STUDIO_VOICES.includes(voice))throw Error('Voix inconnue.');
 return voiceLock(voice,options.signal,()=>downloadVoice(voice,options));
}
async function downloadVoice(voice,{signal,onProgress=()=>{}}={}){
 const ctl=new AbortController(),external=()=>ctl.abort();if(signal?.aborted)external();else signal?.addEventListener('abort',external,{once:true});
 const s=ctl.signal,cache=await open(voice);
  const transient=await rolling().catch(()=>null);
 try{
  let plan;try{plan=await freshPlan(voice,s);}catch(e){check(s);plan=await savedPlan(cache,voice);if(!plan)throw Error('Connectez-vous une première fois pour récupérer le catalogue audio.');}
  check(s);if(!plan.banks.length)throw Error('Aucun extrait disponible pour cette voix pour le moment.');
  await cache.put(planKey(voice),jsonResponse(metadata(plan)));
  let done=0,bytes=0;const missing=[];
  for(const bank of plan.banks){check(s);const n=readVerifiedSize(await cache.match(media(bank.name)),bank.minBytes);if(n){done++;bytes+=n;}else missing.push(bank);}
  const total=plan.banks.length,expectedBytes=bytes+missing.reduce((n,b)=>n+b.minBytes,0);
  const emit=phase=>onProgress({voice,phase,done,total,bytes,expectedBytes,segments:plan.segments,expected:OFFLINE_EXPECTED.segments,complete:plan.complete});
  emit('download');
  const storage=await offlineStorageInfo();
  if(Number.isFinite(storage.quota)&&Number.isFinite(storage.usage)&&storage.quota-storage.usage<Math.max(0,expectedBytes-bytes)+256*1024&&missing.length)throw Error('Espace de stockage insuffisant. Libérez de la place puis reprenez.');
  let cursor=0,failure=null;
  async function worker(){
   while(cursor<missing.length&&!s.aborted){
    const bank=missing[cursor++];let data,n;
    try{
     const cached=await transient?.match(media(bank.name));
     data=cached?await cached.arrayBuffer():await timedFetch(media(bank.name),'arrayBuffer',{signal:s,timeout:45000,bypass:true});
     try{n=await verifyBankBytes(data,bank,voice);}catch{
      check(s);data=await timedFetch(media(bank.name),'arrayBuffer',{signal:s,timeout:45000,bypass:true});n=await verifyBankBytes(data,bank,voice);
     }
     check(s);await cache.put(media(bank.name),new Response(data,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(n),'X-LexAscend-Verified':'1'}}));
     try{await transient?.delete(media(bank.name));}catch{}
     done++;bytes+=n;emit('download');
    }catch(error){if(!s.aborted){failure=error;ctl.abort();}return;}
   }
  }
  await Promise.all(Array.from({length:Math.min(3,missing.length)},worker));
  if(failure)throw failure;check(s);
  // Recheck existence before advertising a complete install (including browser evictions).
  for(const bank of plan.banks){check(s);if(!readVerifiedSize(await cache.match(media(bank.name)),bank.minBytes))throw Error('Une banque a disparu du stockage ; reprenez le téléchargement.');}
  await cache.put(indexKey(voice),jsonResponse(plan.manifest));await cache.put(markerKey(voice),jsonResponse({coverage:metadata(plan).coverage,installedAt:Date.now()}));announce(voice);
  // Obsolete banks are removed only after the new index has been committed.
  const keep=new Set(plan.banks.map(b=>media(b.name)));
  for(const r of await cache.keys()){const u=new URL(r.url);if(!u.search&&validBankName(u.pathname.split('/').pop(),voice)&&!keep.has(r.url))await cache.delete(r);}
  emit('ready');return {voice,segments:plan.segments,complete:plan.complete,bytes,total};
 }finally{signal?.removeEventListener('abort',external);}
}
