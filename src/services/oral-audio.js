import { kokoroMode,kokoroRegion,kokoroSupported } from './kokoro-policy.js';
import { kokoroStatus } from './kokoro.js';
import audioIndex from '../data/oral-audio-index.json' with {type:'json'};
import naturalIndex from '../data/natural-studio-index.json' with {type:'json'};
import { ORAL_ACCENTS,speechTexts } from '../data/oral-lab.js';
import { cloudRegion,studioRegion,VOICE_PROFILES,voiceChoices,preferredVoice } from './voice-policy.js';
import { appState } from '../state/store.js';
import { selectRegionalVoice, AUDIO_RATES } from './oral-learning.js';
import { fetchTTSUrl, stopAllAudio } from './audio.js';
import { getApiKey } from './gemini.js';
import { stopPodcast } from '../components/podcast.js';

export const speechVoices=()=>{try{return globalThis.speechSynthesis?.getVoices()||[];}catch{return [];}};
const Ctx=()=>globalThis.AudioContext||globalThis.webkitAudioContext;
const buffers=new Map();
// A studio is advertised only when all original clips have been rendered.
const completeStudios=Object.fromEntries(Object.keys(VOICE_PROFILES).filter(r=>Object.keys(speechTexts()).every(id=>naturalIndex[r]?.[id])).map(r=>[r,true]));
export function speechOptions(){return voiceChoices(speechVoices(),getApiKey(),completeStudios,kokoroSupported());}
export function pickOralVoice(saved='auto'){return preferredVoice(speechOptions(),saved,appState.profile.accent);}
export function isVoiceAvailable(mode){return speechOptions().some(v=>v.id===mode&&v.available);}
export function oralVoiceStatus(mode){
 if(!mode||mode==='auto')return 'Sélectionnez une voix Kokoro UK/US (sans clé), Gemini ou une voix installée.';
 if(kokoroMode(mode))return 'Kokoro · '+(kokoroRegion(kokoroMode(mode))==='GB'?'UK':'US')+' · sans clé ni quota API. '+kokoroStatus().message;
 if(mode==='offline')return 'Secours US · Flite, voix robotique ancienne. Préférez le studio Gemini ou une voix de votre appareil.';
 if(cloudRegion(mode))return getApiKey()?'Synthèse Gemini · accent demandé, pas un locuteur natif garanti. Connexion et clé nécessaires au premier chargement.':'Clé Gemini absente · ajoutez-la dans Profil & Sauvegarde.';
 if(studioRegion(mode))return completeStudios[studioRegion(mode)]?'Studio préenregistré · synthèse Gemini, sans connexion après téléchargement.':'Studio préenregistré indisponible pour cet accent.';
 const v=selectRegionalVoice(speechVoices(),mode);
 if(!v)return 'Aucune voix correspondante installée. Utilisez Gemini ou les archives IDEA.';
 return v.name+' · '+v.lang+(v.localService?' · voix locale':' · service vocal de l’appareil, réseau possible');
}
async function decode(ctx,bank,signal){
 if(buffers.has(bank))return buffers.get(bank);
 const url=new URL(import.meta.env.BASE_URL+'media/oral/'+bank,document.baseURI);
 const r=await fetch(url,{signal,credentials:'same-origin'});if(!r.ok)throw Error('Fichier audio indisponible.');
 const buffer=await ctx.decodeAudioData(await r.arrayBuffer());
 buffers.set(bank,buffer);while(buffers.size>3)buffers.delete(buffers.keys().next().value);
 return buffer;
}
// Every successful completion is tied to an actual media ended callback.
// Stopping, leaving, rejection or a timeout always resolves false.
export function createOralPlayer(){
 let seq=0,ctx=null,cleanup=null,closed=false,lastError='';
 function stop(){seq++;const c=cleanup;cleanup=null;c?.();}
 async function play(id,text,mode='',rate=1){
  stop();lastError='';if(closed)return false;
  if(!mode){lastError=oralVoiceStatus('');return false;}
  if(!isVoiceAvailable(mode)){lastError=oralVoiceStatus(mode);return false;}
  stopPodcast();stopAllAudio();
  const token=seq,speed=AUDIO_RATES.includes(rate)?rate:1;
  return new Promise(resolve=>{
   let source=null,media=null,utterance=null,aborter=new AbortController(),timer=null,settled=false;
   const finish=ok=>{
    if(settled)return;settled=true;clearTimeout(timer);
    if(cleanup===cancel)cleanup=null;
    aborter.abort();
    if(source){source.onended=null;try{source.stop();}catch{}try{source.disconnect();}catch{}}
    if(media){media.onended=null;media.onerror=null;media.pause();}
    if(utterance){utterance.onend=null;utterance.onerror=null;if(!ok)globalThis.speechSynthesis?.cancel();}
    resolve(Boolean(ok)&&!closed&&token===seq);
   };
   const cancel=()=>finish(false);cleanup=cancel;
   timer=setTimeout(()=>{lastError='Délai de génération ou d’écoute dépassé. Réessayez.';cancel();},180000);
   const still=()=>!settled&&!closed&&token===seq;
   (async()=>{
    try{
     if(mode==='offline'||studioRegion(mode)){
      const asset=mode==='offline'?audioIndex[id]:naturalIndex[studioRegion(mode)]?.[id],AudioContext=Ctx();
      if(!asset||!AudioContext)throw Error('Extrait hors ligne indisponible.');
      ctx??=new AudioContext();if(ctx.state==='suspended')await ctx.resume();
      const b=await decode(ctx,asset.bank,aborter.signal);if(!still())return;
      if(asset.start+asset.duration>b.duration+.1)throw Error('Extrait audio incomplet.');
      source=ctx.createBufferSource();source.buffer=b;source.playbackRate.value=speed;source.connect(ctx.destination);
      source.onended=()=>finish(true);source.start(0,asset.start,Math.min(asset.duration,b.duration-asset.start));
      return;
     }
     if(cloudRegion(mode)||kokoroMode(mode)){
      const local=kokoroMode(mode),region=local?kokoroRegion(local):cloudRegion(mode);
      const url=await fetchTTSUrl(text,local?mode:VOICE_PROFILES[region].voice,aborter.signal,{accent:region,provider:local?'kokoro':'gemini'});if(!still())return;
      media=new Audio(url);media.playbackRate=speed;media.preservesPitch=true;media.onended=()=>finish(true);media.onerror=()=>{lastError='Le fichier vocal n’a pas pu être lu.';finish(false);};await media.play();return;
     }
     const v=selectRegionalVoice(speechVoices(),mode);
     if(!v||!globalThis.SpeechSynthesisUtterance||!globalThis.speechSynthesis)throw Error(oralVoiceStatus(mode));
     utterance=new SpeechSynthesisUtterance(text);utterance.voice=v;utterance.lang=v.lang;utterance.rate=speed;
     utterance.onend=()=>finish(true);utterance.onerror=()=>{lastError='Le moteur vocal de cet appareil a interrompu la lecture.';finish(false);};globalThis.speechSynthesis.speak(utterance);
    }catch(e){if(still())lastError=e?.name==='AbortError'?'Lecture arrêtée.':e?.message||'La lecture a échoué.';finish(false);}
   })();
  });
 }
 function close(){closed=true;stop();if(ctx){ctx.close().catch(()=>{});ctx=null;}}
 return {play,stop,close,error:()=>lastError};
}
export {audioIndex};
