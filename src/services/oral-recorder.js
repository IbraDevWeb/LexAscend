import { prepareClip } from './assessment-audio.js';
export function createOralRecorder({onState,onClip,onError}){
 let generation=0,stream=null,recorder=null,timer=null,url=null,disposed=false;
 const release=()=>{clearTimeout(timer);timer=null;stream?.getTracks().forEach(x=>x.stop());stream=null;};
 const revoke=()=>{if(url){URL.revokeObjectURL(url);url=null;}};
 function cancel(){generation++;if(recorder&&recorder.state!=='inactive')try{recorder.stop();}catch{}recorder=null;release();revoke();}
 async function start(){
  if(disposed||recorder)return;cancel();const id=generation;
  if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder){onError('Microphone non disponible ici. Utilisez HTTPS ou localhost avec un appareil compatible.');return;}
  onState('requesting');
  try{
   const mic=await navigator.mediaDevices.getUserMedia({audio:true});
   if(disposed||id!==generation){mic.getTracks().forEach(x=>x.stop());return;}
   stream=mic;const chunks=[];recorder=new MediaRecorder(mic);const current=recorder;
   current.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
   current.onerror=()=>{if(id===generation){cancel();onError('Échec de l’enregistrement.');}};
   current.onstop=async()=>{
    const blob=new Blob(chunks,{type:current.mimeType||'audio/webm'});
    if(id!==generation||disposed)return;recorder=null;release();onState('checking');
    try{const clip=await prepareClip(blob,1,46);if(id!==generation||disposed)return;url=URL.createObjectURL(clip.blob);onClip({url,duration:clip.duration});}
    catch(e){if(id===generation&&!disposed)onError(e.message||'Audio invalide.');}
   };
   current.start();onState('recording');timer=setTimeout(()=>{if(current.state==='recording')current.stop();},45000);
  }catch{if(id===generation&&!disposed){cancel();onError('Microphone refusé ou indisponible. Aucun enregistrement sauvegardé.');}}
 }
 function stop(){if(recorder?.state==='recording')recorder.stop();}
 function close(){disposed=true;cancel();}
 return {start,stop,cancel,close};
}
