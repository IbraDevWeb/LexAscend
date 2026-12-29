import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeArticle,normalizeSnapshot,filterArticles,mergeJournal,readJournal,WATCH_SOURCES,defaultWatchFilters,articleMembership,pickWatchEdition} from '../src/services/watch.js';
import {WATCH_DESKS,WATCH_VOCAB,headlineVocabulary} from '../src/data/watch-learning.js';
const snapshot=normalizeSnapshot(JSON.parse(readFileSync(new URL('../public/watch.json',import.meta.url))));
const at=Date.parse(snapshot.checkedAt);
test('Veille : 13 flux, 7 rubriques, articles datés et origines autorisées',()=>{
 assert.equal(WATCH_SOURCES.length,13);assert.equal(Object.keys(WATCH_DESKS).length,7);
 assert.equal(new Set(WATCH_SOURCES.map(s=>s.id)).size,13);assert.ok(WATCH_SOURCES.every(s=>WATCH_DESKS[s.desk]&&new URL(s.feed).protocol==='https:'));
 assert.ok(snapshot.articles.length>=10&&snapshot.articles.length<=260);
 assert.equal(new Set(snapshot.articles.map(a=>a.id)).size,snapshot.articles.length);
 assert.ok(snapshot.articles.every(a=>WATCH_SOURCES.find(s=>s.id===a.source).host===new URL(a.url).hostname));
 assert.ok(snapshot.articles.every((a,i)=>i===0||Date.parse(snapshot.articles[i-1].published)>=Date.parse(a.published)));
});
test('Veille : liens non HTTPS, usurpation de domaine, date invalide et source inconnue refusés',()=>{
 const a=snapshot.articles[0];
 for(const url of ['javascript:alert(1)','http://www.ecb.europa.eu/news','https://www.ecb.europa.eu.evil.example/news','https://evil.example/','https://user@www.ecb.europa.eu/news'])assert.equal(normalizeArticle({...a,url}),null);
 assert.equal(normalizeArticle({...a,published:'today'}),null);
 assert.equal(normalizeArticle({...a,published:'2026-02-30T00:00:00Z'}),null);
 assert.equal(normalizeArticle({...a,source:'fake'}),null);
 assert.throws(()=>normalizeSnapshot({version:1,checkedAt:'bad',articles:[]}));
});
test('Veille : journal et favoris hors du flux courant, migration compatible',()=>{
 const a=snapshot.articles.find(x=>x.source==='judiciary');
 const journal={[a.id]:{article:a,saved:true,read:true,notes:'My brief'}};
 const f={category:'legal',region:'UK',status:'saved',query:a.title.slice(0,12)};
 assert.deepEqual(filterArticles(snapshot.articles,f,journal).map(x=>x.id),[a.id]);
 assert.equal(mergeJournal([],journal)[0].id,a.id);
 const loaded=readJournal({getItem:()=>JSON.stringify(journal)});
 assert.equal(loaded[a.id].notes,'My brief');assert.equal(filterArticles(snapshot.articles,{...f,status:'unread'},journal).length,0);
 assert.equal(filterArticles(snapshot.articles,{status:'notes'},journal).length,1);
});
test('Veille : filtres de période, rubrique, source, zone et tri combinés',()=>{
 const result=filterArticles(snapshot.articles,{...defaultWatchFilters(),category:'economy',desk:'indicators',source:'bea',region:'US',period:'90',sort:'oldest'}, {},snapshot,at);
 assert.ok(result.length);assert.ok(result.every(a=>a.source==='bea'&&Date.parse(a.published)>=at-90*86400000&&Date.parse(a.published)<=at));assert.ok(result.every((a,i)=>i===0||Date.parse(result[i-1].published)<=Date.parse(a.published)));
 assert.equal(filterArticles(snapshot.articles,{source:'bea',region:'UK'}, {},snapshot,at).length,0);
 assert.ok(filterArticles(snapshot.articles,{region:'WORLD'}, {},snapshot,at).every(a=>a.source==='wto'));
});
test('Veille : flux actuel, archive, erreur source, article du carnet distingués',()=>{
 const a=normalizeArticle({source:'judiciary',title:'Example judgment',url:'https://www.judiciary.uk/judgments/example',published:'2026-12-05T00:00:00Z',lastSeen:'2026-12-20T00:00:00Z'});
 const b=normalizeArticle({...a,url:'https://www.judiciary.uk/judgments/other',lastSeen:'2026-12-25T00:00:00Z'});
 const model=normalizeSnapshot({version:1,checkedAt:'2026-12-26T00:00:00Z',sources:{judiciary:{status:'ok',lastSuccess:'2026-12-25T00:00:00Z',feedCount:1}},articles:[a,b]});
 assert.equal(articleMembership(a,model),'archive');assert.equal(articleMembership(b,model),'current');
 assert.equal(articleMembership({...a,id:'not present'},model),'journal');
 assert.deepEqual(filterArticles(model.articles,{membership:'current'}, {},model).map(a=>a.id),[b.id]);
 model.sources.judiciary.status='error';assert.equal(articleMembership(b,model),'retained');
 assert.equal(filterArticles(model.articles,{membership:'archive'}, {},model).length,2);
});
test('Veille : dates de publication / mise à jour et champs de migration',()=>{
 const a=snapshot.articles[0],legacy=normalizeArticle({source:a.source,title:a.title,published:a.published,url:a.url});
 assert.equal(legacy.dateKind,'dated');assert.equal(legacy.lastSeen,null);
 assert.equal(normalizeArticle({...a,dateKind:'updated'}).dateKind,'updated');
 const fake=normalizeSnapshot({version:1,checkedAt:'2026-12-25T00:00:00Z',articles:[{...a,lastSeen:'2027-01-01T00:00:00Z'}],sources:{[a.source]:{status:'ok',lastSuccess:'2027-01-01T00:00:00Z'}}});
 assert.equal(fake.articles[0].lastSeen,null);assert.equal(fake.sources[a.source].status,'error');
});
test('Veille : édition équilibrée, priorité au flux actuel sans classement d’importance',()=>{
 const picked=pickWatchEdition(snapshot);assert.equal(picked.length,2);
 assert.deepEqual(picked.map(a=>WATCH_SOURCES.find(s=>s.id===a.source).category),['legal','economy']);
 for(const a of picked){const group=snapshot.articles.filter(b=>WATCH_SOURCES.find(s=>s.id===b.source).category===WATCH_SOURCES.find(s=>s.id===a.source).category);const current=group.filter(b=>articleMembership(b,snapshot)==='current');assert.equal(a.id,(current[0]||group[0]).id);}
});
test('Veille : glossaire contextualisé sur le titre, recherche bilingue sans sous-chaîne indue',()=>{
 assert.ok(WATCH_VOCAB.length>=40);
 const terms=headlineVocabulary('SEC charges a company in merger case');
 assert.ok(terms.some(t=>t.term==='charge')&&terms.some(t=>t.term==='merger'));assert.ok(!headlineVocabulary('Practice and interaction').some(t=>t.term==='act'));
 const a=normalizeArticle({source:'cma',title:'Merger investigation',published:'2026-12-20T00:00:00Z',url:'https://www.gov.uk/government/news/example'});
 assert.equal(filterArticles([a],{query:'fusion'},{}).length,1);
 assert.equal(filterArticles([a],{query:'fûsion investigation'},{}).length,1);
 assert.equal(filterArticles([a],{query:'unknown'},{}).length,0);
});
