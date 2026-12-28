import { feedbackDetails } from '../services/learning-analytics.js';
import { escHtml as h, $$, on } from '../utils/dom.js';
import { openPedagogyTopic } from '../pages/pedagogy.js';
// The authored answer and rule are disclosed only after submitting a response.
export function feedbackHTML(key,selected,{includeAnswer=true,includeExplanation=true}={}){
 const f=feedbackDetails(key,selected);if(!f)return '';
 return `<div class="ped-feedback"><div class="ped-feedback-answers">${f.chosen!==null&&!f.correctChoice?`<div><span class="text-burgundy">Votre réponse</span><p lang="en">${h(f.chosen)}</p></div>`:''}${includeAnswer?`<div><span class="text-oxford">Réponse attendue</span><p lang="en">${h(f.correct)}</p></div>`:''}</div>${includeExplanation&&f.explanation?`<p><strong>Pourquoi ?</strong> ${h(f.explanation)}</p>`:''}
 ${f.evidence?`<p><strong>Passage justificatif :</strong></p><blockquote lang="en" class="ped-example">${h(f.evidence)}</blockquote>`: ''}<details class="ped-feedback-lesson"><summary>Comprendre la notion : ${h(f.lesson.title)}</summary><p>${h(f.lesson.rule)}</p><p lang="en" class="ped-example">${h(f.lesson.example)}</p><p><strong>Piège fréquent :</strong> ${h(f.lesson.trap)}</p><button type="button" data-ped-topic="${h(f.topic)}" class="ped-link">Ouvrir la mini-leçon et les exercices ciblés →</button></details></div>`;
}
export function bindFeedback(root=document){$$('[data-ped-topic]',root).forEach(b=>on(b,'click',()=>openPedagogyTopic(b.dataset.pedTopic)));}
