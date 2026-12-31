import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPACES, QUICK_SPACES, MORE_SPACES, spaceForView, moduleForView } from '../src/config/spaces.js';
import { VIEWS } from '../src/config/settings.js';
import { GUIDE_CHAPTERS } from '../src/data/guide-content.js';
import { normalizeGuide, newGuide } from '../src/services/guide.js';
test('Six spaces partition all eighteen unchanged view IDs, and the guide uses that same partition',()=>{
 assert.equal(SPACES.length,6);
 assert.deepEqual(SPACES.flatMap(s=>s.modules.map(m=>m.view)).sort(),Object.keys(VIEWS).sort());
 assert.equal(QUICK_SPACES.length,4);assert.equal(MORE_SPACES.length,2);
 for(const space of SPACES){
  const chapter=GUIDE_CHAPTERS.find(c=>c.id===space.id);
  assert.deepEqual(chapter.sections.map(s=>s.view),space.modules.map(m=>m.view));
  for(const m of space.modules){assert.equal(spaceForView(m.view),space);assert.equal(moduleForView(m.view),m);}
 }
});
test('Legacy guide draft preserves level, preferences, status and matches old choices by stable view ID',()=>{
 const old={...newGuide(),structure:undefined,stage:'tour',level:'B2',minutes:30,focus:'grammar',chapter:2,choices:{route:'coach',practice:'flashcards',culture:'moocs'}};
 const migrated=normalizeGuide(old);
 assert.equal(migrated.level,'B2');assert.equal(migrated.minutes,30);assert.equal(migrated.focus,'grammar');assert.equal(migrated.status,'draft');assert.equal(migrated.chapter,0);
 assert.deepEqual(migrated.choices,{home:'coach',review:'flashcards',academy:'moocs'});
 assert.equal(normalizeGuide({...old,status:'completed',stage:'finish'}).status,'completed');
});
