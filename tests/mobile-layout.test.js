import {SPACES,QUICK_SPACES,MORE_SPACES} from '../src/config/spaces.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import viewportMedia from '../scripts/viewport-media.mjs';
import {viewportPolicy,widthQueryTokens} from '../src/services/mobile-layout.js';
import {VIEWS} from '../src/config/settings.js';
const policy=(width=390,height=844,screenWidth=390,screenHeight=844,touch=true,initialScale=1)=>viewportPolicy({width,height,screenWidth,screenHeight,touch,initialScale});
test('Phone layout and desktop layout remain separate, normal zoom untouched',()=>{
 for(const w of [320,360,390,430]){const p=policy(w,844,w,844);assert.equal(p.width,w);assert.equal(p.zoom,1);assert.equal(p.compact,true);assert.equal(p.scaled,false);}
 const desktop=policy(1366,920,1366,920,false);assert.equal(desktop.compact,false);assert.equal(desktop.scaled,false);
 assert.equal(policy(844,390,390,844).zoom,1);
 assert.equal(policy(820,1180,820,1180,true).compact,true);
 assert.equal(policy(390,844,390,844,true,2).zoom,1);
});
test('Forced desktop viewport on a phone gets corrected, including a reported wide screen',()=>{
 const p=policy(980,2118,390,844,true);assert.equal(p.compact,true);assert.equal(p.scaled,true);assert.equal(p.width,390);
 assert.equal(p.zoom,980/390);assert.deepEqual(p.tokens.filter(x=>['max-899','min-768','max-380'].includes(x)),['max-899']);
 assert.equal(policy(980,2118,980,2118,true,.4).width,392);
 assert.equal(policy(980,450,390,844,true).width,844);
 assert.equal(policy(980,2118,390,844,false).scaled,false);
});
test('CSS fallback mirrors width queries at the correct cascade position and leaves print/reduced motion intact',async()=>{
 assert.deepEqual(widthQueryTokens('(min-width:768px) and (max-width:899px)'),['min-768','max-899']);
 assert.equal(widthQueryTokens('(prefers-reduced-motion:reduce)'),null);
 const source='@media(min-width:768px){.md\\:flex{display:flex}}@media(max-width:899px){html{scroll-padding-top:60px}body,.tab{display:block}}@media print{body{color:black}}';
 const result=(await postcss([viewportMedia()]).process(source,{from:undefined})).css;
 assert.match(result,/:where\(html:not\(\[data-lex-scaled\]\)\) \.md\\:flex/);
 assert.match(result,/data-lex-breakpoints~="min-768"/);
 assert.match(result,/html:where\(html\[data-lex-scaled\]\[data-lex-breakpoints~="max-899"\]\)/);
 assert.match(result,/@media print\{body\{color:black\}\}/);
});
test('One complete grouped mobile menu, five primary navigation targets, viewport allows pinch zoom',()=>{
 const drawer=readFileSync('src/components/mobile-drawer.html','utf8'),nav=readFileSync('src/components/mobile-nav.html','utf8'),index=readFileSync('src/index.template.html','utf8');
 const entries=SPACES.flatMap(s=>s.modules.map(m=>m.view));
 assert.deepEqual([...new Set(entries)].sort(),Object.keys(VIEWS).sort());assert.equal(entries.length,Object.keys(VIEWS).length);
 assert.equal(QUICK_SPACES.length+1,5);assert.equal(MORE_SPACES.length,2);
 assert.match(drawer,/id="lex-more-spaces"/);
 assert.match(nav,/aria-expanded="false" aria-controls="mob-drawer"/);
 assert.match(drawer,/role="dialog" aria-modal="true"/);
 assert.match(index,/width=device-width, initial-scale=1.0, viewport-fit=cover/);assert.doesNotMatch(index,/maximum-scale|user-scalable=no/);
});
