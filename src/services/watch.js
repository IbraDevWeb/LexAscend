// Feed data is untrusted: identities, categories and HTTPS origins are local constants.
import sourceConfig from '../data/watch-sources.json' with {type:'json'};
import {WATCH_DESKS,headlineVocabulary} from '../data/watch-learning.js';
export const WATCH_SOURCES=Object.freeze(sourceConfig.map(s=>Object.freeze(s)));
const bySource=new Map(WATCH_SOURCES.map(s=>[s.id,s]));
export const WATCH_REGIONS={UK:'Royaume-Uni',US:'États-Unis',EU:'Union européenne',WORLD:'International'};
const validDate=input=>{
 if(typeof input!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(input)||!Number.isFinite(Date.parse(input)))return false;
 return new Date(input).toISOString().slice(0,19)===input.slice(0,19);
};
export const defaultWatchFilters=()=>({category:'all',region:'all',status:'all',query:'',source:'all',desk:'all',period:'all',membership:'all',sort:'recent'});
const dateOrder=(a,b)=>Date.parse(b.published)-Date.parse(a.published)||a.id.localeCompare(b.id);
export function normalizeArticle(value){
 if(!value||typeof value!=='object')return null;
 const source=bySource.get(value.source);
 if(!source||typeof value.title!=='string'||!value.title.trim()||value.title.length>500||!validDate(value.published)||typeof value.url!=='string'||value.url.length>1500)return null;
 try{
  const url=new URL(value.url);
  if(url.protocol!=='https:'||url.hostname!==source.host||url.username||url.password||url.port||url.pathname==='/')return null;
  url.hash='';
  const dateKind=['published','updated','dated'].includes(value.dateKind)?value.dateKind:'dated';
  const lastSeen=validDate(value.lastSeen)?value.lastSeen:null;
  return {id:url.href,source:source.id,title:value.title.trim(),url:url.href,published:value.published,dateKind,lastSeen};
 }catch{return null;}
}
export function normalizeSnapshot(input){
 if(!input||input.version!==1||!validDate(input.checkedAt)||!Array.isArray(input.articles)||input.articles.length>300)throw new Error('Invalid watch snapshot');
 const seen=new Set(),articles=input.articles.map(normalizeArticle).filter(a=>a&&!seen.has(a.id)&&seen.add(a.id)).sort(dateOrder);
 for(const a of articles)if(a.lastSeen&&Date.parse(a.lastSeen)>Date.parse(input.checkedAt))a.lastSeen=null;
 if(input.articles.length&&!articles.length)throw new Error('No safe articles');
 const sources={};
 for(const source of WATCH_SOURCES){
  const entry=input.sources?.[source.id];
  const lastSuccess=validDate(entry?.lastSuccess)&&Date.parse(entry.lastSuccess)<=Date.parse(input.checkedAt)?entry.lastSuccess:null;
  sources[source.id]={status:entry?.status==='ok'&&lastSuccess?'ok':'error',lastSuccess,feedCount:Number.isInteger(entry?.feedCount)&&entry.feedCount>=0&&entry.feedCount<=20?entry.feedCount:null};
 }
 return {version:1,checkedAt:input.checkedAt,articles,sources};
}
export function articleSource(article){return bySource.get(article.source);}
export function articleMembership(article,snapshot){
 const current=snapshot?.articles?.find(a=>a.id===article.id);
 if(!current)return 'journal';
 const status=snapshot.sources?.[current.source];
 if(current.lastSeen&&status?.lastSuccess&&Date.parse(current.lastSeen)<Date.parse(status.lastSuccess))return 'archive';
 if(status?.status!=='ok')return 'retained';
 return 'current';
}
const searchKey=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export function filterArticles(articles,filters,journal,snapshot=null,now=Date.now()){
 const f={...defaultWatchFilters(),...filters},q=searchKey(f.query).trim().split(/\s+/).filter(Boolean);
 const days=['7','30','90'].includes(f.period)?Number(f.period):null;
 return articles.filter(a=>{
  const s=articleSource(a),entry=journal[a.id];
  if(!s)return false;
  const haystack=q.length?searchKey([a.title,s.name,s.topic,s.region,WATCH_DESKS[s.desk]?.label,...headlineVocabulary(a.title).flatMap(v=>[v.term,v.fr])].join(' ')):'';
  const membership=f.membership==='all'?'all':articleMembership(a,snapshot);
  return (f.category==='all'||s.category===f.category)&&(f.region==='all'||s.region===f.region)&&(f.source==='all'||s.id===f.source)&&(f.desk==='all'||s.desk===f.desk)
   &&(f.status==='all'||(f.status==='saved'&&entry?.saved)||(f.status==='read'&&entry?.read)||(f.status==='unread'&&!entry?.read)||(f.status==='notes'&&!!entry?.notes?.trim()))
   &&(!days||(Date.parse(a.published)>=now-days*86400000&&Date.parse(a.published)<=now))
   &&(f.membership==='all'||(f.membership==='current'&&membership==='current')||(f.membership==='archive'&&membership!=='current'))
   &&q.every(word=>haystack.includes(word));
 }).sort(f.sort==='oldest'?(a,b)=>dateOrder(b,a):dateOrder);
}
export function mergeJournal(articles,journal){
 const map=new Map(articles.map(a=>[a.id,a]));
 for(const entry of Object.values(journal)){
  const article=normalizeArticle(entry?.article);
  if(article&&(entry.saved||entry.read||entry.notes||entry.collected)&&!map.has(article.id))map.set(article.id,article);
 }
 return [...map.values()];
}
export function pickWatchEdition(snapshot){
 // One recent headline per domain, not an algorithmic importance ranking.
 // Prefer current feed entries; fallback explicitly to retained articles.
 const list=snapshot?.articles||[];
 return ['legal','economy'].map(category=>{
  const group=list.filter(a=>articleSource(a).category===category).sort(dateOrder);
  return group.find(a=>articleMembership(a,snapshot)==='current')||group[0];
 }).filter(Boolean);
}
export function readJournal(storage){
 const result=Object.create(null);
 try{
  const raw=JSON.parse(storage.getItem('lexascend_watch_journal_v1')||'{}');
  for(const entry of Object.values(raw).slice(0,1000)){
   const article=normalizeArticle(entry?.article);
   if(article)result[article.id]={article,saved:entry.saved===true,read:entry.read===true,...(entry.collected===true?{collected:true}:{}),notes:typeof entry.notes==='string'?entry.notes.slice(0,6000):''};
  }
 }catch{}
 return result;
}
