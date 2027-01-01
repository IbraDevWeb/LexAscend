import {isOffline} from './connectivity.js';
import { kokoroSupported } from './kokoro-policy.js';
let worker=null,sequence=0,state={message:'Kokoro · à préparer au premier usage.',percent:null},pending=new Map();
export const kokoroStatus=()=>state;
function report(message,percent=null){if(state.message===message&&state.percent===percent)return;state={message,percent};if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('lex-kokoro-status',{detail:state}));}
const abortError=()=>new DOMException('Lecture arrêtée','AbortError');
function reset(message){worker?.terminate();worker=null;for(const job of pending.values())job.finish(false,Error(message));pending.clear();report(message);}
function getWorker(){
 if(!kokoroSupported())throw Error('Kokoro n’est pas pris en charge sur ce navigateur.');
 if(worker)return worker;
 worker=new Worker(new URL('./kokoro-worker.js',import.meta.url),{type:'module'});
 worker.onmessage=({data})=>{
  if(data.type==='progress'){report(data.message,data.percent);return;}
  const job=pending.get(data.id);if(!job)return;
  if(data.type==='done'){report('Kokoro · prêt.');job.finish(true,data.blob);}
  else if(data.type==='error'){reset('Kokoro indisponible : '+data.message+(isOffline()?' Préparez le moteur et cette voix en ligne, ou utilisez les extraits téléchargés.':' Réessayez en Wi-Fi ou choisissez Gemini.'));}
 };
 worker.onerror=()=>reset('Le moteur Kokoro s’est interrompu. Réessayez ou choisissez Gemini.');return worker;
}
function request(type,{text,voice,voices,signal}={}){
 if(signal?.aborted)return Promise.reject(abortError());
 return new Promise((resolve,reject)=>{
  let w;try{w=getWorker();}catch(e){reject(e);return;}
  const id=++sequence;
  const finish=(ok,result)=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);pending.delete(id);ok?resolve(result):reject(result);};
  const cancel=()=>{w.postMessage({type:'cancel',id});finish(false,abortError());};
  const timer=setTimeout(()=>reset('Kokoro : délai dépassé. Réessayez avec une connexion stable ou un extrait plus court.'),300000);
  pending.set(id,{finish});signal?.addEventListener('abort',cancel,{once:true});
  w.postMessage({id,type,text,voice,voices});
 });
}
export const prepareKokoro=(voices=[])=>request('prepare',{voices});
export const synthesizeKokoro=(text,voice,signal)=>request('generate',{text,voice,signal});
