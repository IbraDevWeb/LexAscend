import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ACADEMY_MOOCS, ACADEMY_CULTURE, ACADEMY_COMMERCIAL, COURSES, ACADEMY_SOURCES, TIMELINE_DETAILS, matchesCourse, courseById } from '../src/data/academy.js';
import { answerQuestion, chapterPassed, checkSequence, claimAcademyRewards, courseProgress, editCourse, freshAcademy, legacyRead, normalizeAcademy, optionOrder, readCourse } from '../src/services/academy-progress.js';
import { createFreshProfile, normalizeProfile } from '../src/state/profile.js';
import { TIMELINE } from '../src/data/culture.js';

test('33 dossiers éditoriaux complets et illustrés, sources, vocabulaire et ateliers',()=>{
 assert.equal(ACADEMY_MOOCS.length,10);assert.equal(ACADEMY_CULTURE.length,17);assert.equal(ACADEMY_COMMERCIAL.length,6);
 assert.equal(new Set(COURSES.map(c=>c.id)).size,33);
 const chapters=COURSES.flatMap(c=>c.chapters);assert.equal(chapters.length,93);
 assert.equal(chapters.flatMap(l=>l.questions).length,186);
 assert.equal(chapters.filter(l=>l.enquiry).length,9);assert.equal(chapters.filter(l=>l.practice).length,24);
 const sourceCount=new Set(chapters.flatMap(l=>l.sources));assert.equal(sourceCount.size,67);
 for(const c of COURSES){
  assert.ok(existsSync(new URL('../public/media/academy/'+c.cover+'.webp',import.meta.url)),c.cover);
  assert.ok(c.sequence.length>=3);assert.equal(new Set(c.sequence.map(x=>x[0])).size,c.sequence.length);
  assert.ok(c.capstone.prompt.length>30&&c.capstone.model.length>60);
  for(const [i,l] of c.chapters.entries()){
   assert.ok(l.paragraphs.length>=3);assert.ok(l.paragraphs.join(' ').split(/\s+/).length>=100);
   assert.ok(l.detail.length>40);assert.ok(l.terms.length>=3);
   assert.ok(l.sources.length>0);
   for(const id of l.sources){const s=ACADEMY_SOURCES[id];assert.ok(s?.author&&s?.date&&s?.title&&s?.accessed,id);assert.equal(new URL(s.url).protocol,'https:');}
   for(const [j,q] of l.questions.entries()){
    assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);
    assert.equal(q.options[0],q.answer);assert.ok(q.explanation.length>15);
    assert.deepEqual(optionOrder(c,i,j).sort((a,b)=>a-b),[0,1,2]);
   }
  }
 }
 assert.ok(matchesCourse(courseById('world-egypt'),'Égypte'));
 assert.ok(matchesCourse(courseById('world-edo'),'woodblock'));
 for(const t of TIMELINE){const row=TIMELINE_DETAILS[t.y];assert.ok(row);assert.ok(ACADEMY_SOURCES[row[3]]);assert.ok(courseById(row[4]));}
 assert.ok(TIMELINE_DETAILS['1897'][0].includes('1896'));assert.equal(TIMELINE_DETAILS['1348'][0],'XIVe siècle');
});
test('Les anciens acquis ne terminent pas les nouveaux cours et sont préservés après migration',()=>{
 const c=ACADEMY_MOOCS[0];const p=normalizeProfile({xp:100,credits:61,moocDone:{[c.id]:true},moocLessons:{[c.id+':0']:true},artRead:{art1:true}});
 assert.equal(p.xp,100);assert.equal(p.credits,61);assert.ok(legacyRead(p,c));assert.equal(courseProgress(p.academy,c).complete,false);
 assert.equal(courseProgress(p.academy,c).done,0);assert.deepEqual(claimAcademyRewards(p,c),[]);
});
test('La vraie validation exige deux réponses justes par chapitre et l’ordre exact',()=>{
 const c=ACADEMY_MOOCS[0],p=createFreshProfile(),state=p.academy;
 assert.equal(answerQuestion(state,c,0,0,2),true);assert.equal(chapterPassed(state,c,0),false);
 assert.deepEqual(claimAcademyRewards(p,c),[]);
 answerQuestion(state,c,0,0,0);assert.equal(readCourse(state,c).firstAnswers['0:0'],2);
 assert.equal(answerQuestion(state,c,0,0,1),false);
 answerQuestion(state,c,0,1,0);assert.equal(chapterPassed(state,c,0),true);
 assert.deepEqual(claimAcademyRewards(p,c),[{xp:10,skill:'mooc',cr:4}]);
 assert.deepEqual(claimAcademyRewards(p,c),[]);
 c.chapters.forEach((l,i)=>l.questions.forEach((_,j)=>answerQuestion(state,c,i,j,0)));
 assert.equal(courseProgress(state,c).done,3);assert.equal(courseProgress(state,c).complete,false);
 assert.equal(checkSequence(state,c,[2,0,1]),false);
 assert.equal(courseProgress(state,c).complete,false);
 assert.equal(checkSequence(state,c,[0,1,2]),true);assert.equal(courseProgress(state,c).complete,true);
 assert.equal(checkSequence(state,c,[2,0,1]),true);assert.equal(courseProgress(state,c).complete,true);
 assert.deepEqual(claimAcademyRewards(p,c),[{xp:10,skill:'mooc',cr:4},{xp:10,skill:'mooc',cr:4},{xp:35,skill:'mooc',cr:15}]);
 assert.deepEqual(claimAcademyRewards(p,c),[]);assert.ok(p.moocDone[c.id]);assert.equal(p.weekly.mooc,1);
 assert.equal(p.assessmentHistory.length,0);assert.equal(p.adaptive.attempts.length,0);
});
test('Les faux statuts, réponses invalides et ordres dupliqués ne valident rien',()=>{
 const c=ACADEMY_CULTURE[0],state=normalizeAcademy({version:1,courses:{[c.id]:{position:100,answers:{'0:0':0,'0:1':99,'9:5':0},firstAnswers:{'0:0':2},order:[0,0,0],complete:true,notes:'x'.repeat(5000),draft:{bad:1}},'inconnu':{complete:true}}});
 const p=readCourse(state,c);
 assert.equal(p.position,c.chapters.length);assert.deepEqual(p.answers,{'0:0':0});
 assert.deepEqual(p.order,[]);assert.equal(p.notes.length,4000);assert.equal(p.draft,'');
 assert.equal(state.courses.inconnu,undefined);assert.equal(courseProgress(state,c).complete,false);
 assert.equal(answerQuestion(state,c,999,0,0),false);assert.equal(checkSequence(state,c,[0,0,0]),false);
});
test('Notes, brouillons, position et première tentative survivent à la sauvegarde JSON',()=>{
 const c=ACADEMY_COMMERCIAL[0],s=freshAcademy(),p=editCourse(s,c);
 p.position=1;p.notes='Un repère à retenir';p.draft='My own answer.';
 answerQuestion(s,c,0,0,1);answerQuestion(s,c,0,0,0);
 checkSequence(s,c,[0,1,2]);
 const loaded=normalizeProfile({academy:JSON.parse(JSON.stringify(s))});
 assert.deepEqual(loaded.academy,s);assert.equal(readCourse(loaded.academy,c).notes,p.notes);
 assert.deepEqual(createFreshProfile().academy,freshAcademy());
});
test('Les récompenses des anciens dossiers et des briefings sont idempotentes ; monde et C1 indépendants',()=>{
 const p=createFreshProfile(),courses=[ACADEMY_CULTURE[0],ACADEMY_CULTURE.find(c=>c.id.startsWith('world-')),ACADEMY_COMMERCIAL[0]];
 for(const c of courses){
  c.chapters.forEach((l,i)=>l.questions.forEach((_,j)=>answerQuestion(p.academy,c,i,j,0)));
  checkSequence(p.academy,c,c.sequence.map((_,j)=>j));
  assert.equal(courseProgress(p.academy,c).complete,true);
  const r=claimAcademyRewards(p,c);assert.equal(r.length,c.id.startsWith('world-')?0:1);
  assert.deepEqual(claimAcademyRewards(p,c),[]);
 }
 assert.equal(Object.keys(p.artRead).length,1);assert.equal(Object.keys(p.commDone).length,1);
 assert.equal(p.assessmentHistory.length,0);
});
