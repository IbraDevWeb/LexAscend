import studio from '../data/kokoro-studio.json' with {type:'json'};
import { KOKORO_REVISION } from './kokoro-policy.js';
const normalize=text=>String(text||'').trim().replace(/\s+/gu,' ');
const banks=new Map();
function entry(text,voice){const entries=studio.revision===KOKORO_REVISION&&studio.voices?.[voice],key=normalize(text);return entries&&Object.hasOwn(entries,key)?entries[key]:null;}
export const hasStudioClip=(text,voice)=>Boolean(entry(text,voice));
export async function getStudioClip(text,voice,signal){
 const e=entry(text,voice);if(!e)return null;
 const [file,start,length]=e;
 if(!/^[a-z_]+-\d+\.mp3$/.test(file)||!Number.isInteger(start)||start<0||!Number.isInteger(length)||length<=0)return null;
 try{
  let pending=banks.get(file);
  if(!pending){pending=fetch(new URL(import.meta.env.BASE_URL+'media/kokoro/'+file,document.baseURI),{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Studio indisponible.');return r.blob();});banks.set(file,pending);while(banks.size>4)banks.delete(banks.keys().next().value);}
  const bank=await pending;if(signal?.aborted)throw new DOMException('Lecture arrêtée','AbortError');
  if(start+length>bank.size)throw Error('Banque audio incomplète.');
  return bank.slice(start,start+length,'audio/mpeg');
 }catch(e){banks.delete(file);if(e.name==='AbortError')throw e;return null;}
}
