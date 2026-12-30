// LexAscend — services/audio.js
import { GEMINI_TTS_FALLBACK, GEMINI_TTS_MODEL } from "../config/settings.js";
import { fetchWithBackoff, getApiKey } from "./gemini.js";
import { saveState } from "./storage.js";
import { appState } from "../state/store.js";
import { buildTTSRequest, readTTSResponse, VOICE_PROFILES, GEMINI_INTERACTIONS_ENDPOINT, TTS_REVISION } from './voice-policy.js';
import { readAudioPreferences,kokoroVoiceFor,kokoroRegion,kokoroMode,KOKORO_REVISION } from './kokoro-policy.js';
import { synthesizeKokoro } from './kokoro.js';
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
      const req = indexedDB.open('lexascend_tts_v1', 1);
      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('clips')) d.createObjectStore('clips', { keyPath: 'key' });
      };
      req.onsuccess = (e) => resolve(e.target.result);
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
    const cnt = st.count();
    cnt.onsuccess = () => {
      if (cnt.result > 45) {
        const all = st.getAll();
        all.onsuccess = () => (all.result || []).sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(0, cnt.result - 40).forEach(it => st.delete(it.key));
      }
    };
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

export async function fetchTTSUrl(text, voice = null, signal = null, options = {}) {
  const explicitLocal=kokoroMode(voice),explicitGemini=typeof voice==='string'&&voice.startsWith('gemini:');
  const prefs=readAudioPreferences(),provider=options.provider||(explicitLocal?'kokoro':explicitGemini?'gemini':prefs.engine);
  const requested=explicitGemini?voice.slice(7):voice;
  const chosen=options.accent?(requested||VOICE_PROFILES[options.accent]?.voice):resolveVoice(requested);
  const region=options.accent||(explicitLocal?kokoroRegion(explicitLocal):chosen==='Aoede'||chosen==='Charon'?'GB':'US');
  const clean = String(text || '').trim();
  if (!clean) throw new Error('Texte vide.');
  if (clean.length>24000) throw Error('Texte trop long pour un extrait ; découpez-le en segments.');
  if (!VOICE_PROFILES[region]||!chosen) throw Error('Voix ou accent inconnu.');
  const localVoice=provider==='kokoro'?kokoroVoiceFor(explicitLocal||null,region,prefs):null;
  const key = localVoice?`${KOKORO_REVISION}::${localVoice}::${clean}`:`${TTS_REVISION}::${GEMINI_TTS_MODEL}::${region}::${chosen}::${clean}`;
  if (signal?.aborted) throw new DOMException('Lecture arrêtée', 'AbortError');
  if (appState.ttsCache.has(key)) return appState.ttsCache.get(key);
  const cb = await idbGetTTS(key);
  if (signal?.aborted) throw new DOMException('Lecture arrêtée', 'AbortError');
  if (cb) { const u = URL.createObjectURL(cb); appState.ttsCache.set(key, u); return u; }
  if(localVoice){
    const blob=await synthesizeKokoro(clean,localVoice,signal);
    if(signal?.aborted)throw new DOMException('Lecture arrêtée','AbortError');
    if(!blob||blob.size<=44)throw Error('Extrait Kokoro incomplet.');
    const url=URL.createObjectURL(blob);appState.ttsCache.set(key,url);await idbSetTTS(key,blob);return url;
  }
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
  const url=URL.createObjectURL(blob);
  appState.ttsCache.set(key,url);await idbSetTTS(key,blob);
  return url;
}

export function stopAllAudio() {
  appState.ttsSeqId += 1;
  appState.ttsAbort?.abort();appState.ttsAbort=null;
  if (appState.activeTTSAudio) { try { appState.activeTTSAudio.pause(); } catch {} appState.activeTTSAudio = null; }
  if (appState.dictAudio) { try { appState.dictAudio.pause(); } catch {} }
  clearInterval(appState.dictProgressTimer);
}

export async function speakText(text, voice = null, opts = {}) {
  const chunks = splitTTSChunks(text, 1050);
  if (!chunks.length) return;
  stopAllAudio();
  const mySeq = appState.ttsSeqId;
  const ctl=new AbortController();appState.ttsAbort=ctl;
  const externalAbort=()=>ctl.abort();if(opts.signal?.aborted)ctl.abort();else opts.signal?.addEventListener('abort',externalAbort,{once:true});
  const chosen = resolveVoice(voice);
  try {
    for (let i = 0; i < chunks.length; i++) {
      if (mySeq !== appState.ttsSeqId) return;
      const url = await fetchTTSUrl(chunks[i], chosen, ctl.signal);
      if (mySeq !== appState.ttsSeqId) return;
      // Local inference is serialized; avoid duplicate speculative work.
      if (readAudioPreferences().engine==='gemini'&&!kokoroMode(chosen)&&i+1<chunks.length) fetchTTSUrl(chunks[i+1],chosen).catch(()=>{});
      const played=await new Promise((resolve) => {
        const a = new Audio(url);
        a.playbackRate = opts.rate || 1;
        appState.activeTTSAudio = a;
        a.preservesPitch=true;
        const done=ok=>{ctl.signal.removeEventListener('abort',cancel);a.onended=null;a.onerror=null;resolve(ok);};
        const cancel=()=>{a.pause();done(false);};if(ctl.signal.aborted){cancel();return;}ctl.signal.addEventListener('abort',cancel,{once:true});
        a.onended = ()=>done(true); a.onerror = ()=>done(false);
        a.play().catch(()=>done(false));
      });
      if(!played){if(ctl.signal.aborted)return;throw Error('Lecture audio interrompue. Si nécessaire, relancez l’extrait déjà généré.');}
    }
    if (opts.onEnd && mySeq === appState.ttsSeqId) opts.onEnd();
  } catch (e) { if (e.name !== 'AbortError' && mySeq === appState.ttsSeqId) toast(e.message, 'err'); } finally {opts.signal?.removeEventListener('abort',externalAbort);if(appState.ttsAbort===ctl)appState.ttsAbort=null;}
}
