import {DOCUMENTS,DOCUMENT_BY_ID,DOCUMENT_CATEGORIES,LEVEL_RANK,documentPassages,matchesDocument,normalizeSearch} from '../data/document-library.js';
export const MAX_PERSONAL=15, MAX_TEXT=30000, MAX_NOTE=2000, MAX_DRAFT=5000;
const bounded=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const isPersonalID=id=>typeof id==='string'&&/^personal-[a-z0-9-]{8,70}$/.test(id);
export function safeDocumentURL(value){
 try{const u=new URL(String(value));return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2000?u.href:'';}catch{return '';}
}
export const freshDocumentLibrary=()=>({version:1,entries:{},personal:[],lastOpened:null});
export const blankEntry=()=>({favorite:false,read:false,highlights:[],annotations:{},notes:'',draft:'',quiz:null,cloze:'',clozeChecked:false,model:false,reviewed:false,checks:[],terms:[]});
function personalFromRaw(raw){
 if(!isPersonalID(raw?.id))return null;
 const title=bounded(raw.title,180).trim(),text=bounded(raw.text,MAX_TEXT).trim();
 if(!title||!text)return null;
 return {id:raw.id,title,text,sourceURL:safeDocumentURL(raw.sourceURL),sourceLabel:bounded(raw.sourceLabel,180).trim(),level:Object.hasOwn(LEVEL_RANK,raw.level)?raw.level:'B2',createdAt:Number.isFinite(raw.createdAt)?raw.createdAt:0};
}
export function personalDocument(raw){
 const p=personalFromRaw(raw);if(!p)return null;
 const guide=p.text.split(/\n\s*\n/).flatMap(s=>s.match(/[\s\S]{1,2500}(?:\s|$)|[\s\S]{1,2500}/g)||[]).map(s=>s.trim()).filter(Boolean);
 // Only a general, prewritten glossary is offered; no generated context is inferred.
 const catalog=DOCUMENTS.flatMap(d=>d.terms),lower=normalizeSearch(p.text);
 const terms=[...new Map(catalog.filter(t=>lower.includes(normalizeSearch(t.en))).map(t=>[t.en.toLowerCase(),t])).values()].slice(0,20);
 return {...p,kind:'personal',category:'personal',year:null,image:'lexascend-study.webp',source:null,excerpt:null,context:'Texte importé par vous. Source et contenu non vérifiés par LexAscend.',guide,terms,related:[]};
}
export const allDocuments=state=>[...DOCUMENTS,...(state?.personal||[]).map(personalDocument).filter(Boolean)];
export const documentById=(state,id)=>own(DOCUMENT_BY_ID,id)||personalDocument((state?.personal||[]).find(p=>p.id===id));
export const readLibraryEntry=(state,id)=>own(state?.entries,id)||blankEntry();
export function editLibraryEntry(state,id){
 if(!documentById(state,id))return null;
 return own(state.entries,id)||(state.entries[id]=blankEntry());
}
export function normalizeDocumentLibrary(raw){
 const state=freshDocumentLibrary(),seen=new Set();
 for(const p of (Array.isArray(raw?.personal)?raw.personal:[]).slice(0,MAX_PERSONAL)){
  const item=personalFromRaw(p);if(!item||seen.has(item.id))continue;seen.add(item.id);state.personal.push(item);
 }
 for(const d of allDocuments(state)){
  const r=own(raw?.entries,d.id);if(!r||typeof r!=='object')continue;
  const entry=blankEntry(),ids=new Set(documentPassages(d).map(p=>p.id));
  entry.favorite=r.favorite===true;entry.read=r.read===true;
  entry.highlights=[...new Set((Array.isArray(r.highlights)?r.highlights:[]).filter(i=>ids.has(i)))];
  for(const id of ids){const val=bounded(own(r.annotations,id),MAX_NOTE);if(val.trim())entry.annotations[id]=val;}
  entry.notes=bounded(r.notes,4000);entry.draft=bounded(r.draft,MAX_DRAFT);
  if(d.quiz&&Number.isInteger(r.quiz)&&r.quiz>=0&&r.quiz<d.quiz.options.length)entry.quiz=r.quiz;
  if(d.cloze){entry.cloze=bounded(r.cloze,150);entry.clozeChecked=r.clozeChecked===true&&!!entry.cloze.trim();}
  entry.model=!!d.writing&&r.model===true&&entry.draft.trim().length>0;
  entry.reviewed=!!d.writing&&(r.reviewed===true||entry.model)&&entry.draft.trim().length>0;
  entry.checks=[...new Set((Array.isArray(r.checks)?r.checks:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<(d.writing?.criteria.length||0)))];
  entry.terms=[...new Set((Array.isArray(r.terms)?r.terms:[]).filter(i=>typeof i==='string'&&d.terms.some(t=>t.en===i)))];
  state.entries[d.id]=entry;
 }
 if(documentById(state,raw?.lastOpened))state.lastOpened=raw.lastOpened;
 return state;
}
export function addPersonalDocument(state,{title,text,sourceURL='',sourceLabel='',level='B2'},id,createdAt=Date.now()){
 if(state.personal.length>=MAX_PERSONAL)throw new Error('Limite de 15 documents personnels atteinte.');
 if(typeof text!=='string'||text.trim().length<30||text.length>MAX_TEXT)throw new Error('Collez entre 30 et 30 000 caractères.');
 if(typeof title!=='string'||!title.trim()||title.length>180)throw new Error('Indiquez un titre (180 caractères maximum).');
 if(typeof sourceURL!=='string'||sourceURL.trim()&&!safeDocumentURL(sourceURL))throw new Error('L’adresse de source doit être une URL https valide.');
 const item=personalFromRaw({id,title,text,sourceURL,sourceLabel,level,createdAt});
 if(!item||documentById(state,id))throw new Error('Identifiant de document invalide.');
 state.personal.unshift(item);state.lastOpened=id;return personalDocument(item);
}
export function removePersonalDocument(state,id){
 if(!state.personal.some(p=>p.id===id))return false;
 state.personal=state.personal.filter(p=>p.id!==id);delete state.entries[id];if(state.lastOpened===id)state.lastOpened=null;return true;
}
export function filterDocuments(state,{query='',category='all',level='all',status='all',sort='featured'}={}){
 let list=allDocuments(state).filter(d=>{
  const e=readLibraryEntry(state,d.id);
  return (category==='all'||category===d.category)&&(level==='all'||d.level===level)&&matchesDocument(d,query)&&
  (status==='all'||status==='favorite'&&e.favorite||status==='read'&&e.read||status==='unread'&&!e.read);
 });
 if(sort==='chronological')list.sort((a,b)=>(a.year??9999)-(b.year??9999)||a.title.localeCompare(b.title));
 if(sort==='title')list.sort((a,b)=>a.title.localeCompare(b.title,'en'));
 if(sort==='level')list.sort((a,b)=>LEVEL_RANK[a.level]-LEVEL_RANK[b.level]||a.title.localeCompare(b.title,'en'));
 return list;
}
const normalizeAnswer=s=>normalizeSearch(s).replace(/[.!?;:,]+$/,'').replace(/\s+/g,' ');
export const clozeCorrect=(d,value)=>!!d.cloze&&d.cloze.answers.some(a=>normalizeAnswer(a)===normalizeAnswer(value));
export const analysisWordCount=s=>String(s??'').trim().split(/\s+/).filter(Boolean).length;
export const minimumAnalysisWords=d=>({A2:10,B1:20,B2:25,C1:35}[d.level]||20);
export function documentProgress(d,e){
 const objective=Number(!!d.quiz&&e.quiz===d.quiz.correct)+Number(e.clozeChecked&&clozeCorrect(d,e.cloze));
 const written=analysisWordCount(e.draft)>=minimumAnalysisWords(d);
 return {read:e.read,objective,total:d.quiz?2:0,written,reviewed:e.reviewed,complete:!!d.quiz&&e.read&&objective===2&&written&&e.reviewed&&e.checks.length===d.writing.criteria.length};
}
// Split untrusted text into plain and glossary segments. No HTML is accepted.
export function glossarySegments(text,terms){
 if(!terms.length)return [{text}];
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const byKey=new Map(terms.map((t,i)=>[t.en.toLowerCase(),i]));
 const regex=new RegExp('(?<![\\p{L}\\p{N}])('+[...byKey.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![\\p{L}\\p{N}])','giu');
 const parts=[];let pos=0;
 for(const m of text.matchAll(regex)){if(m.index>pos)parts.push({text:text.slice(pos,m.index)});parts.push({text:m[0],term:byKey.get(m[0].toLowerCase())});pos=m.index+m[0].length;}
 if(pos<text.length)parts.push({text:text.slice(pos)});return parts;
}
export function exportDocumentNotes(d,e){
 const lines=['# '+d.title,'',d.kind==='authentic'?'Extrait authentique et guide original':d.kind==='original'?'Modèle pédagogique fictif':'Texte fourni par l’utilisateur (non vérifié)', d.source?[d.source.author,d.source.date,d.source.section,d.source.url].join(' · '):d.sourceURL||'','', '## Mes notes',e.notes||'—','', '## Passages annotés'];
 for(const p of documentPassages(d))if(e.highlights.includes(p.id)||e.annotations[p.id])lines.push('- '+p.id+(e.highlights.includes(p.id)?' · surligné':''),'  '+p.text,'  Note : '+(e.annotations[p.id]||'—'));
 lines.push('','## Mon essai',e.draft||'—','','## Vocabulaire mémorisé',...d.terms.filter(t=>e.terms.includes(t.en)).map(t=>'- '+t.en+' — '+t.fr));
 return lines.join('\n');
}
