import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeArticle, normalizeSnapshot, filterArticles, mergeJournal, readJournal, WATCH_SOURCES} from '../src/services/watch.js';
const snapshot=normalizeSnapshot(JSON.parse(readFileSync(new URL('../public/watch.json',import.meta.url))));
test('Veille : articles datés, sources officielles et identifiants uniques',()=>{
  assert.equal(WATCH_SOURCES.length,5);
  assert.ok(snapshot.articles.length >= 10);
  assert.equal(new Set(snapshot.articles.map(a=>a.id)).size,snapshot.articles.length);
  assert.ok(snapshot.articles.every(a=>WATCH_SOURCES.find(s=>s.id===a.source).host===new URL(a.url).hostname));
  assert.ok(snapshot.articles.every((a,i)=>i===0||snapshot.articles[i-1].published>=a.published));
});
test('Veille : liens non HTTPS, usurpation de domaine, date invalide et source inconnue refusés',()=>{
  const a=snapshot.articles[0];
  for (const url of ['javascript:alert(1)','http://www.ecb.europa.eu/news','https://www.ecb.europa.eu.evil.example/news','https://evil.example/','https://user@www.ecb.europa.eu/news']) assert.equal(normalizeArticle({...a,url}),null);
  assert.equal(normalizeArticle({...a,published:'today'}),null);
  assert.equal(normalizeArticle({...a,source:'fake'}),null);
  assert.throws(()=>normalizeSnapshot({version:1,checkedAt:'bad',articles:[]}));
});
test('Veille : filtres combinés, journal et favoris hors du flux courant',()=>{
  const a=snapshot.articles.find(x=>x.source==='judiciary');
  const journal={[a.id]:{article:a,saved:true,read:true,notes:'My brief'}};
  const f={category:'legal',region:'UK',status:'saved',query:a.title.slice(0,12)};
  assert.deepEqual(filterArticles(snapshot.articles,f,journal).map(x=>x.id),[a.id]);
  assert.equal(mergeJournal([],journal)[0].id,a.id);
  const loaded=readJournal({getItem:()=>JSON.stringify(journal)});
  assert.equal(loaded[a.id].notes,'My brief');
  assert.equal(filterArticles(snapshot.articles,{...f,status:'unread'},journal).length,0);
});
