import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSESSMENT_VERSION, FORMS, RUBRICS } from '../src/data/assessment.js';
import { createSession, recordFromSession, scoreReception, receptionPass, combineRatings, productionPass, assessHistory, normalizeHistory, normalizeRecord, skillStatus, wordCount } from '../src/services/assessment.js';
import { isTrainingRating, isScore } from '../src/services/training-rating.js';
import { createFreshProfile, normalizeProfile } from '../src/state/profile.js';

const evidence='concrete relevant evidence';
const rating=(kind,score=3)=>({assessable:true,criteria:Object.fromEntries(RUBRICS[kind].map(([key])=>[key,{score,evidence,feedback:'Appréciation argumentée.'}]))});
const production=kind=>combineRatings(kind,rating(kind),rating(kind),evidence);
const high={correct:9,total:10,passages:[5,4]};
const record=(formId,attempt=1,overrides={})=>({version:ASSESSMENT_VERSION,formId,attempt,date:new Date().toISOString(),reading:high,listening:high,writing:production('writing'),speaking:production('speaking'),...overrides});

test('Les sujets contiennent 40 items distincts et un corrigé unique par item',()=>{
  const questions=FORMS.flatMap(f=>[...f.reading,...f.listening].flatMap(b=>b.questions));
  assert.equal(questions.length,40);assert.equal(new Set(questions.map(x=>x.id)).size,40);
  for(const f of FORMS){assert.equal(f.reading.length,2);assert.equal(f.listening.length,2);
    for(const b of [...f.reading,...f.listening]){assert.equal(b.questions.length,5);if(f.listening.includes(b))assert.ok(b.text.length<=1200);
      for(const q of b.questions){assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.answer));assert.ok(q.why.length>10);}
    }
  }
});
test('Mélange des options sans changer les bonnes réponses ; score exact et sans réponse par défaut',()=>{
  const s=createSession(FORMS[0],1,()=>0);
  assert.notDeepEqual(s.blocks[0].questions[0].options,FORMS[0].reading[0].questions[0].options);
  assert.equal(scoreReception(s.blocks,s.answers,s.heard,'reading'),null);
  for(const b of s.blocks)for(const q of b.questions)s.answers[q.id]=q.answer;
  assert.equal(scoreReception(s.blocks,s.answers,s.heard,'reading').correct,10);
  assert.equal(scoreReception(s.blocks,s.answers,s.heard,'listening'),null);
  for(const b of s.blocks.filter(x=>x.kind==='listening'))s.heard[b.id]=1;
  assert.equal(scoreReception(s.blocks,s.answers,s.heard,'listening').correct,10);
  assert.equal(recordFromSession(s).writing,null);
});
test('Les seuils sont non compensatoires et les réponses incomplètes restent non évaluées',()=>{
  assert.equal(receptionPass({correct:8,total:10,passages:[5,3]}),true);
  assert.equal(receptionPass({correct:7,total:10,passages:[5,2]}),false);
  assert.equal(receptionPass({correct:9,total:10,passages:[5,2]}),false);
  assert.equal(receptionPass(null),false);
  assert.equal(skillStatus(record('A',1,{speaking:null}),'speaking'),'missing');
  assert.equal(assessHistory([record('A'),record('B',1,{writing:null})]).status,'incomplete');
  assert.equal(assessHistory([record('A'),record('B',1,{reading:{correct:7,total:10,passages:[5,2]}})]).status,'below');
});
test('Deux sujets inédits complets requis ; aucune compensation ni assimilation des XP',()=>{
  assert.equal(assessHistory([]).status,'none');
  assert.equal(assessHistory([record('A')]).status,'incomplete');
  assert.equal(assessHistory([record('A'),record('B')]).status,'convergent');
  assert.equal(assessHistory([record('A',2),record('B')]).status,'rehearsed');
  const p=normalizeProfile({...createFreshProfile(),xp:999999,diagnostic:{scores:{Oral:'C1'}},assessmentHistory:[]});
  assert.equal(p.xp,999999);assert.equal(assessHistory(p.assessmentHistory).status,'none');
  assert.equal(p.diagnostic.scores.Oral,'C1');assert.equal(p.assessmentSeen.A,0);
});
test('Double correction : minimum, désaccord et preuve vérifiable au lieu de moyenne',()=>{
  const a=rating('writing',4),b=rating('writing',3);
  assert.equal(productionPass('writing',combineRatings('writing',a,b,evidence)),true);
  b.criteria.accuracy.score=2;
  const r=combineRatings('writing',a,b,evidence);
  assert.equal(r.scores.accuracy,2);assert.deepEqual(r.disagreement,['accuracy']);assert.equal(productionPass('writing',r),false);
  const c=rating('speaking',2);
  assert.equal(productionPass('speaking',combineRatings('speaking',c,c)),false);
});
test('Malformation, hallucination d’extrait et non-évaluable ne donnent aucune note',()=>{
  assert.equal(combineRatings('writing',rating('writing'),rating('writing'),'unrelated text'),null);
  assert.equal(combineRatings('speaking',{assessable:false},rating('speaking')),null);
  const a=rating('speaking');a.criteria.fluency.score='4';
  assert.equal(combineRatings('speaking',a,rating('speaking')),null);
  const b=rating('writing');delete b.criteria.task;
  assert.equal(combineRatings('writing',b,rating('writing'),evidence),null);
  const c=rating('writing');c.criteria.task.score=99;
  assert.equal(combineRatings('writing',c,rating('writing'),evidence),null);
});
test('La sauvegarde résumée ignore les champs non reconnus et ne conserve ni enregistrement ni texte',()=>{
  const raw={...record('A'),writing:{...production('writing'),studentText:'secret'},audio:'secret',level:'C1'};
  const clean=normalizeRecord(raw);
  assert.ok(clean);assert.equal(JSON.stringify(clean).includes('secret'),false);assert.equal(clean.writing.details,undefined);
  assert.equal(clean.level,undefined);
  assert.equal(normalizeHistory([{...raw,version:'v0'},{}]).length,0);
  const p=normalizeProfile({assessmentHistory:[clean],assessmentSeen:{A:0,B:'99'}});
  assert.equal(p.assessmentSeen.A,1);assert.equal(p.assessmentSeen.B,0);
});
test('Le dernier résultat prévaut sur un ancien succès, et zéro est une note réelle',()=>{
  assert.equal(assessHistory([record('A',2,{writing:null}),record('A'),record('B')]).status,'incomplete');
  assert.equal(isScore(0),true);assert.equal(isScore('70'),false);assert.equal(isScore(101),false);
  assert.equal(isTrainingRating({total:50,a:25,b:25,feedback:'test'},['a','b'],25),true);
  assert.equal(isTrainingRating({total:100,a:25,b:25,feedback:'test'},['a','b'],25),false);
  assert.equal(wordCount("Don't invent a cross-border rule."),5);
});
