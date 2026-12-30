import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {DOCUMENTS,DOCUMENT_CATEGORIES,DOCUMENT_BY_ID,documentPassages,matchesDocument} from '../src/data/document-library.js';
import {freshDocumentLibrary,normalizeDocumentLibrary,addPersonalDocument,removePersonalDocument,safeDocumentURL,editLibraryEntry,readLibraryEntry,documentById,filterDocuments,documentProgress,clozeCorrect,glossarySegments,exportDocumentNotes,MAX_TEXT,MAX_PERSONAL,minimumAnalysisWords} from '../src/services/document-library.js';
import {ACADEMY_MOOCS,ACADEMY_CULTURE,ACADEMY_COMMERCIAL} from '../src/data/academy.js';
import {ENGLISH_LESSONS} from '../src/data/english.js';
import {VIEWS} from '../src/config/settings.js';
import {createFreshProfile,normalizeProfile} from '../src/state/profile.js';

test('Catalogue: unique source-backed extracts, explicit fictional documents, complete CEFR range',()=>{
 assert.equal(DOCUMENTS.length,17);
 assert.equal(DOCUMENTS.filter(d=>d.kind==='authentic').length,15);
 assert.equal(DOCUMENTS.filter(d=>d.kind==='original').length,2);
 assert.equal(Object.keys(DOCUMENT_BY_ID).length,17);
 assert.deepEqual(new Set(DOCUMENTS.map(d=>d.level)),new Set(['A2','B1','B2','C1']));
 for(const d of DOCUMENTS){
  assert(DOCUMENT_CATEGORIES[d.category],d.id);
  assert(existsSync(new URL('../public/media/'+d.image,import.meta.url)),d.id);
  if(d.kind==='authentic'){assert(safeDocumentURL(d.source.url),d.id);assert(d.source.author&&d.source.date&&d.source.section,d.id);assert(d.excerpt.split(/\s+/).length<=25,d.id);}
  else{assert.equal(d.source,null);assert.equal(d.excerpt,null);assert.match(d.context,/fictif|fictifs/);}
  assert(d.guide.length>=2&&d.terms.length>=4&&d.writing.criteria.length>=3,d.id);
  assert(d.quiz.options[d.quiz.correct]&&d.cloze.answers.length,d.id);
  const ids=documentPassages(d).map(p=>p.id);assert.equal(new Set(ids).size,ids.length);
 }
});
test('Every cross-reference targets a real course or an existing section',()=>{
 for(const d of DOCUMENTS)for(const r of d.related){
  assert(VIEWS[r.view],d.id);
  if(!r.id)continue;
  const list=r.view==='moocs'?ACADEMY_MOOCS:r.view==='english'?ENGLISH_LESSONS:r.tab==='comm'?ACADEMY_COMMERCIAL:ACADEMY_CULTURE;
  assert(list.some(x=>x.id===r.id),d.id+' '+r.id);
 }
});
test('Filtering and glossary search are bilingual, combinable and deterministic',()=>{
 const s=freshDocumentLibrary();
 editLibraryEntry(s,'magna-carta').favorite=true;
 assert.deepEqual(filterDocuments(s,{query:'magna',category:'law',status:'favorite'}).map(x=>x.id),['magna-carta']);
 assert.equal(filterDocuments(s,{level:'A2'}).length,1);
 assert(matchesDocument(DOCUMENT_BY_ID['imf-weo'],'droits de douane'));
 const sorted=filterDocuments(s,{sort:'chronological'}).map(x=>x.year);assert.deepEqual(sorted,[...sorted].sort((a,b)=>a-b));
 const parts=glossarySegments('Justice, injustice, and justice. <script>',DOCUMENT_BY_ID['magna-carta'].terms);
 assert.deepEqual(parts.filter(x=>x.term!==undefined).map(x=>x.text),['Justice','justice']);
 assert.equal(parts.map(x=>x.text).join(''),'Justice, injustice, and justice. <script>');
});
test('Import is local, bounded, URL-validated and can be removed with private notes',()=>{
 const s=freshDocumentLibrary(),id='personal-12345678';
 assert.equal(safeDocumentURL('javascript:alert(1)'),'');
 assert.equal(safeDocumentURL('http://example.com'),'');
 assert.equal(safeDocumentURL('https://user:pass@example.com'),'');
 assert.throws(()=>addPersonalDocument(s,{title:'Bad',text:'a'.repeat(50),sourceURL:'data:text/html,test'},id));
 assert.throws(()=>addPersonalDocument(s,{title:'Long',text:'a'.repeat(MAX_TEXT+1)},id));
 const d=addPersonalDocument(s,{title:'<Personal>',text:'This is a sample passage on justice.\n\nThe forecast was revised.',sourceURL:'https://example.com/report',level:'B1'},id,1);
 assert.equal(d.kind,'personal');assert.equal(d.quiz,undefined);assert.equal(d.guide.length,2);
 assert.equal(s.personal.length,1);assert.equal(documentById(s,id).title,'<Personal>');
 const e=editLibraryEntry(s,id);e.annotations.p0='Private note';e.favorite=true;
 const migrated=normalizeDocumentLibrary(JSON.parse(JSON.stringify(s)));
 assert.equal(readLibraryEntry(migrated,id).annotations.p0,'Private note');assert.equal(migrated.personal[0].sourceURL,'https://example.com/report');
 assert(removePersonalDocument(migrated,id));assert.equal(documentById(migrated,id),null);assert(!Object.hasOwn(migrated.entries,id));
 for(let i=0;i<MAX_PERSONAL-1;i++)addPersonalDocument(s,{title:'Personal '+i,text:'This is a sample passage for the reader.'},'personal-id000000'+i);
 assert.throws(()=>addPersonalDocument(s,{title:'Extra',text:'This is a sample passage for the reader.'},'personal-extra1234'));
});
test('Legacy profile migration bounds imported fields and rejects unknown keys',()=>{
 const old={uid:'legacy',xp:413,credits:80,documentLibrary:{entries:{'magna-carta':{favorite:true,read:'yes',notes:'x'.repeat(5000),highlights:['quote','quote','invalid'],annotations:{p0:'note',invalid:'x'},quiz:99,cloze:'defer',clozeChecked:true,terms:['justice','bad']},evil:{notes:'no'}},lastOpened:'missing'}};
 const p=normalizeProfile(old),e=readLibraryEntry(p.documentLibrary,'magna-carta');
 assert.equal(p.xp,413);assert.equal(p.credits,80);assert.equal(e.notes.length,4000);assert.equal(e.read,false);assert.equal(e.quiz,null);
 assert.deepEqual(e.highlights,['quote']);assert.deepEqual(e.annotations,{p0:'note'});assert.deepEqual(e.terms,['justice']);assert.equal(p.documentLibrary.lastOpened,null);assert(!Object.hasOwn(p.documentLibrary.entries,'evil'));
 assert.deepEqual(createFreshProfile().documentLibrary,freshDocumentLibrary());
});
test('Objective responses, written analysis and self-check are separate evidence',()=>{
 const s=freshDocumentLibrary(),d=DOCUMENT_BY_ID['magna-carta'],e=editLibraryEntry(s,d.id);
 e.read=true;e.quiz=d.quiz.correct;e.cloze='  DEFER. ';e.clozeChecked=true;
 assert(clozeCorrect(d,e.cloze));assert.equal(documentProgress(d,e).objective,2);assert(!documentProgress(d,e).complete);
 e.draft='a';e.reviewed=true;e.checks=[0,1,2];assert(!documentProgress(d,e).complete);
 e.draft=Array(minimumAnalysisWords(d)).fill('word').join(' ');assert(documentProgress(d,e).complete);e.model=false;assert(documentProgress(d,e).complete);
 e.notes='My note';e.annotations.quote='Key point';
 assert.match(exportDocumentNotes(d,e),/legislation.gov.uk/);assert.match(exportDocumentNotes(d,e),/Key point/);
 const firebase=readFileSync(new URL('../src/services/firebase.js',import.meta.url),'utf8');assert.match(firebase,/simulations, documentLibrary, \.\.\.sharedProfile/);
});
