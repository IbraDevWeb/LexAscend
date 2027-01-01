import {requireNetwork} from './connectivity.js';
// LexAscend — services/gemini.js
import { APIKEY_STORAGE, GEMINI_TEXT_FALLBACK, GEMINI_TEXT_MODEL } from "../config/settings.js";

export const getApiKey = () => { try { return (localStorage.getItem(APIKEY_STORAGE) || '').trim(); } catch { return ''; } };

export const geminiEndpoint = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(getApiKey())}`;

export async function fetchWithBackoff(url, opts, tries = 2) {
  let lastErr = null;
  for (let i = 0; i <= tries; i++) {
    requireNetwork('Gemini');
    try {
      const res = await fetch(url, opts);
      if (res.status === 429 || res.status >= 500) { await new Promise(r => setTimeout(r, 600 * (i + 1))); lastErr = new Error(`HTTP ${res.status}`); continue; }
      return res;
    } catch (e) { if (e.name === 'AbortError') throw e; requireNetwork('Gemini'); lastErr = e; await new Promise(r => setTimeout(r, 400 * (i + 1))); }
  }
  throw lastErr || new Error('Réseau indisponible.');
}

export async function callGemini({ parts, system = '', json = false, signal = null }) {
  const body = { contents:[{ role:'user', parts }] };
  if (system) body.systemInstruction = { parts:[{ text: system }] };
  if (json) body.generationConfig = { responseMimeType:'application/json' };
  let res = await fetchWithBackoff(geminiEndpoint(GEMINI_TEXT_MODEL), { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body), signal });
  if (res.status === 404) res = await fetchWithBackoff(geminiEndpoint(GEMINI_TEXT_FALLBACK), { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body), signal });
  if (!res.ok) {
    const hint = (res.status === 400 || res.status === 401 || res.status === 403)
      ? ' Ajoutez ou vérifiez votre clé gratuite Google AI Studio dans Profil & Sauvegarde.'
      : '';
    throw new Error(`API Gemini indisponible (${res.status}).${hint}`);
  }
  const data = await res.json();
  const txt = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  if (!txt) throw new Error('Réponse Gemini vide.');
  return txt;
}
