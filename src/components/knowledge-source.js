import {getArticles} from '../state/content.js';
import {LEGAL_DICT} from '../data/reference.js';
import {appState} from '../state/store.js';
import {findEnglishLesson} from '../data/english.js';
import {courseById,courseKind} from '../data/academy.js';
import {documentById} from '../services/document-library.js';
import {taskFor} from '../services/adaptive-engine.js';
import {TOPICS,topicForTask} from '../data/pedagogy.js';
import {switchView} from '../app/navigation.js';
import {openCurriculum} from './curriculum-panel.js';
import {focusDocument} from '../pages/library.js';
import {openPedagogyTopic,openPedagogyErrors} from '../pages/pedagogy.js';
import {openCollectedWatch} from '../pages/watch.js';
import {normalizeSource} from '../services/knowledge.js';

export function followKnowledgeSource(raw){
 const s=normalizeSource(raw);if(!s)return false;
 if(s.type==='english'){
  if(!findEnglishLesson(s.id))return false;
  openCurriculum(s.id,'english');
  const selector=s.part.startsWith('rule-')?'[data-knowledge-rule]':s.part.startsWith('exercise-')?'[data-english-exercise]':null;
  if(selector){const key=s.part.slice(s.part.indexOf('-')+1);[...document.querySelectorAll(selector)].find(el=>el.dataset.knowledgeRule===key||el.dataset.englishExercise===key)?.scrollIntoView({block:'center',behavior:'instant'});}
  return true;
 }
 if(s.type==='academy'){const c=courseById(s.id),chapter=Number(s.part);if(!c||!Number.isInteger(chapter)||chapter<0||chapter>=c.chapters.length)return false;openCurriculum(c.id,courseKind(c),chapter);return true;}
 if(s.type==='document'){if(!documentById(appState.profile.documentLibrary,s.id))return false;focusDocument(s.id);switchView('library');return true;}
 if(s.type==='watch')return openCollectedWatch(s.id);
 if(s.type==='topic'){if(!Object.hasOwn(TOPICS,s.id))return false;openPedagogyTopic(s.id);return true;}
 if(s.type==='error'){const t=taskFor(s.id);if(!t)return false;if(t.lessonId)return followKnowledgeSource({type:'english',id:t.lessonId,part:'exercise-'+t.itemId,label:s.label});const topic=topicForTask(t);if(topic&&Object.hasOwn(TOPICS,topic))openPedagogyTopic(topic);else openPedagogyErrors();return true;}
 if(s.type==='culture'){const i=getArticles().findIndex(a=>a.id===s.id);if(i<0)return false;appState.artIdx=i;appState.cultureOpenId=null;appState.cultTab='essays';switchView('culture');const legacy=document.getElementById('cult-legacy');if(legacy){legacy.open=true;legacy.scrollIntoView({block:'start',behavior:'instant'});}return true;}
 if(s.type==='reference'){switchView('reference');document.querySelector('[data-reftab=dict]')?.click();const entry=LEGAL_DICT[Number(s.part)],field=document.getElementById('ldict-search'),category=document.getElementById('ldict-cat');if(entry&&field){if(category)category.value='ALL';field.value=entry[1];field.dispatchEvent(new Event('input',{bubbles:true}));}return true;}
 return false;
}
