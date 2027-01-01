import watchSources from '../data/watch-sources.json' with {type:'json'};
// One catalogue and one SM-2 calendar. Captures retain provenance, not a second
// score, and never turn reading a source into a completed learning activity.
export const MAX_KNOWLEDGE_CARDS=800;
const MAX_LINKS=16;
export const KNOWLEDGE_SOURCES={english:'Anglais général',academy:'Académie',document:'Bibliothèque',watch:'Veille',error:'Corrections',topic:'Fiches méthode',reference:'Dictionnaire',culture:'Lectures'};
export const freshKnowledge=()=>({cards:[],links:{}});
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const identity=v=>typeof v==='string'&&/^[\w:.-]{1,180}$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const clean=s=>String(s??'').normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('fr-FR');
const kind=c=>c.kind==='recall'?'recall':'vocab';
const signature=c=>JSON.stringify([kind(c),clean(c.en),clean(c.fr)]);
function sourceKey(s){return JSON.stringify([s.type,s.id,s.part]);}
export function normalizeSource(s){
 if(!s||!Object.hasOwn(KNOWLEDGE_SOURCES,s.type))return null;
 if(s.type==='watch'){
  if(typeof s.id!=='string'||s.id.length>1500)return null;
  try{const u=new URL(s.id);if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.pathname==='/'||!watchSources.some(src=>src.host===u.hostname)||u.href!==s.id)return null;}catch{return null;}
 }else if(!identity(s.id))return null;
 const part=text(s.part,100),label=text(s.label,350);
 if(!label)return null;
 return {type:s.type,id:s.id,part,label};
}
function normalizeCard(c){
 if(!c||!identity(c.id)||!c.id.startsWith('knowledge-'))return null;
 const en=text(c.en,850),fr=text(c.fr,1200);if(!en||!fr)return null;
 return {id:c.id,deck:text(c.deck,90)||'Mes acquis',kind:kind(c),en,fr,ex:text(c.ex,850)};
}
export function normalizeKnowledge(raw){
 const out=freshKnowledge(),ids=new Set(),pairs=new Set();
 for(const x of (Array.isArray(raw?.cards)?raw.cards:[]).slice(0,MAX_KNOWLEDGE_CARDS)){
  const c=normalizeCard(x);if(!c||ids.has(c.id)||pairs.has(signature(c)))continue;
  ids.add(c.id);pairs.add(signature(c));out.cards.push(c);
 }
 for(const [id,sources] of Object.entries(raw?.links&&typeof raw.links==='object'?raw.links:{}).slice(0,2000)){
  if(!identity(id)||!Array.isArray(sources))continue;
  const seen=new Set(),valid=sources.slice(0,MAX_LINKS).map(normalizeSource).filter(s=>{if(!s||seen.has(sourceKey(s)))return false;seen.add(sourceKey(s));return true;});
  if(valid.length)out.links[id]=valid;
 }
 return out;
}
export function captureKnowledge(state,catalogue,draft,rawSource,idFactory=()=>crypto.randomUUID()){
 const source=normalizeSource(rawSource);
 const front=text(draft?.en,850),back=text(draft?.fr,1200);
 if(!source||!front||!back||!state||!Array.isArray(state.cards)||!state.links)return {status:'invalid'};
 // No conflation of homonyms or different translations; a recall prompt is
 // not a two-way vocabulary card. Existing cards keep their original ID.
 const prototype={kind:kind(draft),en:front,fr:back,deck:text(draft.deck,90)||'Mes acquis',ex:text(draft.ex,850)};
 const match=catalogue.find(c=>identity(c.id)&&signature(c)===signature(prototype))||state.cards.find(c=>signature(c)===signature(prototype));
 let card=match;
 if(!card){
  if(state.cards.length>=MAX_KNOWLEDGE_CARDS)return {status:'full'};
  const id='knowledge-'+idFactory();
  card=normalizeCard({...prototype,id});
  if(!card||catalogue.some(c=>c.id===id)||state.cards.some(c=>c.id===id))return {status:'invalid'};
 }
 const prior=Object.hasOwn(state.links,card.id)?state.links[card.id]:[];
 if(prior.some(s=>sourceKey(s)===sourceKey(source)))return {status:'existing',card};
 if(prior.length>=MAX_LINKS||!prior.length&&Object.keys(state.links).length>=2000)return {status:'full',card};
 if(!match)state.cards.push(card);
 state.links[card.id]=[...prior,source];
 return {status:match?'linked':'created',card};
}
export function sourcesFor(state,id){return Object.hasOwn(state?.links||{},id)?state.links[id]:[];}
export function collectedCards(state,catalogue,{source='all',query='',dueOnly=false,day='',calendar={}}={}){
 const q=clean(query);
 return catalogue.filter(c=>{
  const sources=sourcesFor(state,c.id);if(!sources.length)return false;
  if(source!=='all'&&!sources.some(s=>s.type===source))return false;
  if(dueOnly&&calendar[c.id]?.due&&calendar[c.id].due>day)return false;
  return !q||clean([c.en,c.fr,c.ex,c.deck,...sources.map(s=>s.label)].join(' ')).includes(q);
 });
}
export function knowledgeSummary(profile,catalogue,day){
 const cards=collectedCards(profile.knowledge,catalogue);
 const due=collectedCards(profile.knowledge,catalogue,{dueOnly:true,day,calendar:profile.fcSM2});
 return {total:cards.length,due:due.length,sources:new Set(cards.flatMap(c=>sourcesFor(profile.knowledge,c.id).map(sourceKey))).size};
}
export function forgetSource(state,id,index){
 const links=sourcesFor(state,id);if(!Number.isInteger(index)||!links[index])return false;
 // Removing a source never deletes the card and never resets its schedule.
 const remaining=links.filter((_,i)=>i!==index);
 if(remaining.length)state.links[id]=remaining;else delete state.links[id];
 return true;
}
