import {plainArticle,moocPodcastText,cardPodcastText,commercialPodcastText} from '../data/audio-text.js';
// LexAscend — components/podcast.js
import { COMMERCIAL_AWARENESS } from "../data/culture.js";
import { planTTSPlayback, playTTSParts, stopAllAudio } from "../services/audio.js";
import { getArticles, getFlashcards, getMoocs } from "../state/content.js";
import { appState } from "../state/store.js";
import { $, setText } from "../utils/dom.js";
import { toast } from "../utils/feedback.js";

export function buildPodcastQueue(src = 'moocs') {
  if (src === 'essays') return getArticles().map(a => ({ meta:`ESSAI · ${a.tag}`, title:a.title, text:plainArticle(a.body) }));
  if (src === 'flashcards') { const cards=getFlashcards().filter(c=>c.kind!=='recall'); const m = cards.filter(c => appState.profile.fcStatus[c.id] === 'master'); const l = m.length ? m : cards.slice(0,15); return l.map(c => ({ meta:`FICHE · ${c.deck}`, title:c.en, text:cardPodcastText(c) })); }
  if (src === 'comm') return COMMERCIAL_AWARENESS.map(c => ({ meta:`BRIEFING · ${c.tag}`, title:c.title, text:commercialPodcastText(c) }));
  return getMoocs().flatMap(m => (m.lessons || []).map(l => ({ meta:`MOOC · ${m.title}`, title:l.t, text:moocPodcastText(m,l) })));
}

export function updateMediaSession(item) {
  try {
    if (!('mediaSession' in navigator) || !item) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: item.title, artist:'LexAscend Audio', album: item.meta });
    navigator.mediaSession.setActionHandler('play', () => { if (appState.podAudio?.paused) { appState.podPlaying = true; appState.podAudio.play().catch(()=>{}); setText('btn-pod-toggle','Pause'); } else playPodcastItem(); });
    navigator.mediaSession.setActionHandler('pause', () => pausePodcast());
    navigator.mediaSession.setActionHandler('previoustrack', () => { appState.podIdx -= 1; appState.podChunkIdx = 0; playPodcastItem(); });
    navigator.mediaSession.setActionHandler('nexttrack', () => { appState.podIdx += 1; appState.podChunkIdx = 0; playPodcastItem(); });
  } catch {}
}

// Pausing a playing segment preserves its position. Pausing while preparing
// cancels the pending work; resuming starts that segment, not the episode.
export function pausePodcast(){
  if(!appState.podAudio||appState.podAudio.ended){stopPodcast();return;}
  appState.podPlaying=false;appState.podAudio.pause();setText('btn-pod-toggle','Lecture');setText('pod-status','En pause');
}
export function stopPodcast(){
  appState.podController?.abort();appState.podController=null;appState.podPlaying=false;
  appState.podAudio?.pause();appState.podAudio=null;setText('btn-pod-toggle','Lecture');setText('pod-status','En pause');
}
export async function playPodcastItem(){
  if(!appState.podQueue.length)appState.podQueue=buildPodcastQueue($('pod-source')?.value||'moocs');
  if(appState.podIdx>=appState.podQueue.length)appState.podIdx=0;if(appState.podIdx<0)appState.podIdx=appState.podQueue.length-1;
  const item=appState.podQueue[appState.podIdx];if(!item)return;
  stopPodcast();stopAllAudio();
  const ctl=new AbortController();appState.podController=ctl;appState.podPlaying=true;
  const live=()=>appState.podController===ctl&&appState.podActive&&!ctl.signal.aborted;
  try{
    if(appState.podPlanItem!==item||!appState.podPlan||appState.podChunkIdx===0){appState.podPlanItem=item;appState.podPlan=planTTSPlayback(item.text);}
    const plan=appState.podPlan;appState.podChunks=plan.chunks;
    if(appState.podChunkIdx>=plan.chunks.length)appState.podChunkIdx=0;
    const start=appState.podChunkIdx,total=plan.chunks.length;
    setText('pod-meta',item.meta+' · '+(appState.podIdx+1)+'/'+appState.podQueue.length);setText('pod-title',item.title);setText('btn-pod-toggle','Pause');updateMediaSession(item);
    const ok=await playTTSParts(item.text,null,{plan:{...plan,chunks:plan.chunks.slice(start)},signal:ctl.signal,rate:appState.podSpeed,
      onBuffering:i=>{if(!live())return;appState.podAudio=null;appState.podChunkIdx=start+i;setText('pod-status','Préparation · '+(start+i+1)+'/'+total);},
      onAudio:(a,i)=>{if(!live())return;appState.podAudio=a;a.playbackRate=appState.podSpeed;setText('pod-status','Lecture '+appState.podSpeed+'× · '+(start+i+1)+'/'+total);}
    });
    if(ok&&live()&&appState.podPlaying){appState.podController=null;appState.podAudio=null;appState.podChunkIdx=0;appState.podIdx=(appState.podIdx+1)%appState.podQueue.length;playPodcastItem();}
  }catch(e){if(live()){stopPodcast();setText('pod-status','Indisponible');if(e.name!=='AbortError')toast(e.message,'err');}}
}
