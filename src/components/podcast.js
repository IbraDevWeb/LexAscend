import { readAudioPreferences } from '../services/kokoro-policy.js';
// LexAscend — components/podcast.js
import { COMMERCIAL_AWARENESS } from "../data/culture.js";
import { fetchTTSUrl, splitTTSChunks, stopAllAudio } from "../services/audio.js";
import { getArticles, getFlashcards, getMoocs } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, setText } from "../utils/dom.js";
import { toast } from "../utils/feedback.js";

export function buildPodcastQueue(src = 'moocs') {
  if (src === 'essays') return getArticles().map(a => ({ meta:`ESSAI · ${a.tag}`, title:a.title, text:a.body.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g,'$1') }));
  if (src === 'flashcards') { const m = getFlashcards().filter(c => appState.profile.fcStatus[c.id] === 'master'); const l = m.length ? m : getFlashcards().slice(0,15); return l.map(c => ({ meta:`FICHE · ${c.deck}`, title:c.en, text:`${c.en}. ${c.ex||c.fr}` })); }
  if (src === 'comm') return COMMERCIAL_AWARENESS.map(c => ({ meta:`BRIEFING · ${c.tag}`, title:c.title, text:`${c.title}. ${c.summary}` }));
  return getMoocs().flatMap(m => (m.lessons || []).map(l => ({ meta:`MOOC · ${m.title}`, title:l.t, text:`${m.title}, ${l.t}. ${l.body}` })));
}

export function updateMediaSession(item) {
  try {
    if (!('mediaSession' in navigator) || !item) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: item.title, artist:'LexAscend Audio', album: item.meta });
    navigator.mediaSession.setActionHandler('play', () => { if (appState.podAudio?.paused) { appState.podPlaying = true; appState.podAudio.play().catch(()=>{}); setText('btn-pod-toggle','Pause'); } else playPodcastItem(); });
    navigator.mediaSession.setActionHandler('pause', () => stopPodcast());
    navigator.mediaSession.setActionHandler('previoustrack', () => { appState.podIdx -= 1; appState.podChunkIdx = 0; playPodcastItem(); });
    navigator.mediaSession.setActionHandler('nexttrack', () => { appState.podIdx += 1; appState.podChunkIdx = 0; playPodcastItem(); });
  } catch {}
}

export function preloadNextPodcast() {
  if(readAudioPreferences().engine==='kokoro')return;
  const nextChunk = appState.podChunks[appState.podChunkIdx + 1];
  if (nextChunk) { if (appState.podPreloadKey !== nextChunk) { appState.podPreloadKey = nextChunk; fetchTTSUrl(nextChunk).catch(()=>{}); } return; }
  const nextItem = appState.podQueue[(appState.podIdx + 1) % Math.max(1, appState.podQueue.length)];
  if (nextItem) { const first = splitTTSChunks(nextItem.text, 1050)[0]; if (first && appState.podPreloadKey !== first) { appState.podPreloadKey = first; fetchTTSUrl(first).catch(()=>{}); } }
}

export function stopPodcast() { appState.podPlaying = false; if (appState.podAudio) { try { appState.podAudio.pause(); } catch {} } setText('btn-pod-toggle','Lecture'); setText('pod-status','En pause'); }

export async function playPodcastItem() {
  if (!appState.podQueue.length) appState.podQueue = buildPodcastQueue($('pod-source')?.value || 'moocs');
  if (appState.podIdx >= appState.podQueue.length) appState.podIdx = 0; if (appState.podIdx < 0) appState.podIdx = appState.podQueue.length - 1;
  const item = appState.podQueue[appState.podIdx]; if (!item) return;
  appState.podChunks = splitTTSChunks(item.text, 1050); if (appState.podChunkIdx >= appState.podChunks.length) appState.podChunkIdx = 0;
  stopAllAudio(); if (appState.podAudio) { try { appState.podAudio.pause(); } catch {} appState.podAudio = null; }
  setText('pod-meta', `${item.meta} · ${appState.podIdx+1}/${appState.podQueue.length}`);
  setText('pod-title', item.title); setText('pod-status', appState.podChunks.length>1?`Partie ${appState.podChunkIdx+1}/${appState.podChunks.length}…`:'Chargement…'); setText('btn-pod-toggle','Pause');
  appState.podPlaying = true; updateMediaSession(item);
  try {
    const url = await fetchTTSUrl(appState.podChunks[appState.podChunkIdx]);
    if (!appState.podActive || !appState.podPlaying) return;
    const a = new Audio(url); a.playbackRate = appState.podSpeed; appState.podAudio = a;
    a.onended = () => {
      if (!appState.podActive || !appState.podPlaying) return;
      if (appState.podChunkIdx + 1 < appState.podChunks.length) { appState.podChunkIdx += 1; playPodcastItem(); }
      else { appState.podChunkIdx = 0; appState.podIdx = (appState.podIdx + 1) % appState.podQueue.length; playPodcastItem(); }
    };
    await a.play();
    setText('pod-status', `Lecture ${appState.podSpeed}×${appState.podChunks.length>1?` (${appState.podChunkIdx+1}/${appState.podChunks.length})`:''}`);
    preloadNextPodcast();
  } catch (e) { appState.podPlaying = false; setText('pod-status','Indisponible'); setText('btn-pod-toggle','Lecture'); toast(e.message, 'err'); }
}
