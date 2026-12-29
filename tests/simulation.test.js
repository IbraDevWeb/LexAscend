import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {SIMULATION_CASES,SIMULATION_SOURCES,SIM_TASKS,simulationKey,simCover} from '../src/data/simulations.js';
import {freshSimulations,normalizeSimulations,caseEntry,stageFor,startSimulation,consultDocument,updatePending,submitDecision,decisionFeedback,saveSimulationDraft,finishSimulation,setSelfCheck,simulationReport,simulationSummary,nextSimulation,wordStats} from '../src/services/simulation-engine.js';
import {createFreshProfile,normalizeProfile} from '../src/state/profile.js';
import {TASKS,recordAttempt,taskFor,freshAdaptive,itemStatus,reviewCounts,planSession,normalizeAdaptive} from '../src/services/adaptive-engine.js';
import {periodReport} from '../src/services/unified-curriculum.js';
const day='2026-12-29',tomorrow='2026-12-30';
const c=SIMULATION_CASES[0],id=c.id;
const reason='I recommend this action because the documents support a proportionate next step.';
const draft='The client should consider the available evidence before making a final decision. The documents identify outstanding questions about the contract and the negotiation. We need to clarify the factual uncertainty, explain the limits of the current mandate, and obtain written instructions before committing to any final terms. I recommend a structured review and a follow-up discussion with the client.';
function completeDecisions(state,c,quality='aligned'){
 const a=startSimulation(state,c.id,day);for(const d of c.docs)consultDocument(state,c.id,d.id);
 for(const s of c.scenes){const option=s.choices.find(x=>x.quality===quality);updatePending(state,c.id,{choice:option.id,evidence:s.required,reason});assert.ok(submitDecision(state,c.id,s.id).ok);}
 assert.equal(stageFor(c,a),'deliverable');return a;
}
test('Six affaires illustrées, vingt-quatre pièces et dix-huit décisions à trois branches',()=>{
 assert.equal(SIMULATION_CASES.length,6);assert.equal(SIM_TASKS.length,6);assert.equal(new Set(SIM_TASKS.map(x=>x.key)).size,6);
 assert.equal(TASKS.length,741);assert.equal(new Set(TASKS.map(x=>x.key)).size,TASKS.length);
 let docs=0,scenes=0,choices=0;
 for(const c of SIMULATION_CASES){docs+=c.docs.length;scenes+=c.scenes.length;assert.equal(c.docs.length,4);assert.equal(c.people.length>=3,true);assert.equal(c.scenes.length,3);assert.ok(existsSync(new URL('../public/'+simCover(c).slice(2),import.meta.url)));assert.ok(c.deliverable.model&&c.deliverable.checks.length===4);assert.ok(c.sources.every(id=>SIMULATION_SOURCES[id]?.url.startsWith('https://')));
  const ids=c.docs.map(x=>x.id);assert.equal(new Set(ids).size,4);assert.equal(new Set(c.scenes.map(x=>x.id)).size,3);
  for(const s of c.scenes){choices+=s.choices.length;assert.equal(new Set(s.choices.map(x=>x.event)).size,3);assert.deepEqual(new Set(s.choices.map(x=>x.quality)),new Set(['aligned','partial','risky']));assert.ok(s.required.length&&s.required.every(x=>ids.includes(x)));assert.ok(s.optional.every(x=>ids.includes(x)&&!s.required.includes(x)));assert.ok(s.choices.every(x=>x.event&&x.feedback));}
 }
 assert.deepEqual([docs,scenes,choices],[24,18,54]);
});
test('Ouverture et reprise : aucune progression créée par la simple lecture, dates et identifiants validés',()=>{
 const s=freshSimulations();assert.equal(stageFor(c,caseEntry(s,id).current),'briefing');
 assert.equal(startSimulation(s,'unknown',day),null);assert.equal(startSimulation(s,id,'2026-02-31'),null);
 const a=startSimulation(s,id,day);assert.equal(a.decisions.length,0);assert.equal(consultDocument(s,id,'D99'),false);assert.equal(consultDocument(s,id,'D1'),true);consultDocument(s,id,'D1');assert.deepEqual(a.read,['D1']);
 assert.equal(startSimulation(s,id,tomorrow),a);assert.equal(stageFor(c,a),'decision');assert.deepEqual(simulationSummary(s),{available:6,completed:0,inProgress:1,attempts:0});
});
test('Décision : choix, pièce réellement ouverte et justification sont nécessaires ; l’ordre ne peut être sauté',()=>{
 const s=freshSimulations(),a=startSimulation(s,id,day),scene=c.scenes[0];
 assert.equal(submitDecision(s,id,scene.id).ok,false);
 updatePending(s,id,{choice:'verify',evidence:['D2'],reason});assert.deepEqual(a.pending.evidence,[]);assert.equal(submitDecision(s,id,scene.id).ok,false);
 consultDocument(s,id,'D2');updatePending(s,id,{evidence:['D2'],reason:'yes'});assert.equal(submitDecision(s,id,scene.id).ok,false);
 updatePending(s,id,{reason});assert.equal(submitDecision(s,id,c.scenes[1].id).ok,false);
 const r=submitDecision(s,id,scene.id);assert.equal(r.ok,true);assert.equal(r.outcome.quality,'aligned');assert.deepEqual(r.outcome.missing,['D3']);assert.equal(a.decisions.length,1);assert.equal(submitDecision(s,id,scene.id).ok,false);
});
test('Chemins alternatifs : conséquences propres à chaque choix, preuves séparées de la qualité',()=>{
 for(const item of SIMULATION_CASES){
  const events=[];
  for(const quality of ['aligned','partial','risky']){const s=freshSimulations(),a=completeDecisions(s,item,quality),report=simulationReport(item,a);
   assert.equal(report.counts[quality],3);assert.equal(report.missingEvidence,0);assert.equal(report.complete,false);events.push(report.decisions.map(d=>d.event));}
  assert.notDeepEqual(events[0],events[1]);assert.notDeepEqual(events[1],events[2]);assert.notDeepEqual(events[0],events[2]);
 }
 const d={scene:c.scenes[0].id,choice:'assume',evidence:['D4'],reason};assert.deepEqual(decisionFeedback(c,d).unlinked,['D4']);
});
test('Production finale : blocage avant les décisions, minimum, clôture unique, auto-relecture sans score',()=>{
 const s=freshSimulations();startSimulation(s,id,day);assert.equal(saveSimulationDraft(s,id,draft),false);assert.equal(finishSimulation(s,id,day).ok,false);
 const a=completeDecisions(s,c);assert.equal(saveSimulationDraft(s,id,'word '.repeat(60)),true);assert.equal(finishSimulation(s,id,day).ok,false);saveSimulationDraft(s,id,draft);
 assert.ok(wordStats(draft).words>=45);const r=finishSimulation(s,id,day);assert.deepEqual(r.result,{type:'practice'});assert.equal(r.report.complete,true);assert.equal(stageFor(c,a),'debrief');assert.equal(finishSimulation(s,id,tomorrow).ok,false);assert.equal(saveSimulationDraft(s,id,'overwritten'),false);
 assert.equal(setSelfCheck(s,id,0,true),true);assert.equal(setSelfCheck(s,id,10,true),false);assert.deepEqual(a.checks,[0]);assert.equal(setSelfCheck(s,id,0,false),true);assert.deepEqual(a.checks,[]);
});
test('Historique, versions, migration et import corrompu : préserver le contenu valide et refuser une fausse clôture',()=>{
 const p=createFreshProfile(),s=p.simulations;completeDecisions(s,c);saveSimulationDraft(s,id,draft);finishSimulation(s,id,day);
 startSimulation(s,id,tomorrow,{restart:true});assert.equal(caseEntry(s,id).history.length,1);assert.equal(caseEntry(s,id).current.decisions.length,0);
 const saved=normalizeProfile(JSON.parse(JSON.stringify(p)));assert.deepEqual(saved.simulations,s);assert.equal(simulationSummary(saved.simulations).completed,1);
 const bad=JSON.parse(JSON.stringify(s));bad.dossiers[id].current.completed=day;bad.dossiers[id].current.draft=draft;bad.dossiers[id].current.decisions=[{scene:'committee',choice:'conditional',reason,evidence:['D3']}];bad.dossiers.unknown={current:{started:day}};
 const fixed=normalizeSimulations(bad);assert.equal(caseEntry(fixed,id).current.completed,null);assert.equal(caseEntry(fixed,id).current.decisions.length,0);assert.equal(Object.hasOwn(fixed.dossiers,'unknown'),false);
 assert.deepEqual(normalizeProfile({uid:'old'}).simulations,freshSimulations());
});
test('Bilan unifié : six activités de production, première observation, aucune note ou échéance automatique',()=>{
 const p=createFreshProfile(),a=p.adaptive,t=taskFor(simulationKey(id));
 assert.equal(t.domain,'simulation');assert.equal(recordAttempt(a,t.key,{type:'objective',score:100},day),false);
 assert.equal(recordAttempt(a,t.key,{type:'practice',privateDraft:'secret'},day),true);assert.equal(recordAttempt(a,t.key,{type:'practice'},day),false);
 assert.deepEqual(normalizeAdaptive(a).attempts[0].result,{type:'practice'});assert.equal(periodReport(a,day,7,taskFor).domains.simulation,1);
 assert.equal(itemStatus(a,t.key).due,null);assert.equal(reviewCounts(a,p,'2027-01-03').due,0);
 const s=planSession(a,p,tomorrow,'daily',{watchDesks:[]});assert.ok(s.steps.every(x=>taskFor(x.key).domain!=='simulation'));
 assert.equal(nextSimulation(freshSimulations(),'A2').level,'B1');startSimulation(p.simulations,'silkline',day);assert.equal(nextSimulation(p.simulations,'B1').id,'silkline');
});
