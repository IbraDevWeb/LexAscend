// Independent of DOM/storage; used by the manager and its tests.
import {STUDIO_VOICES,STUDIO_REVISION,validStudioEntry,bankPattern} from './kokoro-library-policy.js';
import expected from '../data/kokoro-offline-catalog.json' with {type:'json'};

export const OFFLINE_CACHE_PREFIX='lexascend-offline-studio-v1:';
export const VOICE_INFO={bf_emma:{title:'Anglais britannique',speaker:'Emma · UK'},af_heart:{title:'Anglais américain',speaker:'Heart · US'}};
export const OFFLINE_EXPECTED=expected;

export function makeOfflinePlan(manifest,coverage,voice){
 if(!STUDIO_VOICES.includes(voice)||manifest?.voice!==voice||manifest.revision!==STUDIO_REVISION||!manifest.entries||typeof manifest.entries!=='object'||Array.isArray(manifest.entries))throw Error('Index audio incompatible.');
 const entries=Object.entries(manifest.entries),bankMap=new Map();
 if(entries.length>expected.segments*2)throw Error('Index audio trop volumineux.');
 for(const [text,entry] of entries){
  if(typeof text!=='string'||!text.trim()||!validStudioEntry(entry,voice))throw Error('Index audio incomplet ou corrompu.');
  const [name,start,length]=entry,bank=bankMap.get(name)||{name,minBytes:0,clips:[]};
  bank.minBytes=Math.max(bank.minBytes,start+length);bank.clips.push([start,length]);bankMap.set(name,bank);
 }
 const banks=[...bankMap.values()];
 for(const bank of banks){
  const ranges=bank.clips.sort((a,b)=>a[0]-b[0]);let end=0;
  for(const [start,len] of ranges){if(start<end)throw Error('Plages audio superposées.');end=start+len;}
 }
 const complete=coverage?.complete===true&&coverage.digest===expected.digest&&coverage.segments===expected.segments&&coverage.coverage?.[voice]===expected.segments&&entries.length===expected.segments;
 return {voice,manifest,banks,segments:entries.length,expected:expected.segments,complete,minBytes:banks.reduce((s,b)=>s+b.minBytes,0),digest:coverage?.digest??null};
}
export function cacheName(scope,voice){if(!STUDIO_VOICES.includes(voice))throw Error('Voix inconnue.');return OFFLINE_CACHE_PREFIX+scope+':'+voice;}
export function validBankName(name,voice){return !!bankPattern(voice)?.test(name);}
export function readVerifiedSize(response,minBytes){
 if(!response||response.headers.get('X-LexAscend-Verified')!=='1')return 0;
 const n=Number(response.headers.get('Content-Length'));
 return Number.isSafeInteger(n)&&n>=minBytes&&n<=600000?n:0;
}
export async function verifyBankBytes(bytes,bank,voice,subtle=globalThis.crypto?.subtle){
 if(!validBankName(bank.name,voice)||!subtle||bytes.byteLength<bank.minBytes||bytes.byteLength>600000)throw Error('Banque audio incomplète.');
 const a=new Uint8Array(bytes);
 for(const [start,len] of bank.clips)if(start+len>a.length||a[start]!==73||a[start+1]!==68||a[start+2]!==51)throw Error('Extrait MP3 incomplet.');
 const digest=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('').slice(0,24);
 if(bank.name!==voice+'-'+digest+'.mp3')throw Error('Vérification d’intégrité audio échouée.');
 return bytes.byteLength;
}
