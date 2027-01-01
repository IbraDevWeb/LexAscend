import {findEnglishLesson} from '../data/english.js';
// Editorial capture templates; answers are catalogue content, never a learner's
// private draft or imagined correction.
export function ruleCapture(l,i){
 const r=l?.rules?.[i];if(!r)return null;
 return {draft:{kind:'recall',deck:'Grammaire & syntaxe',en:r.heading+' — explique la règle.',fr:r.explanation,ex:r.example+' — '+r.translation},source:{type:'english',id:l.id,part:'rule-'+i,label:l.level+' · '+l.title+' · '+r.heading}};
}
export function englishExerciseCapture(l,q){
 if(!l||!q||q.type==='dictation'||!q.answers?.length)return null;
 return {draft:{kind:'recall',deck:'Corrections',en:q.prompt,fr:q.answers.join(' / '),ex:q.explanation},source:{type:'english',id:l.id,part:'exercise-'+q.id,label:l.level+' · '+l.title+' · exercice '+(l.items.indexOf(q)+1)}};
}
export function taskCapture(t){
 if(!t||!['choice','english'].includes(t.kind))return null;
 if(t.kind==='english'){const l=findEnglishLesson(t.lessonId),q=l?.items.find(x=>x.id===t.itemId),data=englishExerciseCapture(l,q);return data?{...data,source:{type:'error',id:t.key,part:'',label:data.source.label+' · correction'}}:null;}
 const front=t.q,answer=t.kind==='english'?t.answer:t.opts?.[t.a];
 if(!front||!answer)return null;
 return {draft:{kind:'recall',deck:'Corrections',en:front,fr:answer,ex:t.explanation||''},source:{type:'error',id:t.key,part:'',label:(t.title||t.label||'Exercice')+' · correction'}};
}
export function topicCapture(id,t){
 if(!t)return null;
 return {draft:{kind:'recall',deck:'Fiches méthode',en:t.title+' — explique la règle.',fr:t.rule,ex:t.example},source:{type:'topic',id,part:'',label:t.title}};
}
