import { KokoroTTS } from 'kokoro-js';
import { env } from '@huggingface/transformers';
import { KOKORO_MODEL,isKokoroVoice,splitKokoroText,samplesToWav } from './kokoro-policy.js';
// v3.8.1 is locked in package-lock.json. Cache the exact runtime independently
// of the app shell; it must not be downloaded during an ordinary PWA update.
const runtimeBase='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const status=(message,percent=null)=>self.postMessage({type:'progress',message,percent});
async function runtimeFile(filename,type){
 const url=runtimeBase+filename;let cache;try{cache=await caches.open('lexascend-kokoro-runtime-3.8.1');}catch{}
 let res=await cache?.match(url);if(!res){if(self.navigator.onLine===false)throw Error('Moteur non téléchargé : préparez Kokoro en ligne dans Profil & Sauvegarde.');res=await fetch(url);if(!res.ok)throw Error('Téléchargement du moteur vocal impossible ('+res.status+').');if(cache)try{await cache.put(url,res.clone());}catch{}}
 return URL.createObjectURL(new Blob([await res.arrayBuffer()],{type}));
}
let engine=null,chain=Promise.resolve();
const cancelled=new Set();
async function load(){
 if(engine)return engine;
 status('Préparation du moteur local…');
 env.allowLocalModels=false;env.useBrowserCache=true;
 // A static Pages site has no cross-origin isolation headers. One WASM thread
 // in a dedicated worker avoids blocking the interface or requiring WebGPU.
 env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
 const mjs=await runtimeFile('ort-wasm-simd-threaded.jsep.mjs','text/javascript');
 const wasm=await runtimeFile('ort-wasm-simd-threaded.jsep.wasm','application/wasm');
 env.backends.onnx.wasm.wasmPaths={mjs,wasm};
 try{engine=await KokoroTTS.from_pretrained(KOKORO_MODEL,{dtype:'q8',device:'wasm',progress_callback:p=>{
  if(p.status==='progress'&&p.file?.endsWith('.onnx'))status('Téléchargement du modèle Kokoro…',Number.isFinite(p.progress)?Math.round(p.progress):null);
  else if(p.status==='initiate')status('Chargement des ressources vocales…');
 }});status('Moteur Kokoro chargé.');return engine;}finally{URL.revokeObjectURL(mjs);URL.revokeObjectURL(wasm);}
}
self.onmessage=({data})=>{
 if(data.type==='cancel'){cancelled.add(data.id);return;}
 const {id,type,text,voice,voices}=data;
 chain=chain.catch(()=>{}).then(async()=>{
  try{
   if(cancelled.has(id))return;
   const tts=await load();if(cancelled.has(id))return;
   if(type==='prepare'){for(const v of [...new Set(voices||[])].filter(isKokoroVoice)){if(cancelled.has(id))return;status('Préparation de la voix '+v+'…');await tts.generate('Hello.',{voice:v,speed:1});}self.postMessage({id,type:'done'});return;}
   if(type!=='generate'||!isKokoroVoice(voice))throw Error('Voix Kokoro invalide.');
   const chunks=splitKokoroText(text),parts=[];
   if(!chunks.length)throw Error('Texte vide.');
   for(let i=0;i<chunks.length;i++){
    if(cancelled.has(id))return;
    status(`Synthèse locale · ${i+1}/${chunks.length}`);
    const audio=await tts.generate(chunks[i],{voice,speed:1});
    if(audio.sampling_rate!==24000)throw Error('Fréquence audio Kokoro inattendue.');
    parts.push(audio.audio);
   }
   if(cancelled.has(id))return;
   self.postMessage({id,type:'done',blob:samplesToWav(parts)});status('Kokoro · prêt.');
  }catch(error){if(!cancelled.has(id))self.postMessage({id,type:'error',message:error?.message||'Synthèse locale impossible.'});}finally{cancelled.delete(id);}
 });
};
