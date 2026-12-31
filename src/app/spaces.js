import { SPACES, QUICK_SPACES, MORE_SPACES, spaceForView, moduleForView } from '../config/spaces.js';
import { $, $$, escHtml, setText } from '../utils/dom.js';

const icon = name => '<span class="px-icon" data-pixel="'+name+'" aria-hidden="true"></span>';
const label = s => escHtml(s.label);
const moreDescription = {academy:'Droit, culture, veille et documents',progress:'Bilan, C1, carrière et défis'};
const primary = (s, cls) => '<button type="button" class="'+cls+'" data-space="'+s.id+'" data-view="'+s.modules[0].view+'">'+icon(s.icon)+(cls==='mob-drawer-btn'?'<span class="lex-more-copy"><strong>'+label(s)+'</strong><small>'+moreDescription[s.id]+'</small></span>':'<span class="truncate">'+label(s)+'</span>')+(s.id==='review'&&cls==='nav-btn'?'<span id="side-review-due" class="lex-space-count" hidden></span>':'')+'</button>';
const counter = view => view==='flashcards'?'<span id="side-fc-due" class="lex-space-count" aria-label="Fiches à réviser">0</span>':view==='errors'?'<span id="side-err-cnt" class="lex-space-count" aria-label="Erreurs à retravailler">0</span>':'';

// Build these once, before the existing data-view listeners are registered.
// Keeping all modules as stable buttons avoids rebuilding controls/focus on navigation.
export function initSpaces(){
  $('lex-sidebar-nav').innerHTML=SPACES.map(s=>primary(s,'nav-btn')).join('');
  $('btn-mob-more').insertAdjacentHTML('beforebegin',QUICK_SPACES.map(s=>primary(s,'mob-btn')).join(''));
  $('lex-more-spaces').innerHTML=MORE_SPACES.map(s=>primary(s,'mob-drawer-btn')).join('');
  $('lex-space-nav').innerHTML=SPACES.map(s=>'<div class="lex-space-tabs" data-space-tabs="'+s.id+'" hidden>'+s.modules.map(m=>'<button type="button" class="lex-module-btn" data-view="'+m.view+'">'+icon(m.icon)+'<span>'+label(m)+'</span>'+counter(m.view)+'</button>').join('')+(s.id==='progress'?'<button type="button" id="space-open-diagnostic" class="lex-module-btn lex-module-action">'+icon('notes')+'<span>Évaluation C1</span></button>':'')+'</div>').join('');
  syncSpaces('dashboard');
}

export function syncSpaces(view){
  const space=spaceForView(view);
  if(!space)return;
  for(const button of $$('[data-space]')){
    const active=button.dataset.space===space.id;
    button.classList.toggle('is-active',active);
    button.classList.toggle('text-muted',!active);
    if(active)button.setAttribute('aria-current','location');else button.removeAttribute('aria-current');
  }
  for(const group of $$('[data-space-tabs]'))group.hidden=group.dataset.spaceTabs!==space.id;
  for(const button of $$('#lex-space-nav [data-view]')){
    const active=button.dataset.view===view;
    button.classList.toggle('is-active',active);
    if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
  $('lex-space-nav').setAttribute('aria-label','Modules : '+space.label);
  setText('hdr-view-label',moduleForView(view).label);
  setText('lex-mobile-current',moduleForView(view).label);
  const more=$('btn-mob-more'),inMore=MORE_SPACES.includes(space);
  more.classList.toggle('is-current',inMore);
  more.setAttribute('aria-label',inMore?'Plus — '+space.label:'Plus — Académie et Progression');
  if(inMore)more.setAttribute('aria-current','location');else more.removeAttribute('aria-current');
}
