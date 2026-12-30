// English voice IDs published by Kokoro 82M v1.0; never substitute a regional accent.
export const KOKORO_MODEL='onnx-community/Kokoro-82M-v1.0-ONNX';
export const KOKORO_REVISION='kokoro-v1-q8-1';
const groups={af:['heart','alloy','aoede','bella','jessica','kore','nicole','nova','river','sarah','sky'],am:['adam','echo','eric','fenrir','liam','michael','onyx','puck','santa'],bf:['alice','emma','isabella','lily'],bm:['daniel','fable','george','lewis']};
export const KOKORO_VOICES=Object.freeze(Object.entries(groups).flatMap(([prefix,names])=>names.map(name=>Object.freeze({id:prefix+'_'+name,name:name[0].toUpperCase()+name.slice(1),region:prefix[0]==='b'?'GB':'US',gender:prefix[1]==='f'?'Femme':'Homme'}))));
export const isKokoroVoice=id=>KOKORO_VOICES.some(v=>v.id===id);
export const kokoroMode=mode=>typeof mode==='string'&&mode.startsWith('kokoro-')&&isKokoroVoice(mode.slice(7))?mode.slice(7):null;
export const kokoroRegion=id=>KOKORO_VOICES.find(v=>v.id===id)?.region||null;
export const KOKORO_DEFAULTS={GB:'bf_emma',US:'af_heart'};
const prefsKey='lexascend_audio_preferences_v1';
export function readAudioPreferences(){
 let value={};try{value=JSON.parse(localStorage.getItem(prefsKey)||'{}')||{};}catch{}
 return {engine:value.engine==='gemini'?'gemini':'kokoro',GB:kokoroRegion(value.GB)==='GB'?value.GB:KOKORO_DEFAULTS.GB,US:kokoroRegion(value.US)==='US'?value.US:KOKORO_DEFAULTS.US};
}
export function saveAudioPreferences(value){try{localStorage.setItem(prefsKey,JSON.stringify(value));return true;}catch{return false;}}
export const kokoroSupported=()=>typeof Worker!=='undefined'&&typeof WebAssembly!=='undefined';
export function kokoroVoiceFor(requested,region,prefs=readAudioPreferences()){
 if(isKokoroVoice(requested)){if(region&&kokoroRegion(requested)!==region)throw Error('Cette voix Kokoro ne correspond pas à l’accent demandé.');return requested;}
 if(region!=='GB'&&region!=='US')throw Error('Kokoro propose uniquement les accents UK et US. Choisissez un autre moteur pour cet accent.');
 return prefs[region]||KOKORO_DEFAULTS[region];
}
// Limit by characters, not just punctuation, because the model tokenizer truncates long inputs.
// Keep every non-whitespace character, including quotations and numbers.
export function splitKokoroText(text,max=180){
 const clean=String(text||'').trim().replace(/\s+/gu,' ');if(!clean)return [];
 const result=[];let rest=clean;
 while(rest.length>max){const head=rest.slice(0,max+1);let end=Math.max(...Array.from(head.matchAll(/[.!?;:]\s/g),m=>m.index+1),0);if(end<max*.4)end=head.lastIndexOf(' ',max);if(end<1)end=max;result.push(rest.slice(0,end).trim());rest=rest.slice(end).trim();}
 if(rest)result.push(rest);return result;
}
export function samplesToWav(parts,sampleRate=24000){
 const count=parts.reduce((n,p)=>n+p.length,0);if(!count)throw Error('Kokoro a renvoyé un extrait vide.');
 const raw=new ArrayBuffer(44+count*2),view=new DataView(raw);const ascii=(i,s)=>{for(const c of s)view.setUint8(i++,c.charCodeAt(0));};
 ascii(0,'RIFF');view.setUint32(4,36+count*2,true);ascii(8,'WAVE');ascii(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);ascii(36,'data');view.setUint32(40,count*2,true);
 let i=44,peak=0;for(const p of parts)for(const value of p){if(!Number.isFinite(value))throw Error('Audio Kokoro invalide.');const x=Math.max(-1,Math.min(1,value));peak=Math.max(peak,Math.abs(x));view.setInt16(i,Math.round(x*(x<0?32768:32767)),true);i+=2;}
 if(!peak)throw Error('Kokoro a renvoyé un extrait silencieux.');return new Blob([raw],{type:'audio/wav'});
}
