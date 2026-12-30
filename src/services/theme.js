// LexAscend — appearance and collection themes are independent.
import { SHOP_THEMES } from "../data/progression.js";
import { appState } from "../state/store.js";
import { APPEARANCE_KEY,isAppearancePreference,resolveAppearance } from "./appearance.js";

let preference=null,systemQuery,initialized=false;
function renderAppearance(animate=false){
 const root=document.documentElement;
 const state=resolveAppearance(appState.profile.theme,preference,systemQuery?.matches??false);
 const changed=root.dataset.appearance!== (state.dark?'dark':'light');
 root.dataset.theme=state.theme;
 root.dataset.appearance=state.dark?'dark':'light';
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',state.color);
 for(const button of document.querySelectorAll('[data-appearance-toggle]')){
  button.setAttribute('aria-pressed',String(state.dark));
  button.title=state.dark?'Passer en mode clair':'Passer en mode sombre';
  const icon=button.querySelector('.px-icon');
  if(icon)icon.dataset.pixel=state.dark?'sun':'moon';
  if(changed&&animate){button.classList.remove('lex-appearance-changed');void button.offsetWidth;button.classList.add('lex-appearance-changed');}
 }
 document.querySelectorAll('[data-appearance-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.appearanceChoice===state.mode)));
 document.querySelectorAll('[data-appearance-select]').forEach(select=>select.value=state.mode);
 return state;
}
export function setAppearance(mode,{animate=true}={}){
 if(!isAppearancePreference(mode))return;
 preference=mode;
 try{localStorage.setItem(APPEARANCE_KEY,mode);}catch{}
 return renderAppearance(animate);
}
export function initAppearance(){
 if(initialized)return;
 initialized=true;
 try{const saved=localStorage.getItem(APPEARANCE_KEY);if(isAppearancePreference(saved))preference=saved;}catch{}
 systemQuery=window.matchMedia('(prefers-color-scheme: dark)');
 const refresh=()=>renderAppearance();
 if(systemQuery.addEventListener)systemQuery.addEventListener('change',refresh);else systemQuery.addListener?.(refresh);
 window.addEventListener('storage',event=>{
  if(event.key===APPEARANCE_KEY||event.key===null){
   preference=isAppearancePreference(event.newValue)?event.newValue:null;refresh();
  }
 });
 document.querySelectorAll('[data-appearance-toggle]').forEach(button=>button.addEventListener('click',()=>setAppearance(document.documentElement.dataset.appearance==='dark'?'light':'dark')));
 document.querySelectorAll('[data-appearance-choice]').forEach(button=>button.addEventListener('click',()=>setAppearance(button.dataset.appearanceChoice)));
 document.querySelectorAll('[data-appearance-select]').forEach(select=>select.addEventListener('change',()=>setAppearance(select.value)));
 applyTheme(appState.profile.theme);
}
export function applyTheme(t,{activate=false}={}){
 const ok=SHOP_THEMES.some(x=>x.id===t)?t:'oxford';
 appState.profile.theme=ok;
 // Applying a collection item explicitly previews its native appearance.
 // Synchronization/import never overwrites a device's display preference.
 if(activate)return setAppearance(ok==='night'?'dark':'light');
 return renderAppearance();
}
