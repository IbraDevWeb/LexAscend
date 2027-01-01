import {createFreshProfile,normalizeProfile} from './profile.js';

export const SCHEMA_VERSION=1;
export const MAX_BACKUP_BYTES=12*1024*1024;
export const RECOVERY_KEY='lexascend_state_recovery_v1';
export const QUARANTINE_KEY='lexascend_state_unreadable_v1';
export const CUSTOM_FIELDS=Object.freeze(['customMoocs','customArticles','customExercises','customRedlines','customFlashcards','customDictations']);
const unsafe=new Set(['__proto__','prototype','constructor']);
export const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const string=value=>typeof value==='string';
const nonEmpty=value=>string(value)&&!!value.trim();
const id=value=>string(value)&&/^[\w:.-]{1,180}$/.test(value)&&!unsafe.has(value);
const strings=value=>Array.isArray(value)&&value.length>0&&value.every(string);
const options=value=>strings(value)&&value.length>=2;
const answer=(value,opts)=>Number.isInteger(value)&&value>=0&&value<opts.length;
const quiz=q=>isRecord(q)&&nonEmpty(q.q)&&options(q.opts)&&answer(q.a,q.opts);
const level=value=>string(value)&&/^(A[12]|B[12]|C[12])\+?$/.test(value);
const optionalText=value=>value===undefined||string(value);
const checks={
 customMoocs:m=>nonEmpty(m.title)&&nonEmpty(m.jur)&&optionalText(m.tag)&&optionalText(m.desc)&&optionalText(m.comp)&&Array.isArray(m.lessons)&&m.lessons.length>0&&m.lessons.every(l=>isRecord(l)&&nonEmpty(l.t)&&nonEmpty(l.body))&&(m.quiz==null||quiz(m.quiz)),
 customArticles:a=>nonEmpty(a.title)&&nonEmpty(a.body)&&optionalText(a.tag)&&quiz(a),
 customExercises:q=>nonEmpty(q.cat)&&level(q.lvl)&&quiz(q)&&optionalText(q.exp),
 customRedlines:r=>nonEmpty(r.title)&&strings(r.segs)&&answer(r.bad,r.segs)&&nonEmpty(r.fix)&&optionalText(r.exp),
 customFlashcards:c=>nonEmpty(c.en)&&nonEmpty(c.fr)&&nonEmpty(c.deck)&&optionalText(c.ex),
 customDictations:d=>level(d.lvl)&&nonEmpty(d.cat)&&nonEmpty(d.title)&&nonEmpty(d.text)
};

// Shared guard for imported, local and newly generated personal content.
// IDs are safe for attribute interpolation; model output never chooses the ID.
export function validCustomRecord(field,value){
 return Object.hasOwn(checks,field)&&isRecord(value)&&id(value.id)&&checks[field](value);
}

// Keep only the known business fields. API keys, Firebase config, media blobs,
// transient controls and arbitrary top-level properties are never exported.
export function stateEnvelope(state,{exportedAt}={}){
 const data={schemaVersion:SCHEMA_VERSION,profile:state.profile,visualMode:state.visualMode==='engraving'?'engraving':'photo'};
 for(const field of CUSTOM_FIELDS)data[field]=Array.isArray(state[field])?state[field]:[];
 if(exportedAt)data.exportedAt=exportedAt;
 return data;
}

export function decodeState(text,{strict=false}={}){
 if(typeof text!=='string'||new TextEncoder().encode(text).byteLength>MAX_BACKUP_BYTES)throw Error('Sauvegarde trop volumineuse.');
 const raw=JSON.parse(text,(key,value)=>{
  if(unsafe.has(key))throw Error('Clé non autorisée dans la sauvegarde.');
  return value;
 });
 if(!isRecord(raw)||!isRecord(raw.profile))throw Error('Le fichier ne contient pas de profil LexAscend valide.');
 if(raw.schemaVersion!==undefined&&raw.schemaVersion!==SCHEMA_VERSION)throw Error('Version de sauvegarde non prise en charge.');
 const issues=[],fresh=createFreshProfile();
 // Missing properties are normal in legacy saves; explicit incompatible
 // values are different. Local recovery keeps the valid remainder, imports
 // refuse an invalid structure before replacing existing progress.
 for(const [key,expected] of Object.entries(fresh)){
  if(!Object.hasOwn(raw.profile,key)||expected===null)continue;
  const value=raw.profile[key],ok=typeof expected==='number'?Number.isFinite(value)&&value>=0:
   Array.isArray(expected)?Array.isArray(value):isRecord(expected)?isRecord(value):typeof value===typeof expected;
  if(!ok)issues.push('profil : '+key);
 }
 for(const key of ['dictBest','matchBest','upgBest','blufBest','heatmap']){
  if(isRecord(raw.profile[key])&&Object.values(raw.profile[key]).some(v=>!Number.isFinite(v)||v<0))issues.push('profil : '+key+' contient une valeur invalide');
 }
 const data={profile:normalizeProfile(raw.profile),visualMode:raw.visualMode==='engraving'?'engraving':'photo'};
 for(const field of CUSTOM_FIELDS){
  const list=raw[field];
  if(list!==undefined&&!Array.isArray(list))issues.push(field+' : liste invalide');
  const seen=new Set(),valid=[];
  for(const entry of Array.isArray(list)?list:[]){
   if(!validCustomRecord(field,entry)||seen.has(entry.id)){issues.push(field+' : entrée invalide ou dupliquée');continue;}
   seen.add(entry.id);valid.push(entry);
  }
  data[field]=valid;
 }
 if(strict&&issues.length)throw Error('Sauvegarde invalide : '+issues[0]+'. Votre profil est inchangé.');
 return {data,issues};
}
export function installEnvelope(state,data){
 state.profile=data.profile;state.visualMode=data.visualMode;
 for(const field of CUSTOM_FIELDS)state[field]=data[field];
}
