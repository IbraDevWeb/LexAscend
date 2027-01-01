import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshKnowledge,normalizeKnowledge,captureKnowledge,collectedCards,knowledgeSummary,sourcesFor,normalizeSource,MAX_KNOWLEDGE_CARDS} from '../src/services/knowledge.js';
import {ruleCapture,englishExerciseCapture,taskCapture} from '../src/services/knowledge-cards.js';
import {findEnglishLesson} from '../src/data/english.js';
import {taskFor} from '../src/services/adaptive-engine.js';
import {FLASHCARDS} from '../src/data/flashcards.js';
import {createFreshProfile,normalizeProfile} from '../src/state/profile.js';
const source={type:'document',id:'magna-carta',part:'0',label:'Magna Carta'};
const draft={en:'Justice',fr:'Justice',deck:'Bibliothèque',ex:'Access to justice.'};
const capture=(s,c,d=draft,src=source,id='test')=>captureKnowledge(s,c,d,src,()=>id);
test('Fiches existantes : normalisation, origine(s), pas de doublon ni confusion entre sens',()=>{
 const s=freshKnowledge(),base={id:'legacy',deck:'Contrats',en:'  Justice ',fr:'JUSTICE',ex:'Existing'};
 const r=capture(s,[base]);assert.equal(r.status,'linked');assert.equal(r.card.id,'legacy');assert.equal(s.cards.length,0);
 assert.equal(capture(s,[base]).status,'existing');
 assert.equal(capture(s,[base],draft,{...source,id:'other'}).status,'linked');
 assert.equal(sourcesFor(s,'legacy').length,2);
 const alternate=capture(s,[base],{...draft,fr:'Équité'});assert.equal(alternate.status,'created');
 assert.equal(capture(s,[base,...s.cards],{...draft,kind:'recall'},source,'recall').status,'created');
 assert.equal(s.cards.length,2);
});
test('Révisions : une fiche préexistante conserve son calendrier, filtre par provenance et échéance',()=>{
 const p=createFreshProfile(),base={id:'legacy',deck:'Contrats',en:'Justice',fr:'Justice'};
 p.fcSM2.legacy={reps:2,interval:6,ease:2.5,due:'2027-01-03'};const before=structuredClone(p.fcSM2);
 capture(p.knowledge,[base]);capture(p.knowledge,[base],{...draft,en:'Court',fr:'Tribunal'},{type:'academy',id:'art1',part:'0',label:'Norman Conquest'});
 const cards=[base,...p.knowledge.cards];assert.deepEqual(p.fcSM2,before);
 assert.deepEqual(knowledgeSummary(p,cards,'2027-01-01'),{total:2,due:1,sources:2});
 assert.equal(collectedCards(p.knowledge,cards,{source:'document',query:'MAGNA'}).length,1);
 assert.equal(collectedCards(p.knowledge,cards,{dueOnly:true,calendar:p.fcSM2,day:'2027-01-01'})[0].en,'Court');
 assert.equal(p.xp,0);assert.equal(p.adaptive.attempts.length,0);
 const restored=normalizeProfile(JSON.parse(JSON.stringify(p)));assert.deepEqual(restored.knowledge,p.knowledge);
});
test('Sources bornées fiables, URLs de veille strictes et import non injectant',()=>{
 assert.equal(normalizeSource({type:'watch',id:'javascript:alert(1)',label:'test'}),null);
 assert.equal(normalizeSource({type:'watch',id:'https://www.ftc.gov.evil.test/a',label:'test'}),null);
 assert.ok(normalizeSource({type:'watch',id:'https://www.ftc.gov/news/a',label:'test'}));
 assert.equal(normalizeSource({type:'english',id:'__proto__',label:'test'}),null);
 const s=freshKnowledge();assert.equal(capture(s,[],draft,{type:'unknown',id:'a',label:'test'}).status,'invalid');
 capture(s,[]);const restored=normalizeKnowledge({...s,links:{...s.links,constructor:[source],bad:[source,source,null]}});
 assert.equal(Object.hasOwn(restored.links,'constructor'),false);assert.equal(restored.links.bad.length,1);assert.equal(restored.cards.length,1);
});
test('Les corrections reliées au manuel sont identiques et ne dévoilent jamais un brouillon utilisateur',()=>{
 const l=findEnglishLesson('b1-perfect'),q=l.items[0],r=ruleCapture(l,0),e=englishExerciseCapture(l,q),t=taskCapture(taskFor('english:b1-perfect:q1'));
 assert.ok(r.draft.fr.includes('past simple'));assert.equal(r.draft.kind,'recall');assert.deepEqual(e.draft,t.draft);
 assert.equal(t.source.type,'error');assert.equal(taskCapture(taskFor('writing:u1')),null);
 assert.equal(englishExerciseCapture(l,{type:'dictation',answers:['a']}),null);
 const s=freshKnowledge();capture(s,[],e.draft,e.source);assert.equal(capture(s,s.cards,t.draft,t.source).status,'linked');assert.equal(s.cards.length,1);
});
test('Capacité limitée sans modifier une fiche ni son échéance',()=>{
 const s=freshKnowledge();s.cards=Array.from({length:MAX_KNOWLEDGE_CARDS},(_,i)=>({id:'knowledge-'+i,en:'Word '+i,fr:'Mot '+i,deck:'Test'}));
 assert.equal(capture(s,s.cards).status,'full');assert.equal(s.cards.length,MAX_KNOWLEDGE_CARDS);
});
