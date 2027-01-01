import {AudioBlobCache} from './audio-blob-cache.js';
import {requireNetwork} from './connectivity.js';
// LexAscend — services/audio.js
import { GEMINI_TTS_FALLBACK, GEMINI_TTS_MODEL } from "../config/settings.js";
import { fetchWithBackoff, getApiKey } from "./gemini.js";
import { saveState } from "./storage.js";
import { appState } from "../state/store.js";
import { buildTTSRequest, readTTSResponse, VOICE_PROFILES, GEMINI_INTERACTIONS_ENDPOINT, TTS_REVISION } from './voice-policy.js';
import { readAudioPreferences,kokoroVoiceFor,kokoroRegion,kokoroMode,KOKORO_REVISION } from './kokoro-policy.js';
import { synthesizeKokoro } from './kokoro.js';
import {studioChunks} from './kokoro-library-policy.js';
import { hasStudioClip,getStudioClip } from './kokoro-studio.js';
import { playSegments,audioAbort } from './audio-pipeline.js';
import { toast } from "../utils/feedback.js";

export const resolveVoice = (requested = null) => {
  if (requested && requested !== 'GLOBAL') return requested;
  const mode = appState.profile.accent || 'UK';
  if (mode === 'US') return 'Kore';
  if (mode === 'MIX') return Math.random() < 0.5 ? 'Aoede' : 'Kore';
  return 'Aoede';
};

export const cycleAccentMode = () => {
  const order = ['UK', 'US', 'MIX'];
  appState.profile.accent = order[(order.indexOf(appState.profile.accent || 'UK') + 1) % order.length];
  saveState(); toast(`Accent audio global : ${appState.profile.accent === 'MIX' ? 'Alternance UK/US' : appState.profile.accent}`, 'info');
};

export function pcm16ToWavBlob(b64, sampleRate = 24000) {
  const bin = atob(b64); const len = bin.length;
  const buf = new ArrayBuffer(44 + len); const view = new DataView(buf);
  const wStr = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  wStr(0, 'RIFF'); view.setUint32(4, 36 + len, true); wStr(8, 'WAVE'); wStr(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); wStr(36, 'data'); view.setUint32(40, len, true);
  const bytes = new Uint8Array(buf, 44); for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([buf], { type:'audio/wav' });
}

export function b64ToAudioBlob(b64, mimeType = '') {
  const bin = atob(b64); const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  const mime = String(mimeType || '').toLowerCase();
  const isRiff = len >= 4 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70;
  if (isRiff && len>44 && String.fromCharCode(...bytes.slice(8,12))==='WAVE') return new Blob([bytes], { type:'audio/wav' });
  if(mime.includes('wav')||isRiff)throw Error('Fichier WAV invalide.');
  if (mime.includes('mpeg') || mime.includes('mp3')) return new Blob([bytes], { type:'audio/mpeg' });
  if (!mime.includes('audio/l16') && !mime.includes('audio/pcm') && mime) throw Error('Format audio inattendu.');
  const sampleRate=Number(mime.match(/(?:rate|samplerate)\s*=\s*(\d+)/)?.[1]||24000);
  if (!len || len%2 || sampleRate<8000 || sampleRate>96000) throw Error('Flux PCM invalide.');
  return pcm16ToWavBlob(b64,sampleRate);
}

export function openTTSDb() {
  if (appState.ttsDbPromise) return appState.ttsDbPromise;
  appState.ttsDbPromise = new Promise((resolve) => {
    try {
      if (!('indexedDB' in window)) return resolve(null);
      const req = indexedDB.open('lexascend_tts_v1', 2);
      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        const st=d.objectStoreNames.contains('clips')?req.transaction.objectStore('clips'):d.createObjectStore('clips',{keyPath:'key'});
        if(!st.indexNames.contains('by_ts'))st.createIndex('by_ts','ts');
      };
      req.onsuccess = (e) => {const db=e.target.result;db.onversionchange=()=>{db.close();appState.ttsDbPromise=null;};resolve(db);};
      req.onblocked = () => resolve(null);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  return appState.ttsDbPromise;
}

export async function idbGetTTS(key) {
  try {
    const d = await openTTSDb(); if (!d) return null;
    return await new Promise((res) => { const r = d.transaction('clips','readonly').objectStore('clips').get(key); r.onsuccess = () => res(r.result?.blob || null); r.onerror = () => res(null); });
  } catch { return null; }
}

export async function idbSetTTS(key, blob) {
  try {
    const d = await openTTSDb(); if (!d) return;
    const st = d.transaction('clips','readwrite').objectStore('clips');
    st.put({ key, blob, ts: Date.now() });
    // Small WAV segments are reusable. Bound the total size as well as count;
    // use a cursor rather than materialising every cached audio blob at once.
    let count=0,bytes=0;
    const cursor=st.index('by_ts').openCursor(null,'prev');
    cursor.onsuccess=()=>{const c=cursor.result;if(!c)return;count++;bytes+=c.value?.blob?.size||0;if(count>240||bytes>64*1024*1024)c.delete();c.continue();};
  } catch {}
}

export function splitTTSChunks(text, maxLen = 1050) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const parts = clean.match(/[^.!?]+[.!?]*\s*/g) || [clean];
  const out = []; let cur = '';
  for (const p of parts) {
    if ((cur + p).length > maxLen && cur.trim()) { out.push(cur.trim()); cur = p; }
    else cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.flatMap(s => s.length <= maxLen ? [s] : s.match(new RegExp(`.{1,${maxLen}}`, 'g')) || [s]);
}

export function resolveTTSRoute(voice=null,options={}){
  const explicitLocal=kokoroMode(voice),explicitGemini=typeof voice==='string'&&voice.startsWith('gemini:');
  const prefs=readAudioPreferences(),provider=options.provider||(explicitLocal?'kokoro':explicitGemini?'gemini':prefs.engine);
  const requested=explicitGemini?voice.slice(7):voice;
  const chosen=options.accent?(requested||VOICE_PROFILES[options.accent]?.voice):resolveVoice(requested);
  const region=options.accent||(explicitLocal?kokoroRegion(explicitLocal):chosen==='Aoede'||chosen==='Charon'?'GB':'US');
  if(!VOICE_PROFILES[region]||!chosen)throw Error('Voix ou accent inconnu.');
  const localVoice=provider==='kokoro'?kokoroVoiceFor(explicitLocal||null,region,prefs):null;
  return {provider,chosen,region,localVoice};
}
export function planTTSPlayback(text,voice=null,options={}){
  const route=resolveTTSRoute(voice,options);const clean=String(text||'').trim().replace(/\s+/gu,' ');
  const chunks=!clean?[]:route.localVoice?(hasStudioClip(clean,route.localVoice)?[clean]:studioChunks(clean)):splitTTSChunks(clean,1050);
  return {chunks,voice:route.localVoice?'kokoro-'+route.localVoice:route.chosen,options:{accent:route.region,provider:route.provider}};
}
const clipCache=new AudioBlobCache();
export async function fetchTTSBlob(text, voice = null, signal = null, options = {}) {
  const {provider,chosen,region,localVoice}=resolveTTSRoute(voice,options);
  const clean = String(text || '').trim();
  if (!clean) throw new Error('Texte vide.');
  if (clean.length>24000) throw Error('Texte trop long pour un extrait ; découpez-le en segments.');
  const key = localVoice?`${KOKORO_REVISION}::${localVoice}::${clean}`:`${TTS_REVISION}::${GEMINI_TTS_MODEL}::${region}::${chosen}::${clean}`;
  if (signal?.aborted) throw new DOMException('Lecture arrêtée', 'AbortError');
  const memo=clipCache.get(key);if(memo)return memo;
  const cb = await idbGetTTS(key);
  if (signal?.aborted) throw new DOMException('Lecture arrêtée', 'AbortError');
  if(cb){clipCache.set(key,cb);return cb;}
  if(localVoice){
    const studio=await getStudioClip(clean,localVoice,signal);
    const blob=studio||await synthesizeKokoro(clean,localVoice,signal);
    if(signal?.aborted)throw new DOMException('Lecture arrêtée','AbortError');
    if(!blob||blob.size<=44)throw Error('Extrait Kokoro incomplet.');
    clipCache.set(key,blob);await idbSetTTS(key,blob);return blob;
  }
  requireNetwork('La création d’un nouvel audio Gemini');
  const apiKey=getApiKey();
  if (!apiKey) throw Error('Ajoutez votre clé Gemini dans Profil & Sauvegarde.');
  const request=model=>fetchWithBackoff(GEMINI_INTERACTIONS_ENDPOINT, {
    method:'POST', headers:{ 'Content-Type':'application/json','x-goog-api-key':apiKey }, signal,
    body:JSON.stringify(buildTTSRequest(model,clean,chosen,region))
  });
  let res = await request(GEMINI_TTS_MODEL);
  if (res.status===404) res=await request(GEMINI_TTS_FALLBACK);
  if (!res.ok) {
    const hint = res.status===400||res.status===401||res.status===403
      ? ' Vérifiez la clé et l’accès à Gemini TTS dans Google AI Studio.'
      : '';
    throw new Error(`Audio studio indisponible (${res.status}).${hint}`);
  }
  const partData=readTTSResponse(await res.json());
  const blob=b64ToAudioBlob(partData.data,partData.mimeType);
  if(blob.size<100)throw Error('Flux audio vide.');
  if(signal?.aborted)throw new DOMException('Lecture arrêtée','AbortError');
  clipCache.set(key,blob);await idbSetTTS(key,blob);
  return blob;
}

export function stopAllAudio() {
  appState.ttsSeqId += 1;
  appState.ttsAbort?.abort();appState.ttsAbort=null;hideReadingStatus();
  if (appState.activeTTSAudio) { try { appState.activeTTSAudio.pause(); } catch {} appState.activeTTSAudio = null; }
  if (appState.dictAudio) { try { appState.dictAudio.pause(); } catch {} appState.dictAudio=null; }
  clearInterval(appState.dictProgressTimer);
  if(appState.podController||appState.podAudio){appState.podController?.abort();appState.podController=null;appState.podAudio?.pause();appState.podAudio=null;appState.podPlaying=false;const b=document.getElementById('btn-pod-toggle'),status=document.getElementById('pod-status');if(b)b.textContent='Lecture';if(status)status.textContent='En pause';}
}

// Common playback path for arbitrary texts and full listening exercises. The
// next segment is rendered during playback; only a complete playback succeeds.
export async function playTTSParts(text,voice=null,opts={}){
  const plan=opts.plan||planTTSPlayback(text,voice,opts);
  return playSegments(plan.chunks,{
    signal:opts.signal,onBuffering:opts.onBuffering,
    fetchSegment:(part,signal)=>fetchTTSBlob(part,plan.voice,signal,plan.options),
    playSegment:(blob,signal,i,total)=>new Promise((resolve,reject)=>{
      if(signal.aborted){reject(audioAbort());return;}
      const url=URL.createObjectURL(blob);let a;
      try{a=new Audio(url);a.playbackRate=opts.rate||1;a.preservesPitch=true;}catch(error){URL.revokeObjectURL(url);reject(error);return;}
      let settled=false;const done=(ok)=>{if(settled)return;settled=true;signal.removeEventListener('abort',cancel);a.onended=null;a.onerror=null;URL.revokeObjectURL(url);resolve(ok);};
      const cancel=()=>{a.pause();done(false);};signal.addEventListener('abort',cancel,{once:true});
      a.onended=()=>done(true);a.onerror=()=>done(false);
      try{opts.onAudio?.(a,i,total);a.play().catch(()=>done(false));}catch{done(false);}
    })
  });
}
// Compact status for ordinary reading buttons, without blocking navigation.
let readingStatus=null;
function showReadingStatus(message){
  if(!readingStatus){
    readingStatus=document.createElement('div');readingStatus.className='fixed bottom-20 md:bottom-4 right-3 z-50 flex items-center gap-3 max-w-[calc(100vw-1.5rem)] border border-hairline bg-surface px-3 py-2 text-xs shadow-md';
    const label=document.createElement('span');label.setAttribute('role','status');label.setAttribute('aria-live','polite');label.dataset.readingStatus='';
    const btn=document.createElement('button');btn.type='button';btn.className='px-2 py-1 border border-hairline text-oxford';btn.textContent='Arrêter';btn.onclick=()=>stopAllAudio();
    readingStatus.append(label,btn);document.body.append(readingStatus);
  }
  readingStatus.querySelector('[data-reading-status]').textContent=message;
}
function hideReadingStatus(){readingStatus?.remove();readingStatus=null;}
export async function speakText(text, voice = null, opts = {}) {
  if(!String(text||'').trim())return;
  stopAllAudio();const mySeq=appState.ttsSeqId,ctl=new AbortController();appState.ttsAbort=ctl;
  const externalAbort=()=>ctl.abort();if(opts.signal?.aborted)ctl.abort();else opts.signal?.addEventListener('abort',externalAbort,{once:true});
  let waiting=false;
  const progress=e=>{if(waiting&&mySeq===appState.ttsSeqId){const {message,percent}=e.detail;showReadingStatus(message+(percent===null?'':` ${percent} %`));}};
  window.addEventListener('lex-kokoro-status',progress);
  try{
    const plan=planTTSPlayback(text,voice);
    const ok=await playTTSParts(text,voice,{...opts,plan,signal:ctl.signal,
      onBuffering:(i,total)=>{waiting=true;showReadingStatus(i?`Préparation de la suite · ${i+1}/${total}`:'Préparation de la voix…');},
      onAudio:(a,i,total)=>{waiting=false;appState.activeTTSAudio=a;showReadingStatus(total>1?`Lecture · ${i+1}/${total}`:'Lecture audio');}
    });
    if(ok&&mySeq===appState.ttsSeqId)opts.onEnd?.();
  }catch(e){if(e.name!=='AbortError'&&mySeq===appState.ttsSeqId)toast(e.message,'err');}
  finally{window.removeEventListener('lex-kokoro-status',progress);opts.signal?.removeEventListener('abort',externalAbort);if(appState.ttsAbort===ctl)appState.ttsAbort=null;if(mySeq===appState.ttsSeqId){appState.activeTTSAudio=null;hideReadingStatus();}}
}
