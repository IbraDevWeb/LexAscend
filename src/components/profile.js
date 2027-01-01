// LexAscend — components/profile.js
import { FIRM_GROUPS } from "../data/firms.js";
import { $, escHtml } from "../utils/dom.js";

export function populateFirms() {
  const sel = $('prof-firm'); if (!sel) return;
  sel.innerHTML = Object.entries(FIRM_GROUPS).map(([grp, list]) => `<optgroup label="${escHtml(grp)}">${list.map(f=>`<option value="${escHtml(f)}">${escHtml(f)}</option>`).join('')}</optgroup>`).join('') + '<option value="__CUSTOM__">Autre cabinet (personnaliser…)</option>';
}

// Native dialog keeps the underlying app inert and the keyboard focus inside.
// Tabs only hide sections: draft values, ongoing downloads and progress survive.
let opener=null;
export function selectSettingsTab(key,{focus=false}={}){
  const button=document.querySelector('[data-settings-tab="'+key+'"]');
  if(!button)return;
  for(const tab of document.querySelectorAll('[data-settings-tab]')){
    const active=tab===button;
    tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    $(tab.getAttribute('aria-controls')).hidden=!active;
  }
  $('settings-content').scrollTop=0;
  if(focus)button.focus({preventScroll:true});
  button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  $('modal-profile').dispatchEvent(new CustomEvent('lex:settings-tab',{detail:key}));
}
export function showSettings(){
  const dialog=$('modal-profile');if(dialog.open)return;
  opener=document.activeElement;
  dialog.classList.remove('hidden');
  dialog.showModal();
  selectSettingsTab('identity',{focus:true});
  $('settings-save-note').textContent='Enregistrer applique les réglages de toutes les catégories.';
}
export function closeSettings(){
  const dialog=$('modal-profile');if(!dialog?.open)return;
  dialog.close();dialog.classList.add('hidden');
  const target=opener?.getClientRects().length?opener:($('btn-mob-more')?.getClientRects().length?$('btn-mob-more'):$('btn-open-profile'));
  target?.focus({preventScroll:true});opener=null;
}
export function bindSettings(){
  const dialog=$('modal-profile');
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeSettings();});
  const nav=dialog.querySelector('[role=tablist]');
  nav.addEventListener('click',e=>{const b=e.target.closest('[data-settings-tab]');if(b)selectSettingsTab(b.dataset.settingsTab);});
  nav.addEventListener('keydown',e=>{
    const tabs=[...nav.querySelectorAll('[role=tab]')],idx=tabs.indexOf(document.activeElement);
    if(idx<0)return;
    const offsets={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1};
    const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:Object.hasOwn(offsets,e.key)?(idx+offsets[e.key]+tabs.length)%tabs.length:-1;
    if(next<0)return;e.preventDefault();selectSettingsTab(tabs[next].dataset.settingsTab,{focus:true});
  });
  const orient=()=>nav.setAttribute('aria-orientation',document.documentElement.dataset.lexCompact==='true'?'horizontal':'vertical');
  orient();window.addEventListener('resize',orient,{passive:true});
  dialog.addEventListener('click',e=>{
    const jump=e.target.closest('[data-settings-jump]');if(jump)$(jump.dataset.settingsJump)?.scrollIntoView({block:'start',behavior:'instant'});
    if(e.target.closest('[data-open-guide]'))closeSettings();
  },true);
  dialog.addEventListener('input',e=>{if(e.target.matches('input:not([type=file]), textarea, select')&&e.target.id!=='prof-appearance')$('settings-save-note').textContent='Modifications non enregistrées.';});
}
