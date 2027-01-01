import {TASKS,SKILLS,dayKey,isFinished,previewTargetedSession,planTargetedSession} from '../services/adaptive-engine.js';
import {personalizationReport,evidenceText} from '../services/personalization.js';
import {dailyPlanHTML} from './daily-route.js';
import {escHtml as h} from '../utils/dom.js';

const labels={priority:'Priorité',signal:'Signal isolé',recovery:'À consolider',improved:'Amélioration observée'};
const dayLabel=day=>new Date(day+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
export function mountPersonalization(root,{profile,onToggle,onStart,onResume,onResource}){
 if(!root)return;
 const day=dayKey(),state=profile.adaptive,report=personalizationReport(state,TASKS,day);
 const active=state.session&&!isFinished(state.session);
 const row=g=>`<article class="personal-row"><div class="personal-evidence"><p class="personal-label personal-${g.status}">${h(labels[g.status])} · ${h(SKILLS[g.skill])}${g.level?' · '+h(g.level):''}</p><h3>${h(g.title)}</h3><p class="text-sm text-muted">${h(evidenceText(g))}</p><p class="text-xs text-muted">Dernière difficulté : ${h(dayLabel(g.lastFailure))}</p></div><div class="personal-actions">${g.status==='improved'?'':active?'<button type="button" class="coach-secondary" data-personal-resume>Reprendre la séance →</button>':`<button type="button" class="coach-secondary" data-personal-preview="${h(g.id)}">Révision ciblée →</button>`}${onResource?`<button type="button" class="curriculum-link" data-personal-resource="${h(g.id)}">${g.domain==='oral'?'Réécouter':'Revoir la notion'} →</button>`:''}</div></article>`;
 const improved=report.groups.filter(g=>g.status==='improved');
 root.innerHTML=`<section class="coach-panel card-paper personal-panel" aria-label="Vos priorités"><div class="personal-heading"><div><h2 class="font-serif text-2xl" data-pixel="progress">Vos priorités</h2><p class="text-xs text-muted mt-1">Difficultés observées dans les 90 derniers jours · ${report.objective} réponse(s) objective(s) reliée(s) à une notion.</p></div>${onToggle?`<label class="personal-toggle"><input type="checkbox" data-personal-toggle ${profile.personalization?.enabled!==false?'checked':''}><span>Adapter la séance du jour aux difficultés</span></label>`:''}</div>
 ${report.priorities.length?`<div class="personal-list">${report.priorities.slice(0,3).map(row).join('')}</div>${report.priorities.length>3?`<details class="personal-more"><summary>Voir les ${report.priorities.length-3} autres notions à travailler</summary>${report.priorities.slice(3).map(row).join('')}</details>`:''}`:`<p class="personal-empty text-sm">${report.objective?'Aucune difficulté à retravailler dans les réponses analysées. Cela ne signifie pas que toutes les notions sont maîtrisées.':'Pas encore de difficulté observée. Effectuez quelques exercices : les priorités apparaîtront à partir de vos réponses, pas d’un score supposé.'}</p>`}
 ${improved.length?`<details class="personal-more"><summary>${improved.length} notion(s) en amélioration — voir les preuves</summary>${improved.map(row).join('')}</details>`:''}
 <div data-personal-plan hidden></div><p data-personal-message class="text-xs text-muted" role="status" aria-live="polite"></p>
 <details class="personal-more"><summary>Comment ces priorités sont-elles déterminées ?</summary><p class="text-xs text-muted mt-2">Une réponse sous 70 % constitue un signal. Deux exercices différents encore en difficulté, ou un même échec répété sur plusieurs jours, deviennent prioritaires. Une amélioration n’est constatée qu’après correction des échecs et deux réussites distinctes après le dernier échec, dont au moins une sur un autre exercice. Seules les premières réponses objectives de chaque jour comptent. Les notes IA, auto-évaluations et connaissances culturelles sont exclues. Ce suivi n’est pas une certification CECRL.</p></details></section>`;
 const box=root.querySelector('[data-personal-plan]'),message=root.querySelector('[data-personal-message]');
 const byId=id=>report.groups.find(g=>g.id===id);
 root.querySelector('[data-personal-toggle]')?.addEventListener('change',e=>onToggle(e.target.checked));
 root.querySelectorAll('[data-personal-resume]').forEach(b=>b.onclick=()=>onResume?.());
 root.querySelectorAll('[data-personal-resource]').forEach(b=>b.onclick=()=>onResource?.(byId(b.dataset.personalResource)));
 function show(id){
  box.hidden=false;message.textContent='';
  const g=byId(id),plan=previewTargetedSession(state,id,profile,day);
  box.innerHTML=`<div class="personal-preview"><h3 class="font-serif text-xl">${h(g.title)} · révision de 10 min maximum</h3>${plan?dailyPlanHTML(plan):'<p class="text-sm text-muted mt-2">Aucun exercice inédit ou arrivé à échéance sur cette notion aujourd’hui. Vous pouvez revoir le cours en attendant.</p>'}<div class="personal-actions">${plan?'<button type="button" class="coach-primary" data-personal-launch>Démarrer cette révision →</button>':''}<button type="button" class="coach-secondary" data-personal-cancel>Fermer</button></div></div>`;
  box.querySelector('[data-personal-cancel]').onclick=()=>{box.hidden=true;box.innerHTML='';};
  if(plan)box.querySelector('[data-personal-launch]').onclick=()=>{
   const fresh=previewTargetedSession(state,id,profile,dayKey());
   if(!fresh||fresh.day!==day||JSON.stringify(fresh.steps)!==JSON.stringify(plan.steps)){box.hidden=true;message.textContent='Le programme a changé. Ouvrez à nouveau les priorités pour vérifier la révision.';return;}
   const session=planTargetedSession(state,id,profile,day);
   if(session)onStart?.(session);
  };
  box.scrollIntoView({block:'nearest'});
  box.querySelector('button')?.focus({preventScroll:true});
 }
 root.querySelectorAll('[data-personal-preview]').forEach(b=>b.onclick=()=>show(b.dataset.personalPreview));
}
