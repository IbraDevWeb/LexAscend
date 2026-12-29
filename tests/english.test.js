import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {ENGLISH_LESSONS,LEVELS,KINDS,TYPES,findEnglishLesson,lessonsForLevel,matchesEnglish,englishCover,englishAlts} from '../src/data/english.js';
import {ENGLISH_TABLES} from '../src/data/english-tables.js';
import {freshEnglish,normalizeEnglish,recordEnglishAnswer,entryFor,lessonProgress,levelProgress,isEnglishCorrect} from '../src/services/english-progress.js';
import {normalizeProfile} from '../src/state/profile.js';

test('40 chapitres originaux, 120 règles, 200 exercices écrits et 40 rédactions',()=>{
 assert.equal(ENGLISH_LESSONS.length,40);assert.equal(new Set(ENGLISH_LESSONS.map(l=>l.id)).size,40);
 for(const level of LEVELS){const lessons=lessonsForLevel(level.id);assert.equal(lessons.length,10); assert.equal(new Set(lessons.map(l=>l.kind)).size,3);}
 for(const l of ENGLISH_LESSONS){assert.ok(KINDS[l.kind]);assert.equal(l.rules.length,3);assert.equal(l.items.length,5);assert.equal(l.visual.length,3);assert.ok(l.writing.check.length===3&&l.writing.model&&l.writing.prompt);assert.ok(l.trap);for(const r of l.rules)assert.ok(r.explanation.length>100&&r.example&&r.translation);for(const q of l.items){assert.ok(TYPES[q.type]&&q.explanation&&q.prompt);assert.ok(q.answers.every(a=>a.trim()&&isEnglishCorrect(q,a)));assert.equal(isEnglishCorrect(q,''),false);}if(l.kind==='verbs')assert.ok(ENGLISH_TABLES[l.id]);}
});
test('12 illustrations locales, descriptions et recherche accent-insensible',()=>{
 const covers=new Set();for(const l of ENGLISH_LESSONS){const path=englishCover(l);covers.add(path);assert.ok(existsSync('public/'+path));assert.ok(englishAlts[l.level+'-'+l.kind]);}assert.equal(covers.size,12);assert.ok(matchesEnglish(findEnglishLesson('a2-past'),'preterit'));assert.ok(!matchesEnglish(findEnglishLesson('a2-past'),'subjonctif'));
});
test('ponctuation et dictées sensibles à la casse, apostrophes normalisées',()=>{
 let q=findEnglishLesson('a2-punctuation').items[0];assert.ok(isEnglishCorrect(q,'I study English on Monday.'));assert.ok(!isEnglishCorrect(q,'i study english on monday'));assert.ok(!isEnglishCorrect(q,'I study English on Monday'));
 q=findEnglishLesson('a2-punctuation').items[4];assert.ok(!isEnglishCorrect(q,'Where is my phone ?'));
 q=findEnglishLesson('a2-punctuation').items[1];assert.ok(isEnglishCorrect(q,'don’t'));assert.ok(!isEnglishCorrect(q,'dont'));
 q=findEnglishLesson('b1-homophones').items[4];assert.ok(!isEnglishCorrect(q,'They’re waiting for their friends over there'));assert.ok(isEnglishCorrect(q,'They’re waiting for their friends over there.'));
});
test('réponses structurales souples sur la ponctuation finale mais non sur la grammaire',()=>{
 const q=findEnglishLesson('a2-questions').items[0];assert.ok(isEnglishCorrect(q,' does he like tea '));assert.ok(!isEnglishCorrect(q,'Does he likes tea?'));
 const q2=findEnglishLesson('a2-questions').items[1];assert.ok(isEnglishCorrect(q2,'They didn’t walk home.'));
});
test('correction et premier essai, révision, chapitre complet dérivés des réponses',()=>{
 const s=freshEnglish(),l=findEnglishLesson('a2-nouns');assert.equal(recordEnglishAnswer(s,l.id,'q1',''),null);assert.equal(recordEnglishAnswer(s,l.id,'bad','an'),null);assert.equal(recordEnglishAnswer(s,l.id,'q1','a').correct,false);assert.equal(lessonProgress(s,l).toReview,1);const retry=recordEnglishAnswer(s,l.id,'q1','an');assert.equal(retry.correct,true);assert.equal(retry.firstCorrect,false);assert.equal(retry.attempts,2);for(const q of l.items.slice(1))recordEnglishAnswer(s,l.id,q.id,q.answers[0]);assert.deepEqual(lessonProgress(s,l),{answered:5,correct:5,firstCorrect:4,total:5,complete:true,toReview:0});assert.equal(levelProgress(s,'A2').done,1);assert.equal(levelProgress(s,'C1').done,0);
});
test('migration et brouillon : pas de faux acquis ni de suppression des autres progrès',()=>{
 const s=freshEnglish();entryFor(s,'a2-nouns').draft='My own paragraph.';s.lessons['bad-id']={answers:{q1:{value:'x'}}};s.lessons['a2-nouns'].answers={q1:{value:'wrong',first:'wrong',attempts:5,correct:true},unknown:{value:'x'}};s.lastLevel='C1';s.lastLesson='bad-id';const p=normalizeProfile({xp:51,credits:72,english:s,moocDone:{example:true}});assert.equal(p.xp,51);assert.equal(p.credits,72);assert.equal(p.moocDone.example,true);assert.equal(p.english.lastLevel,'C1');assert.equal(p.english.lastLesson,null);assert.equal(p.english.lessons['bad-id'],undefined);assert.equal(p.english.lessons['a2-nouns'].draft,'My own paragraph.');assert.equal(lessonProgress(p.english,findEnglishLesson('a2-nouns')).correct,0);assert.deepEqual(normalizeEnglish(null),freshEnglish());
});
