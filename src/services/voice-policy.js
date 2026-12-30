import { KOKORO_VOICES,readAudioPreferences,KOKORO_DEFAULTS } from './kokoro-policy.js';
import { ORAL_ACCENTS } from '../data/oral-lab.js';
import { selectRegionalVoice } from './oral-learning.js';

// Accent instructions describe one learning model, not an entire region.
export const VOICE_PROFILES=Object.freeze({
 GB:{voice:'Aoede',accent:'contemporary standard Southern British English (England), non-rhotic, natural British vowel contrasts'},
 US:{voice:'Kore',accent:'General American English, rhotic, natural American vowel contrasts and connected speech'},
 IE:{voice:'Callirrhoe',accent:'contemporary Irish English from Dublin, with a light natural rhotic Irish accent'},
 AU:{voice:'Puck',accent:'contemporary General Australian English, non-rhotic, characteristic Australian diphthongs'},
 SCT:{voice:'Charon',accent:'contemporary Scottish Standard English from Edinburgh, naturally rhotic, not Scots'}
});
export const cloudRegion=mode=>typeof mode==='string'&&mode.startsWith('gemini-')&&Object.hasOwn(VOICE_PROFILES,mode.slice(7))?mode.slice(7):null;
export const studioRegion=mode=>typeof mode==='string'&&mode.startsWith('studio-')&&Object.hasOwn(VOICE_PROFILES,mode.slice(7))?mode.slice(7):null;
export const GEMINI_INTERACTIONS_ENDPOINT='https://generativelanguage.googleapis.com/v1beta/interactions';
export const TTS_REVISION='studio-v2';
export function ttsStyle(region){
 const profile=VOICE_PROFILES[region];
 if(!profile)throw Error('Accent non reconnu.');
 return `Speak in ${profile.accent}. Natural, conversational delivery, clear but not exaggerated articulation, idiomatic sentence stress, connected phrasing, natural pauses and breaths, comfortable adult speaking pace. Do not spell out words or add commentary. Preserve the transcript exactly, including single-word recordings.`;
}
export function buildTTSRequest(model,text,voice,region){
 return {model,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:ttsStyle(region)}]}]}],
  response_format:{type:'audio'},generation_config:{speech_config:[{voice}]}};
}
export function readTTSResponse(data){
 const output=(Array.isArray(data?.steps)?data.steps:[]).filter(s=>s.type==='model_output').flatMap(s=>Array.isArray(s.content)?s.content:[]).filter(p=>p.type==='audio'&&typeof p.data==='string'&&p.data.length);
 // Do not play partial files or claim that a failed request completed.
 if(data?.status&&data.status!=='completed')throw Error('Génération audio incomplète.');
 if(output.length!==1)throw Error('Le studio n’a pas renvoyé un extrait audio complet.');
 return {data:output[0].data,mimeType:output[0].mime_type||'audio/wav'};
}
export function voiceChoices(voices,key,studio={},kokoro=false){
 const entries=[];
 if(kokoro)for(const v of KOKORO_VOICES)entries.push({id:'kokoro-'+v.id,label:`${v.name} · ${v.region==='GB'?'UK':'US'} · ${v.gender}`,group:'Kokoro · local, sans quota API',available:true});
 for(const a of ORAL_ACCENTS){
  entries.push({id:'gemini-'+a.id,label:a.label+' · '+VOICE_PROFILES[a.id].voice,group:'Gemini · synthèse avec accent demandé',available:!!key});
 }
 for(const a of ORAL_ACCENTS){
  if(studio[a.id])entries.push({id:'studio-'+a.id,label:a.label+' · préenregistré',group:'Studio hors ligne',available:true});
 }
 for(const a of ORAL_ACCENTS){
  const voice=selectRegionalVoice(voices,a.id);
  if(voice)entries.push({id:a.id,label:a.label+' · '+voice.name,group:'Voix disponibles sur cet appareil',available:true});
 }
 entries.push({id:'offline',label:'US · ancienne voix robotique (Flite)',group:'Secours uniquement',available:true});
 return entries;
}
export function preferredVoice(choices,saved,accent='UK',prefs=readAudioPreferences()){
 if(saved&&saved!=='auto'&&choices.some(c=>c.id===saved&&c.available))return saved;
 // No silent switch for an explicitly selected regional mode that's now unavailable.
 if(saved&&saved!=='auto')return '';
 const regional=accent==='US'?'US':'GB';
 const local='kokoro-'+(prefs[regional]||KOKORO_DEFAULTS[regional]);
 const ordered=[...(prefs.engine==='kokoro'?[local]:[]),'gemini-'+regional,'studio-'+regional,regional,local,'gemini-US','gemini-GB','studio-US','studio-GB','US','GB',...choices.filter(c=>c.id!=='offline').map(c=>c.id)];
 return ordered.find(id=>choices.some(c=>c.id===id&&c.available))||'';
}
