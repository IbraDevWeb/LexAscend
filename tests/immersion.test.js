import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {IMMERSION_SCENES,IMMERSION_TASKS,immersionTurn,immersionTexts,immersionKey} from '../src/data/immersion.js';
import {freshImmersion,normalizeImmersion,chooseImmersionRoute,advanceImmersion,resetImmersion,immersionRecord,adequateImmersionReply,recommendImmersion} from '../src/services/immersion-progress.js';
import {freshAdaptive,recordAttempt,previewSession,normalizeAdaptive,itemStatus} from '../src/services/adaptive-engine.js';
import {normalizeProfile} from '../src/state/profile.js';
import {learningReport} from '../src/services/learning-analytics.js';
import {fixedAudioCatalog} from '../src/data/audio-catalog.js';
import {normalizeAudioText} from '../src/data/audio-text.js';
test('Douze situations originales, 24 parcours et deux suites effectivement différentes',()=>{
 assert.equal(IMMERSION_SCENES.length,12);assert.equal(IMMERSION_TASKS.length,24);
 assert.equal(new Set(IMMERSION_TASKS.map(t=>t.key)).size,24);
 for(const l of ['A2','B1','B2','C1'])assert.equal(IMMERSION_SCENES.filter(s=>s.level===l).length,3);
 const offered=new Set(fixedAudioCatalog().map(x=>x.text));
 for(const text of immersionTexts())assert.ok(offered.has(normalizeAudioText(text)),text);
 for(const s of IMMERSION_SCENES){
  assert.ok(existsSync('public/media/english/'+s.cover+'.webp'));
  assert.notEqual(immersionTurn(s,1,0).prompt,immersionTurn(s,1,1).prompt);
  for(const path of [0,1])for(let i=0;i<3;i++){const t=immersionTurn(s,i,path);assert.ok(t.prompt&&t.fr&&t.goal&&t.tip&&t.model);}
 }
});
test('Reprise indépendamment du mode, progression séquentielle sans réponse privée',()=>{
 const s=freshImmersion(),id='station',mode='speaking';
 assert.equal(advanceImmersion(s,id,mode,0),false);
 assert.equal(chooseImmersionRoute(s,id,mode,1),true);
 assert.equal(advanceImmersion(s,id,mode,1),false);
 assert.equal(advanceImmersion(s,id,mode,0,{assisted:true}),true);
 assert.equal(chooseImmersionRoute(s,id,mode,0),false);
 assert.deepEqual(normalizeImmersion(s),s);
 assert.deepEqual(immersionRecord(s,id,'writing'),{path:null,step:0,assisted:0});
 assert.equal(recommendImmersion(s,'A2').id,id);
 assert.equal(advanceImmersion(s,id,mode,1),true);
 assert.equal(advanceImmersion(s,id,mode,2),true);
 assert.equal(advanceImmersion(s,id,mode,3),false);
 assert.deepEqual(immersionRecord(s,id,mode),{path:1,step:3,assisted:1});
 assert.ok(resetImmersion(s,id,mode));assert.equal(immersionRecord(s,id,mode).step,0);
 assert.equal(adequateImmersionReply('I I I I I I I I I I','C1'),false);
 assert.ok(adequateImmersionReply('Where is the platform?','A2'));
});
test('Migration et observations distinctes, sans score artificiel ni détournement du parcours quotidien',()=>{
 const p=normalizeProfile({immersion:{records:{'immersion:station:speaking':{path:1,step:2,assisted:99,draft:'SECRET'},garbage:{path:0,step:3},'immersion:cafe:writing':{path:null,step:3}}}});
 assert.deepEqual(p.immersion.records,{'immersion:station:speaking':{path:1,step:2,assisted:2}});
 const s=freshAdaptive(),k=immersionKey('station','speaking'),day='2027-01-01';
 assert.equal(recordAttempt(s,k,{type:'objective',score:100},day),false);
 assert.equal(recordAttempt(s,k,{type:'practice',score:100},day),false);
 assert.ok(recordAttempt(s,k,{type:'practice'},day));
 assert.equal(recordAttempt(s,k,{type:'practice'},day),false);
 assert.equal(itemStatus(s,k).due,null);
 assert.deepEqual(normalizeAdaptive(s).attempts,s.attempts);
 assert.ok(previewSession(s,{},day).steps.every(x=>!x.key.startsWith('immersion:')));
 const report=learningReport({adaptive:s},7,day);
 assert.equal(report.total.score,null);assert.equal(report.skills.find(x=>x.id==='speaking').practiceCount,1);
});
