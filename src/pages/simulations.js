import { createOralRecorder } from "../services/oral-recorder.js";
import { SIMULATION_CASES,SIM_CASE_BY_ID,SIMULATION_SOURCES,SIM_QUALITY,simCover,simulationKey } from '../data/simulations.js';
import { caseEntry,stageFor,startSimulation,consultDocument,updatePending,submitDecision,decisionFeedback,saveSimulationDraft,finishSimulation,setSelfCheck,simulationReport,simulationSummary,wordStats } from '../services/simulation-engine.js';
import { appState } from '../state/store.js';
import { saveState } from '../services/storage.js';
import { dayKey } from '../services/adaptive-engine.js';
import { trackPractice } from '../services/adaptive-tracking.js';
import { $,escHtml as h } from '../utils/dom.js';

let selected=null,docId=null,archiveIndex=null,level='all',filter='',timer=null,recorderClose=null;
const state=()=>appState.profile.simulations;
const root=()=>$('simulation-root');
const date=v=>v?.split('-').reverse().join('/')||'';
const q=selector=>root()?.querySelector(selector);
const all=selector=>[...(root()?.querySelectorAll(selector)||[])];
const on=(selector,fn)=>q(selector)?.addEventListener('click',fn);
const button=(text,action,primary=false)=>`<button type="button" class="${primary?'sim-primary':'sim-secondary'}" data-sim-action="${action}">${h(text)}</button>`;
const status=(text)=>{const el=q('[data-sim-status]');if(el)el.textContent=text;};
function persist(){if(timer){clearTimeout(timer);timer=null;}saveState(true,{cloud:false});}
function queued(){if(timer)clearTimeout(timer);timer=setTimeout(persist,180);}
export function leaveSimulations(){if(timer)persist();recorderClose?.();recorderClose=null;}
globalThis.addEventListener?.('pagehide',leaveSimulations);
export function focusSimulation(id){if(SIM_CASE_BY_ID(id)){selected=id;docId=null;archiveIndex=null;}else {selected=null;docId=null;archiveIndex=null;}}
const scrollToStage=()=>q('[data-sim-stage]')?.scrollIntoView({block:'start',behavior:'instant'});
const orderedChoices=(c,s)=>{const shift=[...c.id+s.id].reduce((n,x)=>n+x.charCodeAt(0),0)%s.choices.length;return [...s.choices.slice(shift),...s.choices.slice(0,shift)];};
const stageText=(c,a)=>a?.completed?'Dossier clôturé':a?'Étape '+Math.min(a.decisions.length+1,4)+'/4':'Non commencé';
const docLabel=(c,id)=>{const d=c.docs.find(d=>d.id===id);return d?id+' · '+d.title:id;};
const sourcesHTML=c=>`<details class="sim-sources"><summary>Repères professionnels &amp; sources</summary><p>Le scénario, les personnes, documents, clauses et conséquences sont entièrement fictifs. Ces ressources inspirent les méthodes de travail, pas une règle de droit applicable au dossier.</p><ul>${c.sources.map(id=>{const s=SIMULATION_SOURCES[id];return `<li><a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">${h(s.publisher)} — ${h(s.title)} ↗</a><p>${h(s.note)}</p></li>`;}).join('')}</ul></details>`;
const vocabHTML=c=>`<details class="sim-vocab"><summary>Lexique du dossier · ${c.vocab.length} expressions</summary><dl>${c.vocab.map(([en,fr])=>`<div><dt lang="en">${h(en)}</dt><dd>${h(fr)}</dd></div>`).join('')}</dl></details>`;
function catalog(){
 const s=simulationSummary(state());
 root().innerHTML=`<header class="sim-index-hero"><div class="sim-index-copy"><p class="sim-overline">LexAscend · Atelier professionnel</p><h1>Dans le<br>cabinet.</h1><p>Des dossiers à instruire, des décisions à défendre, des documents à rédiger. Travaillez comme un juriste en situation, en anglais.</p><div class="sim-index-meta"><span class="px-vignette px-hero-vignette" data-pixel-scene="dossier" aria-hidden="true"></span><span>${s.available} dossiers fictifs</span><span>${s.completed} clôturé${s.completed===1?'':'s'}</span>${s.inProgress?`<span>${s.inProgress} en cours</span>`:''}</div></div><figure><img src="./media/lexascend-briefing.webp" alt="Un espace de travail et de briefing professionnel" loading="eager"><div class="sim-hero-pixels" aria-hidden="true">${Array.from({length:24},(_,i)=>`<i style="--d:${(i%8)*.21}s;--a:${(i%5+1)*.13}"></i>`).join('')}</div><figcaption>La salle des dossiers</figcaption></figure></header>
 <div class="sim-catalog-head"><div><h2>Choisir une affaire</h2><p>Documents en anglais, consignes en français ou en anglais. B1–C1.</p></div><div class="sim-filters"><label><span class="sr-only">Rechercher un dossier</span><input type="search" data-sim-search placeholder="Rechercher une affaire…" value="${h(filter)}"></label><div class="sim-levels" role="group" aria-label="Palier">${[['all','Tous'],['B1','B1'],['B2','B2'],['C1','C1']].map(([k,v])=>`<button type="button" data-sim-level="${k}" aria-pressed="${level===k}">${v}</button>`).join('')}</div></div></div><div class="sim-case-grid" data-sim-results></div><p class="sim-footnote">Entraînement fictif, non conseil juridique. Les décisions servent à discuter de la méthode ; les productions sont conservées sur cet appareil et ne reçoivent pas de note automatique de langue.</p>`;
 renderCatalogResults();
 all('[data-sim-level]').forEach(b=>b.onclick=()=>{level=b.dataset.simLevel;all('[data-sim-level]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderCatalogResults();});
 q('[data-sim-search]').oninput=e=>{filter=e.target.value;renderCatalogResults();};
}
function searchable(c,v){return (c.title+' '+c.category+' '+c.intro+' '+c.context+' '+c.tag+' '+c.vocab.map(x=>x.join(' ')).join(' ')).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().includes(String(v).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim());}
function renderCatalogResults(){
 const list=SIMULATION_CASES.filter(c=>(level==='all'||level===c.level)&&searchable(c,filter));
 q('[data-sim-results]').innerHTML=list.length?list.map(c=>{const e=caseEntry(state(),c.id),a=e.current;return `<button class="sim-case-card" type="button" data-sim-open="${c.id}"><figure><img src="${h(simCover(c))}" alt="" loading="lazy"><span>${h(c.category)}</span></figure><div class="sim-card-copy"><div class="sim-case-meta"><span>${c.level} · ~${c.minutes} min</span><span>${h(stageText(c,a))}</span></div><h3 lang="en">${h(c.title)}</h3><p lang="en">${h(c.intro)}</p><span class="sim-card-action">${a?.completed?'Relire le dossier':a?'Reprendre':'Ouvrir le dossier'} <span aria-hidden="true">→</span></span></div></button>`;}).join(''):'<p class="sim-empty">Aucune affaire ne correspond. Modifiez le filtre ou le terme recherché.</p>';
 all('[data-sim-open]').forEach(b=>b.onclick=()=>{focusSimulation(b.dataset.simOpen);renderSimulations();window.scrollTo({top:0,behavior:'instant'});});
}
function caseHead(c,a,history){
 return `<div class="sim-topline">${button('← Tous les dossiers','catalog')}<span>${h(c.tag)} · ${c.level} · ~${c.minutes} min</span></div><header class="sim-case-header"><div><p class="sim-overline">${h(c.category)}</p><h1 lang="en">${h(c.title)}</h1><p lang="en">${h(c.intro)}</p><div class="sim-role"><span>Votre rôle</span><strong lang="en">${h(c.role)}</strong></div></div><figure><img src="${h(simCover(c))}" alt="" loading="eager"></figure></header>
 ${a?`<ol class="sim-frieze" aria-label="Étapes du dossier">${[...c.scenes.map(s=>s.title),c.deliverable.title].map((t,i)=>{const complete=i<a.decisions.length||!!a.completed,active=!a.completed&&i===a.decisions.length;return `<li class="${complete?'is-done':active?'is-current':''}" ${active?'aria-current="step"':''}><span aria-hidden="true">${complete?'✓':i+1}</span><div><small>${complete?'Effectuée':active?'En cours':'À venir'}</small><strong lang="en">${h(t)}</strong></div></li>`;}).join('')}</ol>`:''}
 ${history?`<p class="sim-archive-indicator">Version archivée · clôturée le ${h(date(a.completed))} ${button('Retour au dossier actif','active')}</p>`:''}`;
}
function cast(c){return `<section class="sim-cast"><h3>Vos interlocuteurs</h3>${c.people.map(x=>`<div class="sim-person"><span aria-hidden="true">${h(x.name.split(' ').map(w=>w[0]).slice(0,2).join(''))}</span><div><strong>${h(x.name)}</strong><small lang="en">${h(x.role)}</small><p>${h(x.note)}</p></div></div>`).join('')}</section>`;}
function briefing(c,e){
 return `${caseHead(c,e.current,false)}<div class="sim-briefing"><article class="sim-sheet"><p class="sim-overline">Briefing</p><h2>Votre mission</h2><p>${h(c.context)}</p><p class="sim-english-goal" lang="en">${h(c.objective)}</p><h3>La salle des pièces</h3><div class="sim-brief-docs">${c.docs.map(d=>`<div><span class="sim-doc-code">${h(d.id)}</span><div><strong lang="en">${h(d.title)}</strong><small>${h(d.type)}</small></div></div>`).join('')}</div><p class="sim-footnote">À chaque étape, consultez les pièces, choisissez une action et justifiez-la en anglais. Vous recevrez un événement simulé en retour. Le dossier se termine par un document personnel et un débriefing.</p>${button('Prendre en charge le dossier →','start',true)}${vocabHTML(c)}${sourcesHTML(c)}</article><aside>${cast(c)}</aside></div>`;
}
function docReader(c,a){
 const d=c.docs.find(x=>x.id===docId);
 return `<aside class="sim-doc-panel"><div class="sim-doc-panel-head"><h2>Pièces du dossier</h2><span>${a.read.length}/${c.docs.length} ouvertes</span></div><nav class="sim-doc-list" aria-label="Documents du dossier">${c.docs.map(x=>`<button type="button" class="sim-doc-btn" data-sim-doc="${x.id}" aria-pressed="${d?.id===x.id}"><span class="sim-doc-code">${x.id}</span><span><strong lang="en">${h(x.title)}</strong><small>${h(x.type)} · ${a.read.includes(x.id)?'Consultée':'À consulter'}</small></span><i aria-hidden="true" class="${a.read.includes(x.id)?'seen':''}"></i></button>`).join('')}</nav><div class="sim-doc-reader" data-document-reader>${d?`<header><p class="sim-overline">${h(d.id)} · ${h(d.type)}</p><h3 lang="en">${h(d.title)}</h3><dl><div><dt>Source fictive</dt><dd>${h(d.from)}</dd></div><div><dt>Date du scénario</dt><dd>${h(d.date)}</dd></div></dl></header><div lang="en" class="sim-doc-text">${d.paragraphs.map(p=>`<p>${h(p)}</p>`).join('')}</div>`:'<div class="sim-doc-placeholder"><p class="sim-overline">Salle des pièces</p><p>Ouvrez une pièce pour lire son contenu et pouvoir la citer dans votre décision.</p></div>'}</div>${button("Aller à l’activité ↓","to-stage")}${vocabHTML(c)}<details class="sim-people-details"><summary>Interlocuteurs</summary>${cast(c)}</details></aside>`;
}
function eventLog(c,a,{allEvents=false}={}){
 if(!a.decisions.length)return '';
 const rows=a.decisions.map(d=>decisionFeedback(c,d));
 const show=allEvents?rows:[rows.at(-1)];
 return `<section class="sim-events"><h3>${allEvents?'Journal de vos décisions':'Dernier événement'}</h3>${show.map(x=>`<article class="sim-event ${h(x.quality)}"><div class="sim-event-top"><p class="sim-overline">Événement simulé</p><span>${h(x.label)}</span></div><strong lang="en">${h(x.title)}</strong><p lang="en">${h(x.event)}</p><details ${allEvents?'open':''}><summary>Analyse et pièces mobilisées</summary><p lang="en">${h(x.feedback)}</p><dl class="sim-evidence-list"><div><dt>Votre action</dt><dd lang="en">${h(x.choice)}</dd></div><div><dt>Votre justification</dt><dd lang="en">${h(x.reason)}</dd></div><div><dt>Pièces citées</dt><dd>${x.evidence.map(id=>h(docLabel(c,id))).join(' · ')}</dd></div>${x.missing.length?`<div><dt>Pièces attendues non citées</dt><dd>${x.missing.map(id=>h(docLabel(c,id))).join(' · ')}</dd></div>`:'<div><dt>Pièces attendues</dt><dd>Les pièces essentielles ont été citées.</dd></div>'}${x.unlinked.length?`<div><dt>Liens à justifier</dt><dd>${x.unlinked.map(id=>h(id)).join(', ')} — expliquez leur pertinence si nécessaire.</dd></div>`:''}</dl></details></article>`).join('')}${!allEvents&&rows.length>1?`<details class="sim-earlier"><summary>Voir les ${rows.length-1} événements précédents</summary>${rows.slice(0,-1).map(x=>`<p lang="en"><strong>${h(x.title)}:</strong> ${h(x.event)}</p>`).join('')}</details>`:''}</section>`;
}
function decisionForm(c,a){
 const s=c.scenes[a.decisions.length],p=a.pending;
 return `<div data-sim-stage class="sim-stage">${eventLog(c,a)}<article class="sim-sheet sim-decision"><div class="sim-overline">Étape ${a.decisions.length+1} / 4 · Décision</div><h2 lang="en">${h(s.title)}</h2><div class="sim-inbox"><p class="sim-overline">${h(s.speaker)} · Message reçu</p><p lang="en">${h(s.inbox)}</p></div><p class="sim-mission" lang="en">${h(s.mission)}</p>
 <form data-sim-decision-form><fieldset class="sim-choices"><legend>Choisir une action</legend>${orderedChoices(c,s).map(ch=>`<label class="sim-choice"><input type="radio" name="sim-choice" value="${ch.id}" ${p.choice===ch.id?'checked':''}><span lang="en">${h(ch.label)}</span></label>`).join('')}</fieldset>
 <fieldset class="sim-evidence"><legend>Pièces que vous mobilisez</legend>${button("Consulter les pièces ↑","to-docs")}<p class="sim-footnote">Ouvrez les documents dans le dossier avant de les sélectionner. Citez les pièces les plus pertinentes, pas simplement toutes les pièces.</p>${c.docs.map(d=>`<label class="sim-evidence-option ${a.read.includes(d.id)?'':'unread'}"><input type="checkbox" name="sim-evidence" value="${d.id}" ${p.evidence.includes(d.id)?'checked':''} ${a.read.includes(d.id)?'':'disabled'}><span><strong>${h(d.id)}</strong> <span lang="en">${h(d.title)}</span></span></label>`).join('')}</fieldset>
 <label class="sim-text-label">Justifiez votre choix en anglais <textarea data-sim-reason lang="en" maxlength="1000" rows="4" placeholder="I recommend… because document D… shows…">${h(p.reason)}</textarea></label><p class="sim-word-count" data-sim-words>${wordStats(p.reason).words} mots · minimum 8</p><button class="sim-primary" type="submit">Envoyer la décision →</button><p class="sim-status" role="status" aria-live="polite" data-sim-status></p></form></article></div>`;
}
function rehearsalHTML(c){return ['harbour','meridian','bridge'].includes(c.id)?`<section class="sim-sheet sim-rehearsal"><p class="sim-overline">Répétition orale facultative</p><h3>Défendez votre réponse à voix haute.</h3><p>Enregistrez une courte prise (45 secondes maximum), puis réécoutez-la. Rien n'est envoyé ni sauvegardé ; la prise est effacée en changeant d'étape ou de page. Aucune note automatique.</p><div class="sim-bottom-actions">${button('Enregistrer','record',true)}${button('Arrêter','record-stop')}</div><div data-sim-clip></div><p data-sim-record-status role="status" aria-live="polite" class="sim-footnote"></p></section>`:'';}
function writingForm(c,a){
 const d=c.deliverable;
 return `<div class="sim-stage" data-sim-stage>${eventLog(c,a,{allEvents:true})}<article class="sim-sheet"><p class="sim-overline">Étape 4 / 4 · Production personnelle</p><h2 lang="en">${h(d.title)}</h2><div class="sim-inbox"><p class="sim-overline">Destinataire · ${h(d.recipient)}</p><p lang="en">${h(d.prompt)}</p></div><h3>Points à traiter</h3><ul class="sim-checklist">${d.checks.map(x=>`<li>${h(x)}</li>`).join('')}</ul><form data-sim-writing-form><label class="sim-text-label">Votre document en anglais<textarea lang="en" data-sim-draft rows="12" maxlength="5000" placeholder="Write your professional document here…">${h(a.draft)}</textarea></label><p class="sim-word-count" data-sim-words>${wordStats(a.draft).words} mots · minimum 45</p><p class="sim-footnote">Le brouillon est sauvegardé localement. La validation contrôle uniquement la présence d’une production suffisante, pas la qualité linguistique ou juridique. Le modèle sera disponible après clôture.</p><button type="submit" class="sim-primary">Clôturer et comparer au modèle →</button><p class="sim-status" role="status" aria-live="polite" data-sim-status></p></form></article>${rehearsalHTML(c)}</div>`;
}
function historyHTML(e){
 return e.history.length?`<details class="sim-sources"><summary>Versions précédentes (${e.history.length})</summary><div class="sim-history">${e.history.map((a,i)=>`<button type="button" data-sim-history="${i}">Dossier clôturé le ${h(date(a.completed))} <span>Relire →</span></button>`).reverse().join('')}</div></details>`:'';
}
function debrief(c,a,e,archive){
 const r=simulationReport(c,a);
 return `<section class="sim-debrief" data-sim-stage><header class="sim-debrief-head"><div><p class="sim-overline">Dossier classé · ${h(date(a.completed))}</p><h2>Revue de dossier</h2><p>Votre raisonnement, les pièces mobilisées et votre production. Aucun résultat n’est assimilé à un niveau CECRL ou à une validation juridique.</p></div><span class="sim-file-stamp" aria-label="Dossier clôturé">Classé<br><strong>✓</strong></span></header>
 <div class="sim-debrief-metrics"><div><strong>${r.counts.aligned}/${c.scenes.length}</strong><span>Choix cohérents avec le dossier</span></div><div><strong>${r.requiredEvidence-r.missingEvidence}/${r.requiredEvidence}</strong><span>Références attendues citées</span></div><div><strong>${r.draftWords}</strong><span>Mots rédigés · sans note</span></div></div>
 ${eventLog(c,a,{allEvents:true})}<article class="sim-sheet sim-deliverable-review"><p class="sim-overline">Document final · comparaison</p><h2 lang="en">${h(c.deliverable.title)}</h2><p class="sim-footnote">Le modèle illustre une approche possible fondée sur le dossier initial. Il n’est pas une correction automatique de votre texte ni une réponse à toutes les branches.</p><div class="sim-comparison"><section><h3>Votre version</h3><div class="sim-review-text" lang="en">${h(a.draft)}</div></section><section><h3>Proposition de référence</h3><div class="sim-review-text" lang="en">${h(c.deliverable.model)}</div></section></div><h3>Auto-relecture ${a.checks.length}/${c.deliverable.checks.length}</h3><div class="sim-self-checks">${c.deliverable.checks.map((text,i)=>`<label><input type="checkbox" data-sim-self="${i}" ${a.checks.includes(i)?'checked':''} ${archive?'disabled':''}><span>${h(text)}</span></label>`).join('')}</div><p class="sim-footnote">Cette checklist est une auto-évaluation non notée. ${archive?'Version en lecture seule.':'Reprenez les points que vous n’avez pas couverts.'}</p></article>
 <details class="sim-sources"><summary>Relire les quatre pièces du dossier</summary>${c.docs.map(d=>`<details class="sim-review-document"><summary>${h(d.id)} · ${h(d.title)}</summary><p class="sim-overline">${h(d.from)} · ${h(d.date)}</p><div lang="en">${d.paragraphs.map(p=>`<p>${h(p)}</p>`).join("")}</div></details>`).join("")}</details>
 ${vocabHTML(c)}${sourcesHTML(c)}<div class="sim-bottom-actions">${button('Exporter le dossier (.txt)','export')}${archive?button('Retour au dossier actif','active'):button('Rejouer avec d’autres décisions','restart',true)}</div><div data-sim-confirm hidden></div>${historyHTML(e)}</section>`;
}
function exportDossier(c,a){
 const r=simulationReport(c,a);
 const lines=['LEXASCEND — DOSSIER FICTIF',c.title+' · '+c.level,'Clôturé : '+a.completed,'Entraînement formatif sans note linguistique ou juridique.','','PIÈCES FICTIVES',...c.docs.flatMap(d=>[d.id+' · '+d.title,d.from+' · '+d.date,...d.paragraphs,'']),'JOURNAL DES DÉCISIONS',...r.decisions.flatMap(d=>[d.title,'Action: '+d.choice,'Justification: '+d.reason,'Pièces citées: '+d.evidence.join(', '),'Pièces essentielles manquantes: '+(d.missing.join(', ')||'aucune'),'Événement simulé: '+d.event,'Feedback: '+d.feedback,'']),c.deliverable.title,'Votre production:',a.draft,'','Modèle de référence:',c.deliverable.model,'','Auto-relecture:',...c.deliverable.checks.map((v,i)=>(a.checks.includes(i)?'[x] ':'[ ] ')+v)];
 const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='LexAscend_'+c.id+'_'+a.completed+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function confirmRestart(c){const el=q('[data-sim-confirm]');if(!el)return;el.hidden=false;el.innerHTML=`<p>Recommencer ce dossier ? ${caseEntry(state(),c.id).current?.completed?'La version terminée sera conservée dans les versions précédentes.':'Le brouillon en cours sera supprimé.'}</p><div class="sim-bottom-actions">${button('Confirmer','confirm-restart',true)}${button('Annuler','cancel-restart')}</div>`;on('[data-sim-action="cancel-restart"]',()=>{el.hidden=true;});on('[data-sim-action="confirm-restart"]',()=>{startSimulation(state(),c.id,dayKey(),{restart:true});docId=null;archiveIndex=null;persist();renderSimulations();scrollToStage();});}
function bindRehearsal(){
 const start=q('[data-sim-action="record"]'),stop=q('[data-sim-action="record-stop"]');if(!start||!stop)return;
 const msg=q('[data-sim-record-status]'),clip=q('[data-sim-clip]');let disposed=false;stop.disabled=true;
 const rec=createOralRecorder({
  onState(value){if(disposed)return;start.disabled=true;stop.disabled=value!=='recording';msg.textContent=value==='requesting'?'Autorisation microphone…':value==='checking'?'Vérification locale du fichier…':'Enregistrement en cours (45 s maximum).';},
  onClip(value){if(disposed)return;start.disabled=false;stop.disabled=true;clip.innerHTML=`<audio controls controlslist="nodownload" preload="metadata" src="${h(value.url)}" aria-label="Votre répétition"></audio>`;msg.textContent='Écoutez votre prise pour comparer structure, rythme et clarté.';},
  onError(text){if(disposed)return;start.disabled=false;stop.disabled=true;msg.textContent=text;}
 });
 start.onclick=()=>{clip.replaceChildren();rec.start();};stop.onclick=()=>rec.stop();
 recorderClose=()=>{disposed=true;rec.close();};
}
function casePage(c){
 const e=caseEntry(state(),c.id),archive=archiveIndex!==null&&!!e.history[archiveIndex],a=archive?e.history[archiveIndex]:e.current;
 let html;
 if(!a)html=briefing(c,e);
 else if(a.completed)html=caseHead(c,a,archive)+debrief(c,a,e,archive);
 else html=caseHead(c,a,false)+`<div class="sim-workbench">${docReader(c,a)}${stageFor(c,a)==='decision'?decisionForm(c,a):writingForm(c,a)}</div><div class="sim-bottom-actions">${button('Recommencer ce dossier','restart')}</div><div data-sim-confirm hidden></div>${historyHTML(e)}${sourcesHTML(c)}`;
 root().innerHTML=html;
 on('[data-sim-action="catalog"]',()=>{leaveSimulations();focusSimulation(null);renderSimulations();window.scrollTo({top:0,behavior:'instant'});});
 on('[data-sim-action="start"]',()=>{startSimulation(state(),c.id,dayKey());persist();renderSimulations();scrollToStage();});
 on('[data-sim-action="active"]',()=>{archiveIndex=null;renderSimulations();scrollToStage();});
 on('[data-sim-action="restart"]',()=>confirmRestart(c));
 on('[data-sim-action="to-stage"]',scrollToStage);
 on('[data-sim-action="to-docs"]',()=>q('.sim-doc-panel')?.scrollIntoView({block:'start',behavior:'instant'}));
 on('[data-sim-action="export"]',()=>{if(a?.completed)exportDossier(c,a);});
 all('[data-sim-history]').forEach(b=>b.onclick=()=>{archiveIndex=Number(b.dataset.simHistory);renderSimulations();scrollToStage();});
 if(!a||archive)return;
 if(a.completed){all('[data-sim-self]').forEach(b=>b.onchange=()=>{setSelfCheck(state(),c.id,Number(b.dataset.simSelf),b.checked);persist();const heading=q('.sim-self-checks')?.previousElementSibling;if(heading)heading.textContent='Auto-relecture '+a.checks.length+'/'+c.deliverable.checks.length;});return;}
 all('[data-sim-doc]').forEach(b=>b.onclick=()=>{const id=b.dataset.simDoc;if(consultDocument(state(),c.id,id)){docId=id;persist();renderSimulations();q('[data-sim-doc="'+id+'"]')?.focus({preventScroll:true});}});
 const f=q('[data-sim-decision-form]');
 if(f){
  f.onchange=()=>{const fd=new FormData(f);updatePending(state(),c.id,{choice:fd.get('sim-choice'),evidence:fd.getAll('sim-evidence'),reason:q('[data-sim-reason]').value});queued();};
  q('[data-sim-reason]').oninput=e=>{updatePending(state(),c.id,{reason:e.target.value});q('[data-sim-words]').textContent=wordStats(e.target.value).words+' mots · minimum 8';queued();};
  f.onsubmit=e=>{e.preventDefault();const fd=new FormData(f);updatePending(state(),c.id,{choice:fd.get('sim-choice'),evidence:fd.getAll('sim-evidence'),reason:q('[data-sim-reason]').value});const s=c.scenes[a.decisions.length],r=submitDecision(state(),c.id,s.id);if(!r.ok){status(r.error);persist();return;}persist();renderSimulations();scrollToStage();};
 }
 const w=q('[data-sim-writing-form]');
 if(w)bindRehearsal();
 if(w){q('[data-sim-draft]').oninput=e=>{saveSimulationDraft(state(),c.id,e.target.value);q('[data-sim-words]').textContent=wordStats(e.target.value).words+' mots · minimum 45';queued();};w.onsubmit=e=>{e.preventDefault();saveSimulationDraft(state(),c.id,q('[data-sim-draft]').value);const r=finishSimulation(state(),c.id,dayKey());if(!r.ok){status(r.error);persist();return;}trackPractice(simulationKey(c.id),r.result);persist();renderSimulations();scrollToStage();};}
}
export function renderSimulations(){if(!root()||appState.currentView!=='simulations')return;recorderClose?.();recorderClose=null;const c=SIM_CASE_BY_ID(selected);if(c)casePage(c);else catalog();}
