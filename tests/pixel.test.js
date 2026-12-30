import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {GLYPHS,SCENES,VIEW_GLYPHS,PALETTES,pixelSVG} from '../src/data/pixel-art.js';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Original pixel art fits the integer grid and uses only the local palette',()=>{
 for(const [collection,w,h] of [[GLYPHS,16,16],[SCENES,112,52]])for(const [name,marks] of Object.entries(collection)){
  assert(marks.length>=2,name);
  for(const [tone,x,y,a,b] of marks){
   assert(Object.hasOwn(PALETTES.day,tone)&&Object.hasOwn(PALETTES.night,tone),name);
   assert([x,y,a,b].every(Number.isInteger)&&x>=0&&y>=0&&a>0&&b>0&&x+a<=w&&y+b<=h,name);
  }
  for(const mode of ['day','night']){const svg=pixelSVG(name,mode,w===112);assert(svg.includes('shape-rendering="crispEdges"'));assert(!svg.includes('<image'));assert(!svg.includes('<script'));}
 }
 assert.equal(new Set(Object.keys(GLYPHS).map(n=>pixelSVG(n))).size,Object.keys(GLYPHS).length);
});
test('Every section and desktop navigation entry has its designated glyph',()=>{
 const sidebar=source('src/components/sidebar.html');
 assert.equal(Object.keys(VIEW_GLYPHS).length,17);
 for(const [v,g] of Object.entries(VIEW_GLYPHS)){
  assert(GLYPHS[g],v);
  const buttons=[...sidebar.matchAll(new RegExp('<button[^>]*data-view="'+v+'"[^>]*>[\\s\\S]*?<\\/button>','g'))];
  assert(buttons.some(([html])=>html.includes('data-pixel="'+g+'"')&&html.includes('aria-hidden="true"')),v);
 }
});
test('Generated CSS contains both palettes, all glyphs and every editorial plate',()=>{
 const css=source('src/styles/pixels.generated.css');
 for(const n of Object.keys(GLYPHS))assert.equal(css.split('--px-art-'+n+':').length,3,n);
 for(const n of Object.keys(SCENES))assert.equal(css.split('--px-scene-'+n+':').length,3,n);
 assert(css.includes('[data-theme="night"]'));
 const all=[...readdirSync(new URL('../src/pages/',import.meta.url)).filter(f=>/\.(html|js)$/.test(f)).map(f=>source('src/pages/'+f)),...readdirSync(new URL('../src/components/',import.meta.url)).filter(f=>/\.html$/.test(f)).map(f=>source('src/components/'+f))].join('\n');
 for(const [,n] of all.matchAll(/data-pixel="([\w]+)"/g))assert(GLYPHS[n],n);
 for(const n of ['study','route','oral','dossier'])assert(all.includes('data-pixel-scene="'+n+'"'),n);
});
test('Watch micro-actions retain accessible labels and independent pressed states',()=>{
 const watch=source('src/pages/watch.js');
 for(const [a,g] of [['notes','notes'],['saved','bookmark'],['read','read']])assert(watch.includes('data-pixel="'+g+'" data-watch-action="'+a+'"'));
 assert(watch.includes('aria-pressed="${entry.saved}"'));
 assert(watch.includes('aria-pressed="${entry.read}"'));
 assert(watch.includes('data-pixel="external"'));
 const css=source('src/styles/main.css');assert(css.includes('prefers-reduced-motion:no-preference'));assert(css.includes('[data-pixel="bookmark"][aria-pressed=true]'));
});
