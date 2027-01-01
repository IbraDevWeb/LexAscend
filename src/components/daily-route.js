import {describePlan,weekRoute,sessionOutcome} from '../services/daily-route.js';
import {escHtml as h} from '../utils/dom.js';
const dateLabel=day=>new Date(day+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
export function dailyPlanHTML(plan,{compact=false,part="all"}={}){
  const p=describePlan(plan);
  if(!p.priority)return part==='list'?'':'<p class="text-sm text-muted">Aucune activité disponible avec ces réglages. Changez de priorité, de durée ou de palier.</p>';
  const list=rows=>rows.map((r)=>`<li data-daily-key="${h(r.key)}"><div class="daily-route-index" aria-hidden="true">${String(p.rows.indexOf(r)+1).padStart(2,'0')}</div><div class="daily-route-item"><strong>${h(r.title)}</strong><small>${h(r.context)}</small>${compact?'':`<small class="daily-route-reason">${h(r.reason)}</small>`}</div><span class="daily-route-time">${r.minutes} min</span></li>`).join('');
  if(compact)return `<div class="daily-home-focus"><span class="section-eyebrow">${p.done?'À reprendre':'Première activité'}</span><strong>${h(p.priority.title)}</strong><small>${h(p.priority.reason)} · ${p.priority.minutes} min · ${p.rows.filter(x=>x.status==='pending').length} activité(s) restante(s)</small></div>`;
  const summary=`<div class="daily-route-heading"><div><p class="section-eyebrow">Plan de séance</p><h3 class="font-serif text-xl">Votre objectif : ${h(p.priority.title)}</h3><p class="text-sm text-muted mt-1">${h(p.priority.goal)}</p></div><span class="daily-route-total">~${p.minutes} min · ${p.rows.length} activités</span></div><p class="text-xs text-muted">${p.revisions?p.revisions+' révision(s) ou erreur(s) à retravailler dans ce programme.':'Découverte et application progressive.'} ${p.transfers?p.transfers+' nouvel(s) exercice(s) sur une notion déjà travaillée. ':''}Ordre prévu, durée estimée.</p>`;
  const itinerary=`<ol class="daily-route-list">${list(p.rows.slice(0,3))}</ol>${p.rows.length>3?`<details class="daily-route-more"><summary>Voir les ${p.rows.length-3} activités suivantes</summary><ol class="daily-route-list" start="4">${list(p.rows.slice(3))}</ol></details>`:''}`;
  return part==='summary'?summary:part==='list'?itinerary:summary+itinerary;
}
export function weekHTML(state,profile,day,options){
  const rows=weekRoute(state,profile,day,options);
  return `<section class="daily-week" aria-label="Cette semaine"><div class="daily-route-heading"><h3 class="font-serif text-xl">Cette semaine</h3><small class="text-muted">${h(dateLabel(rows[0].day))} – ${h(dateLabel(rows[6].day))}</small></div><div class="daily-week-grid">${rows.map((d,i)=>`<div class="daily-week-day ${d.today?'is-today':''}" ${d.today?'aria-current="date"':''}><span>${['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'][i]}</span><strong>${Number(d.day.slice(-2))}</strong><small>${d.future?(d.due?d.due+' à revoir':'—'):(d.attempts?d.attempts+' act.':'—')}</small>${d.complete?'<span class="daily-week-check" aria-label="Séance terminée">✓</span>':d.today&&d.due?`<small class="daily-week-due">${d.due} à revoir</small>`:''}</div>`).join('')}</div><p class="text-xs text-muted">Activités observées jusqu’à aujourd’hui ; à venir, uniquement les échéances déjà connues. Le plan est recalculé chaque jour.</p></section>`;
}
export function outcomeHTML(s,state,profile,day,options){
  const o=sessionOutcome(s,state,profile,day,options);
  const score=(r,label)=>r.count?`<div><strong>${r.score} %</strong><small>${label} · n=${r.count}</small></div>`:'';
  return `<div class="daily-outcome"><div class="daily-outcome-metrics">${score(o.objective,'Exercices objectifs')}${score(o.knowledge,'Connaissances')}${score(o.ai,'Évaluation IA')}${o.practice||o.self?`<div><strong>${o.practice+o.self}</strong><small>Sans note objective</small></div>`:''}</div><p class="text-xs text-muted">${o.skipped+o.pending?o.skipped+o.pending+' activité(s) non effectuée(s). ':''}${o.next?'Prochaine échéance issue de cette séance : '+h(dateLabel(o.next))+'.':'Aucune prochaine échéance datée pour cette séance.'}</p></div>`;
}
