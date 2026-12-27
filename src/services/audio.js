// LexAscend — services/audio.js
import { GEMINI_TTS_FALLBACK, GEMINI_TTS_MODEL } from "../config/settings.js";
import { fetchWithBackoff, geminiEndpoint } from "./gemini.js";
import { saveState } from "./storage.js";
import { appState } from "../state/store.js";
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
  if (isRiff || mime.includes('wav')) return new Blob([bytes], { type:'audio/wav' });
  if (mime.includes('mpeg') || mime.includes('mp3')) return new Blob([bytes], { type:'audio/mpeg' });
  return pcm16ToWavBlob(b64);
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

export async function fetchTTSUrl(text, voice = null, signal = null) {
  const chosen = resolveVoice(voice);
  const clean = String(text || '').trim().slice(0, 1200);
  if (!clean) throw new Error('Texte vide.');
  const key = `v38::${chosen}::${clean}`;
  if (appState.ttsCache.has(key)) return appState.ttsCache.get(key);
  const cb = await idbGetTTS(key);
  if (cb) { const u = URL.createObjectURL(cb); appState.ttsCache.set(key, u); return u; }
  const isUK = chosen === 'Aoede' || chosen === 'Charon';
  const ttsStyle = isUK
    ? 'Clear, articulate British English accent, London law firm tone, natural measured pace.'
    : 'Clear, articulate General American English accent, New York law firm tone, natural measured pace.';
  const reqBody = {
    contents:[{ role:'user', parts:[{ text: clean, speechMetadata:{ style: ttsStyle } }] }],
    generationConfig:{ responseModalities:['AUDIO'], speechConfig:{ voiceConfig:{ prebuiltVoiceConfig:{ voiceName: chosen } } } }
  };
  let res = await fetchWithBackoff(geminiEndpoint(GEMINI_TTS_MODEL), {
    method:'POST', headers:{ 'Content-Type':'application/json' }, signal, body: JSON.stringify(reqBody)
  });
  if (res.status === 404) {
    res = await fetchWithBackoff(geminiEndpoint(GEMINI_TTS_FALLBACK), {
      method:'POST', headers:{ 'Content-Type':'application/json' }, signal, body: JSON.stringify(reqBody)
    });
  }
  if (!res.ok) {
    const hint = (res.status === 400 || res.status === 401 || res.status === 403)
      ? ' Vérifiez votre clé API Google AI Studio dans Profil & Sauvegarde.'
      : '';
    throw new Error(`Audio studio indisponible (${res.status}).${hint}`);
  }
  const data = await res.json();
  const partData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  const b64 = partData?.data;
  if (!b64) throw new Error('Flux audio vide.');
  const blob = b64ToAudioBlob(b64, partData?.mimeType);
  const url = URL.createObjectURL(blob);
  appState.ttsCache.set(key, url); idbSetTTS(key, blob);
  return url;
}

export function stopAllAudio() {
  appState.ttsSeqId += 1;
  if (appState.activeTTSAudio) { try { appState.activeTTSAudio.pause(); } catch {} appState.activeTTSAudio = null; }
  if (appState.dictAudio) { try { appState.dictAudio.pause(); } catch {} }
  clearInterval(appState.dictProgressTimer);
}

export async function speakText(text, voice = null, opts = {}) {
  const chunks = splitTTSChunks(text, 1050);
  if (!chunks.length) return;
  stopAllAudio();
  const mySeq = appState.ttsSeqId;
  const chosen = resolveVoice(voice);
  try {
    for (let i = 0; i < chunks.length; i++) {
      if (mySeq !== appState.ttsSeqId) return;
      const url = await fetchTTSUrl(chunks[i], chosen, opts.signal || null);
      if (mySeq !== appState.ttsSeqId) return;
      // Prefetch next chunk in background
      if (i + 1 < chunks.length) fetchTTSUrl(chunks[i + 1], chosen).catch(() => {});
      await new Promise((resolve) => {
        const a = new Audio(url);
        a.playbackRate = opts.rate || 1;
        appState.activeTTSAudio = a;
        a.onended = resolve; a.onerror = resolve;
        a.play().catch(resolve);
      });
    }
    if (opts.onEnd && mySeq === appState.ttsSeqId) opts.onEnd();
  } catch (e) { if (e.name !== 'AbortError' && mySeq === appState.ttsSeqId) toast(e.message, 'err'); }
}
