import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import postcss from 'postcss';
import {APPEARANCE_KEY,EDITION_COLORS,resolveAppearance} from '../src/services/appearance.js';
import {appState} from '../src/state/store.js';
import {applyTheme,initAppearance,setAppearance} from '../src/services/theme.js';

test('free dark edition and explicit light override the device setting, without buying a theme',()=>{
 assert.deepEqual(resolveAppearance('oxford','dark',false),{mode:'dark',dark:true,theme:'edition-night',color:'#17191e'});
 assert.equal(resolveAppearance('lincoln','dark',false).theme,'edition-night');
 assert.equal(resolveAppearance('lincoln','light',true).theme,'lincoln');
 assert.equal(resolveAppearance('oxford','system',true).theme,'edition-night');
 assert.equal(resolveAppearance('oxford','system',false).theme,'oxford');
 assert.equal(resolveAppearance('invalid','invalid',false).theme,'oxford');
});
test('migration and returning to light preserve the purchased forest-night theme',()=>{
 assert.equal(resolveAppearance('night',null,false).theme,'night');
 assert.equal(resolveAppearance('night','dark',false).theme,'night');
 assert.equal(resolveAppearance('night','light',true).theme,'oxford');
 assert.equal(resolveAppearance('night','system',false).theme,'oxford');
 assert.equal(resolveAppearance('night','system',true).theme,'night');
});
test('pre-paint script agrees with runtime across theme, preference and system combinations',()=>{
 const html=readFileSync(new URL('../src/index.template.html',import.meta.url),'utf8');
 const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 for(const theme of ['oxford','lincoln','slate','goldseal','night','edition-night','wrong',null])for(const pref of ['system','light','dark',null,'wrong'])for(const systemDark of [false,true]){
  const root={dataset:{}};let color;
  runInNewContext(js,{
   localStorage:{getItem:key=>key===APPEARANCE_KEY?pref:JSON.stringify({profile:{theme}})},
   matchMedia:()=>({matches:systemDark}),
   document:{documentElement:root,querySelector:()=>({setAttribute:(name,value)=>{assert.equal(name,'content');color=value;}})}
  });
  const expected=resolveAppearance(theme,pref,systemDark);
  assert.equal(root.dataset.theme,expected.theme);
  assert.equal(root.dataset.appearance,expected.dark?'dark':'light');
  assert.equal(color,expected.color);
 }
});
test('night edition palette has readable normal text and filled action contrast',()=>{
 const css=readFileSync(new URL('../src/styles/main.css',import.meta.url),'utf8');
 // Read the effective top-level cascade rather than merely the first palette block:
 // historical :root defaults accidentally overrode all explicit collection themes.
 const ast=postcss.parse(css);
 const paletteFor=theme=>{
  const result={};
  for(const node of ast.nodes){
   if(node.type!=='rule'||!node.selectors.some(selector=>[':root','[data-theme]','[data-theme="'+theme+'"]'].includes(selector)))continue;
   node.walkDecls(/^--[\w-]+-rgb$/,d=>{result[d.prop.slice(2,-4)]=d.value.trim().split(/\s+/).map(Number);});
  }
  return result;
 };
 const palette=paletteFor('edition-night');
 const lum=rgb=>rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 for(const fg of ['ink','muted','accent','gold','burgundy','slatex'])for(const bg of ['paper','surface','sidebar']){
  assert(contrast(palette[fg],palette[bg])>=4.5,fg+' on '+bg);
 }
 for(const fg of ['accent','gold','burgundy','slatex'])assert(contrast(palette[fg],palette[fg+'-pale'])>=4.5,fg);
 for(const bg of ['accent','accent-hover','gold','burgundy','slatex'])assert(contrast([21,24,31],palette[bg])>=4.5,bg);
 assert.equal(EDITION_COLORS['edition-night'],'#'+palette.paper.map(x=>x.toString(16).padStart(2,'0')).join(''));
 assert.deepEqual(paletteFor('oxford').paper,[246,245,240]);
 assert.deepEqual(paletteFor('night').paper,[22,25,23]);
 assert.deepEqual(paletteFor('lincoln').paper,[244,240,232]);
 assert(contrast(paletteFor('night').accent,paletteFor('night')['accent-pale'])>=4.5);

});
test('runtime controls persist locally, follow system changes and cannot spend credits',()=>{
 const prev={window:globalThis.window,document:globalThis.document,localStorage:globalThis.localStorage};
 const previousTheme=appState.profile.theme,credits=appState.profile.credits,owned=[...appState.profile.ownedThemes];
 const storage=new Map(),listener={},mediaListener={};
 function button(choice){return {dataset:choice?{appearanceChoice:choice}:{},attrs:{},classList:{add(){},remove(){}},offsetWidth:30,icon:{dataset:{}},setAttribute(k,v){this.attrs[k]=v},querySelector(){return this.icon},addEventListener(k,f){this[k]=f}};}
 const root={dataset:{}},toggle=button(),light=button('light'),dark=button('dark'),system=button('system'),select=button();
 const mq={matches:false,addEventListener:(k,fn)=>mediaListener[k]=fn};
 const meta={setAttribute(k,v){this[k]=v;}};
 try{
  globalThis.window={matchMedia:()=>mq,addEventListener:(k,fn)=>listener[k]=fn};
  globalThis.document={documentElement:root,querySelector:()=>meta,querySelectorAll:s=>s.includes('toggle')?[toggle]:s.includes('choice')?[light,dark,system]:[select]};
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  appState.profile.theme='oxford';initAppearance();
  assert.equal(root.dataset.theme,'oxford');assert.equal(select.value,'system');
  toggle.click();assert.equal(root.dataset.theme,'edition-night');assert.equal(storage.get(APPEARANCE_KEY),'dark');
  assert.equal(toggle.attrs['aria-pressed'],'true');assert.equal(toggle.icon.dataset.pixel,'sun');
  assert.equal(dark.attrs['aria-pressed'],'true');assert.equal(meta.content,'#17191e');
  mq.matches=false;mediaListener.change();assert.equal(root.dataset.theme,'edition-night');
  system.click();assert.equal(root.dataset.theme,'oxford');mq.matches=true;mediaListener.change();assert.equal(root.dataset.theme,'edition-night');
  select.value='light';select.change();assert.equal(root.dataset.theme,'oxford');
  listener.storage({key:APPEARANCE_KEY,newValue:'dark'});assert.equal(root.dataset.theme,'edition-night');
  applyTheme('lincoln');assert.equal(root.dataset.theme,'edition-night');assert.equal(appState.profile.theme,'lincoln');
  applyTheme('lincoln',{activate:true});assert.equal(root.dataset.theme,'lincoln');
  applyTheme('night',{activate:true});assert.equal(root.dataset.theme,'night');setAppearance('light');assert.equal(root.dataset.theme,'oxford');assert.equal(appState.profile.theme,'night');
  assert.equal(appState.profile.credits,credits);assert.deepEqual(appState.profile.ownedThemes,owned);
 }finally{
  appState.profile.theme=previousTheme;
  for(const [k,v] of Object.entries(prev)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
 }
});
