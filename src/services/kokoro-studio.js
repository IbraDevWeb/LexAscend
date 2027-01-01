import {pinnedStudioIndex,pinnedStudioBank} from './studio-offline.js';
import expected from '../data/kokoro-offline-catalog.json' with {type:'json'};
import studio from '../data/kokoro-studio.json' with {type:'json'};
import { KOKORO_REVISION } from './kokoro-policy.js';
import {STUDIO_VOICES,STUDIO_REVISION,validStudioEntry} from './kokoro-library-policy.js';
import {normalizeAudioText as normalize} from '../data/audio-text.js';
const banks=new Map(),indices=new Map();
function entry(text,voice){const entries=studio.revision===KOKORO_REVISION&&studio.voices?.[voice],key=normalize(text);return entries&&Object.hasOwn(entries,key)?entries[key]:null;}
export const hasStudioClip=(text,voice)=>Boolean(entry(text,voice));
function url(path){return new URL(import.meta.env.BASE_URL+'media/'+path,document.baseURI);}
function makeAbortError(){return new DOMException('Lecture arrêtée','AbortError');}
async function boundedFetch(path,timeout=5000,options={},body='blob'){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);
 try{const response=await fetch(url(path),{credentials:'same-origin',...options,signal:ctl.signal});if(!response.ok)throw Error('Studio indisponible.');return await response[body]();}
 finally{clearTimeout(timer);}
}
// Only the selected default voice's small manifest is fetched, once per tab.
// Do not delay playback indefinitely on a failed or incomplete deployment.
async function libraryIndex(voice){
 if(!STUDIO_VOICES.includes(voice))return null;
 const cached=indices.get(voice);if(cached&&cached.until>Date.now())return cached.promise;
 const record={until:Infinity,promise:null};
 record.promise=boundedFetch('kokoro-library/'+voice+'.json',3500,{cache:'no-cache'},'json').then(data=>{
   if(data.revision!==STUDIO_REVISION||data.voice!==voice||!data.entries||typeof data.entries!=='object')throw Error('Index audio incompatible.');
   return data.entries;
 }).catch(()=>{record.until=Date.now()+60000;return null;});
 indices.set(voice,record);return record.promise;
}
async function getBank(path,voice){
 let pending=banks.get(path);
 if(!pending){
   pending=(path.startsWith('kokoro-library/')?pinnedStudioBank(path.split('/').pop(),voice).then(blob=>blob||boundedFetch(path,12000)):boundedFetch(path,12000)).catch(e=>{banks.delete(path);throw e;});
   banks.set(path,pending);while(banks.size>4)banks.delete(banks.keys().next().value);
 }
 return pending;
}
export async function getStudioClip(text,voice,signal){
 if(signal?.aborted)throw makeAbortError();
 const key=normalize(text),old=entry(text,voice),pinned=await pinnedStudioIndex(voice);
 if(signal?.aborted)throw makeAbortError();
 async function read(e,folder){
   const [file,start,length]=e,path=folder+file;
   try{
     const bank=await getBank(path,voice);
     if(signal?.aborted)throw makeAbortError();
     if(start+length>bank.size)throw Error('Banque audio incomplète.');
     return bank.slice(start,start+length,'audio/mpeg');
   }catch(e){banks.delete(path);if(signal?.aborted)throw makeAbortError();return null;}
 }
 // A user-installed, verified pack must win over the legacy preview bank,
 // including texts that appear in both. The old bank remains a fallback.
 const local=pinned&&Object.hasOwn(pinned,key)?pinned[key]:null;
 if(validStudioEntry(local,voice)){
   const clip=await read(local,'kokoro-library/');
   if(clip)return clip;
 }
 if(old&&/^[a-z_]+-\d+\.mp3$/.test(old[0])&&Number.isInteger(old[1])&&old[1]>=0&&Number.isInteger(old[2])&&old[2]>44){
   const clip=await read(old,'kokoro/');
   if(clip)return clip;
 }
 const index=await libraryIndex(voice);
 if(signal?.aborted)throw makeAbortError();
 const e=index&&Object.hasOwn(index,key)?index[key]:null;
 return validStudioEntry(e,voice)?read(e,'kokoro-library/'):null;
}

export async function studioCoverage(){
 try{
  const c=await boundedFetch('kokoro-library/coverage.json',3500,{cache:'no-cache'},'json');
  if(!Number.isInteger(c.segments)||c.segments<=0||!Number.isInteger(c.coverage?.bf_emma)||!Number.isInteger(c.coverage?.af_heart)||Object.values(c.coverage).some(n=>n<0||n>c.segments))return null;
  const total=expected.segments,GB=Math.min(total,c.coverage.bf_emma),US=Math.min(total,c.coverage.af_heart);
  const complete=c.complete===true&&c.digest===expected.digest&&c.segments===total&&c.coverage.bf_emma===total&&c.coverage.af_heart===total;
  return {total,GB,US,complete};
 }catch{return null;}
}
