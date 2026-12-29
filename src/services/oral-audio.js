import audioIndex from '../data/oral-audio-index.json' with {type:'json'};
import { ORAL_ACCENTS } from '../data/oral-lab.js';
import { selectRegionalVoice, AUDIO_RATES } from './oral-learning.js';
import { fetchTTSUrl, stopAllAudio } from './audio.js';
import { getApiKey } from './gemini.js';
import { stopPodcast } from '../components/podcast.js';

export const speechVoices=()=>{try{return globalThis.speechSynthesis?.getVoices()||[];}catch{return [];}};
const Ctx=()=>globalThis.AudioContext||globalThis.webkitAudioContext;
const buffers=new Map();
export function oralVoiceStatus(mode){
 if(mode==='offline')return 'Studio intégré · voix US synthétique (Flite), sans API';
 if(mode==='gemini-GB'||mode==='gemini-US')return getApiKey()?'Gemini TTS · voix synthétique, connexion et clé requises':'Clé Gemini absente · choisissez le studio intégré';
 const v=selectRegionalVoice(speechVoices(),mode);
 if(!v)return 'Aucune voix régionale correspondante sur cet appareil. Choisissez une autre voix ou écoutez les archives IDEA.';
 return v.name+' · '+v.lang+(v.localService?' · voix locale':' · service vocal de l’appareil, réseau possible');
}
export const speechOptions=()=>{
 const options=[['offline','Studio intégré (US)'],...ORAL_ACCENTS.map(x=>[x.id,x.label+' · appareil'])];
 if(getApiKey())options.push(['gemini-GB','Studio Gemini UK'],['gemini-US','Studio Gemini US']);
 return options;
};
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
 let seq=0,ctx=null,cleanup=null,closed=false;
 function stop(){seq++;const c=cleanup;cleanup=null;c?.();}
 async function play(id,text,mode='offline',rate=1){
  stop();if(closed)return false;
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
   timer=setTimeout(cancel,180000);
   const still=()=>!settled&&!closed&&token===seq;
   (async()=>{
    try{
     if(mode==='offline'){
      const asset=audioIndex[id],AudioContext=Ctx();
      if(!asset||!AudioContext)return finish(false);
      ctx??=new AudioContext();if(ctx.state==='suspended')await ctx.resume();
      const b=await decode(ctx,asset.bank,aborter.signal);if(!still())return;
      if(asset.start+asset.duration>b.duration+.1)return finish(false);
      source=ctx.createBufferSource();source.buffer=b;source.playbackRate.value=speed;source.connect(ctx.destination);
      source.onended=()=>finish(true);source.start(0,asset.start,Math.min(asset.duration,b.duration-asset.start));
      return;
     }
     if(mode==='gemini-GB'||mode==='gemini-US'){
      if(!getApiKey())return finish(false);
      const url=await fetchTTSUrl(text,mode==='gemini-GB'?'Aoede':'Kore',aborter.signal);if(!still())return;
      media=new Audio(url);media.playbackRate=speed;media.onended=()=>finish(true);media.onerror=()=>finish(false);await media.play();return;
     }
     const v=selectRegionalVoice(speechVoices(),mode);
     if(!v||!globalThis.SpeechSynthesisUtterance||!globalThis.speechSynthesis)return finish(false);
     utterance=new SpeechSynthesisUtterance(text);utterance.voice=v;utterance.lang=v.lang;utterance.rate=speed;
     utterance.onend=()=>finish(true);utterance.onerror=()=>finish(false);globalThis.speechSynthesis.speak(utterance);
    }catch{finish(false);}
   })();
  });
 }
 function close(){closed=true;stop();if(ctx){ctx.close().catch(()=>{});ctx=null;}}
 return {play,stop,close};
}
export {audioIndex};
