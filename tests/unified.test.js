import {test} from 'node:test';
import assert from 'node:assert/strict';
import { ENGLISH_LESSONS,findEnglishLesson } from '../src/data/english.js';
import { COURSES } from '../src/data/academy.js';
import { WATCH_DESKS } from '../src/data/watch-learning.js';
import { CURRICULUM_TASKS,PREREQUISITES,englishKey,englishWritingKey,academyKey,watchKey,domainFor,lessonEvidence,recommendLessons,programPlan,periodReport,adequateBrief,adequateWriting } from '../src/services/unified-curriculum.js';
import { TASKS,taskFor,freshAdaptive,normalizeAdaptive,recordAttempt,planSession,finishStep,currentStep,skillSummary,recommendedLevel,itemStatus } from '../src/services/adaptive-engine.js';
import { createFreshProfile,normalizeProfile } from '../src/state/profile.js';
import { recordEnglishAnswer,lessonProgress } from '../src/services/english-progress.js';
import { answerQuestion,courseProgress } from '../src/services/academy-progress.js';
import {learningReport} from '../src/services/learning-analytics.js';
const day='2026-12-29',tomorrow='2026-12-30';
const objective=score=>({type:'objective',score});
const watchArticle='https://www.judiciary.uk/judgments/example/';
test('Catalogue unifié complet, identifiants stables, prérequis réels et sans cycles',()=>{
 const typed=ENGLISH_LESSONS.flatMap(l=>l.items.filter(q=>q.type!=='dictation'));
 const quizzes=COURSES.flatMap(c=>c.chapters.flatMap(l=>l.questions));
 assert.equal(CURRICULUM_TASKS.length,typed.length+quizzes.length+ENGLISH_LESSONS.length+Object.keys(WATCH_DESKS).length);
 assert.equal(new Set(TASKS.map(t=>t.key)).size,TASKS.length);
 for(const l of ENGLISH_LESSONS){
  assert.equal(taskFor(englishWritingKey(l.id)).kind,'english-writing');
  for(const q of l.items)assert.equal(!!taskFor(englishKey(l.id,q.id)),q.type!=='dictation');
  function walk(id,visited){assert.ok(findEnglishLesson(id));assert.ok(!visited.has(id));for(const p of PREREQUISITES[id]||[])walk(p,new Set([...visited,id]));}
  walk(l.id,new Set());
 }
});
test('Séances mixtes, budget, rotation et absence de publication gérée',()=>{
 for(const level of ['A2','B1','B2','C1'])for(const minutes of [10,20,30,45]){
  const p=createFreshProfile();p.adaptive.settings={level,minutes,focus:'balanced',goal:'C1'};
  const s=planSession(p.adaptive,p,day,'daily',{watchDesks:['cases']});
  const tasks=s.steps.map(x=>taskFor(x.key));
  assert.ok(tasks.reduce((n,t)=>n+t.minutes,0)<=minutes);
  assert.ok(tasks.some(t=>t.kind==='english'&&t.level===level));
  assert.ok(tasks.some(t=>t.kind==='academy'||t.kind==='watch'));
  if(minutes>=20){assert.ok(tasks.some(t=>t.kind==='academy'));assert.ok(tasks.some(t=>t.kind==='watch'&&t.desk==='cases'));}
  if(minutes>=30){assert.ok(tasks.some(t=>t.kind==='english-writing'));assert.ok(new Set(tasks.filter(t=>t.kind==='academy').map(domainFor)).size>=2);}
  assert.equal(p.adaptive.attempts.length,0);
 }
 const p=createFreshProfile(),s=planSession(p.adaptive,p,day,'daily',{watchDesks:[]});
 assert.ok(s.steps.every(x=>taskFor(x.key).kind!=='watch'));
 const domains=new Set();
 for(const d of [day,tomorrow,'2026-12-31']){const a=freshAdaptive();const s=planSession(a,{},d);s.steps.forEach(x=>domains.add(domainFor(taskFor(x.key))));}
 assert.ok(domains.has('mooc')&&domains.has('culture')&&domains.has('commercial'));
});
test('Réponses libres : progression réelle, erreur conservée, révision ciblée et reprise',()=>{
 const p=createFreshProfile(),l=findEnglishLesson('b1-quantifiers'),q=l.items[0],key=englishKey(l.id,q.id),a=p.adaptive;
 let r=recordEnglishAnswer(p.english,l.id,q.id,'wrong');assert.equal(r.correct,false);assert.ok(recordAttempt(a,key,objective(0),day));
 r=recordEnglishAnswer(p.english,l.id,q.id,q.answers[0]);assert.equal(r.correct,true);assert.equal(recordAttempt(a,key,objective(100),day),false);
 assert.equal(lessonProgress(p.english,l).correct,1);assert.equal(lessonEvidence(a,l).status,'review');
 const s=planSession(a,p,tomorrow);assert.equal(s.steps[0].key,key);assert.equal(s.steps[0].reason,'error');
 const restored=normalizeProfile(JSON.parse(JSON.stringify(p)));assert.equal(restored.adaptive.session.id,s.id);
 assert.ok(finishStep(restored.adaptive,s.id,key,objective(100),tomorrow));assert.equal(itemStatus(restored.adaptive,key).due,'2027-01-02');
 assert.equal(lessonEvidence(restored.adaptive,l).status,'practiced');
});
test('Consolidation : plusieurs exercices et une réussite espacée, jamais XP ou anciennes réponses',()=>{
 const p=createFreshProfile(),l=findEnglishLesson('b1-quantifiers'),a=p.adaptive;
 for(const q of l.items)recordEnglishAnswer(p.english,l.id,q.id,q.answers[0]);
 assert.equal(lessonEvidence(a,l).status,'unobserved');
 for(const q of l.items.slice(0,3))recordAttempt(a,englishKey(l.id,q.id),objective(100),day);
 assert.equal(lessonEvidence(a,l).status,'practiced');
 recordAttempt(a,englishKey(l.id,l.items[0].id),objective(100),'2027-01-01');
 assert.equal(lessonEvidence(a,l).status,'consolidated');
 recordAttempt(a,englishKey(l.id,l.items[1].id),objective(0),'2027-01-02');
 assert.equal(lessonEvidence(a,l).status,'review');
 assert.equal(recommendLessons(a,p,'2027-01-02','B1')[0].id,l.id);
});
test('Cours d’académie : connaissance distincte des scores linguistiques, validation exacte',()=>{
 const p=createFreshProfile(),c=COURSES[0],t=taskFor(academyKey(c.id,0,0)),a=p.adaptive;
 assert.equal(recordAttempt(a,t.key,objective(100),day),false);
 assert.equal(recordAttempt(a,t.key,{type:'knowledge',score:100,selected:1},day),false);
 assert.ok(answerQuestion(p.academy,c,0,0,1));assert.ok(recordAttempt(a,t.key,{type:'knowledge',score:0,selected:1},day));
 assert.ok(answerQuestion(p.academy,c,0,0,0));assert.equal(recordAttempt(a,t.key,{type:'knowledge',score:100,selected:0},day),false);
 assert.equal(courseProgress(p.academy,c).complete,false);assert.equal(skillSummary(a,'reading').score,null);
 assert.equal(recommendedLevel(a,'reading'),'B1');
 const report=periodReport(a,day,7,taskFor);assert.equal(report.knowledge,1);assert.equal(report.knowledgeAccuracy,0);assert.equal(report.accuracy,null);
 assert.equal(learningReport(p,7,day).skills.find(x=>x.id==='reading').observations,0);
 assert.equal(normalizeAdaptive(a).attempts[0].result.selected,1);
});
test('Veille et rédaction libre non notées, URLs authentifiables, texte brut non dupliqué dans les preuves',()=>{
 const a=freshAdaptive(),k=watchKey('cases'),w=englishWritingKey('a2-nouns');
 assert.equal(recordAttempt(a,k,{type:'practice'},day),false);
 assert.equal(recordAttempt(a,k,{type:'practice',articleId:'https://evil.example/a'},day),false);
 assert.equal(recordAttempt(a,k,{type:'objective',score:100,articleId:watchArticle},day),false);
 assert.ok(recordAttempt(a,k,{type:'practice',articleId:watchArticle,text:'PRIVATE'},day));
 assert.ok(recordAttempt(a,w,{type:'practice',text:'PRIVATE'},day));
 assert.equal(recordAttempt(a,w,objective(100),tomorrow),false);
 const restored=normalizeAdaptive(a);assert.equal(restored.attempts[0].result.articleId,watchArticle);assert.ok(!JSON.stringify(restored).includes('PRIVATE'));
 assert.equal(skillSummary(a,'writing').score,null);
 assert.equal(adequateBrief('word '.repeat(25)),false);assert.equal(adequateWriting('hello'),false);
 assert.equal(adequateBrief('The court considered the evidence before issuing a decision. The article explains the procedural context but does not confirm the final outcome.'),true);
});
test('Itinéraire daté au lancement, bilan non certificatif et périodes exactes',()=>{
 const a=freshAdaptive();a.settings.level='A2';a.settings.goal='C1';
 let plan=programPlan(a,day);assert.equal(plan.started,false);assert.deepEqual(plan.phases.map(p=>p.level),['A2','B1','B2','C1']);
 planSession(a,{},day,'diagnostic');assert.equal(a.programStart,null);
 const b=freshAdaptive();b.settings.level='A2';planSession(b,{},day);assert.equal(b.programStart,day);
 assert.equal(programPlan(b,'2027-01-19').week,4);assert.equal(programPlan(b,'2028-01-01').week,12);
 const key=englishKey('a2-nouns','q1');recordAttempt(b,key,objective(0),'2026-12-22');recordAttempt(b,key,objective(100),day);recordAttempt(b,key,objective(0),tomorrow);
 const week=periodReport(b,day,7,taskFor),month=periodReport(b,day,30,taskFor);
 assert.equal(week.observations,1);assert.equal(week.accuracy,100);assert.equal(month.observations,2);assert.equal(month.accuracy,50);
 assert.equal(normalizeAdaptive(b).programStart,day);assert.equal(normalizeAdaptive({settings:{level:'B2',goal:'A2'}}).settings.goal,'B2');
});
