import { viewportPolicy } from '../services/mobile-layout.js';

let current=null,initialScale=1,menuOpener=null,initialized=false,detailsObserver=null,lastWidth=0,baseHeight=0;
const doc=()=>document.documentElement;
const byId=id=>document.getElementById(id);
export const compactLayout=()=>doc().dataset.lexCompact==='true';
function measure(){
 const w=window.innerWidth;
 const touch=navigator.maxTouchPoints>0||window.matchMedia('(pointer:coarse)').matches;
 const policy=viewportPolicy({width:w,height:window.innerHeight,screenWidth:screen.width,screenHeight:screen.height,touch,initialScale});
 const root=doc(),wasCompact=compactLayout();
 root.dataset.lexCompact=String(policy.compact);
 if(policy.scaled){
  root.dataset.lexScaled='true';root.dataset.lexBreakpoints=policy.tokens.join(' ');
  root.style.setProperty('--lex-zoom',String(policy.zoom));root.style.setProperty('--lex-screen-height',policy.height+'px');
 }else{
  delete root.dataset.lexScaled;delete root.dataset.lexBreakpoints;
  root.style.removeProperty('--lex-zoom');root.style.removeProperty('--lex-screen-height');
 }
 current=policy;lastWidth=w;baseHeight=policy.height;
 if(initialized&&wasCompact!==policy.compact){
  syncStudyContents(document,true);
  if(!policy.compact)closeMobileMenu({restoreFocus:false});
 }
 return policy;
}
// Called before page renders, and again after the layout/initial viewport settles.
export function initViewport(){
 initialScale=window.visualViewport?.scale||1;measure();
}
export function syncStudyContents(root,reset=false){
 const boxes=[...(root.matches?.('[data-lex-study-contents]')?[root]:[]),...root.querySelectorAll?.('[data-lex-study-contents]')||[]];
 for(const details of boxes){
  if(!reset&&details.dataset.lexContentsReady)continue;
  details.open=!compactLayout();details.dataset.lexContentsReady='true';
 }
}
export function revealStudy(target){
 if(!compactLayout()||!target)return;
 requestAnimationFrame(()=>{target.scrollIntoView({block:'start',behavior:'instant'});const heading=target.querySelector('h2,h3,h4');if(heading){if(!heading.hasAttribute('tabindex'))heading.tabIndex=-1;heading.focus({preventScroll:true});}});
}
export function openMobileMenu(){
 if(!compactLayout())return;
 const drawer=byId('mob-drawer'),button=byId('btn-mob-more');
 if(!drawer||!button)return;
 menuOpener=document.activeElement;
 drawer.classList.remove('hidden');button.setAttribute('aria-expanded','true');
 document.body.classList.add('lex-menu-open');
 byId('lex-main-wrapper').inert=true;byId('mob-nav').inert=true;
 byId('btn-mob-close')?.focus({preventScroll:true});
}
export function closeMobileMenu({restoreFocus=true}={}){
 const drawer=byId('mob-drawer'),wasOpen=drawer&&!drawer.classList.contains('hidden');
 drawer?.classList.add('hidden');byId('btn-mob-more')?.setAttribute('aria-expanded','false');
 document.body.classList.remove('lex-menu-open');
 if(byId('lex-main-wrapper'))byId('lex-main-wrapper').inert=false;
 if(byId('mob-nav'))byId('mob-nav').inert=false;
 if(wasOpen&&restoreFocus&&compactLayout())menuOpener?.focus?.({preventScroll:true});
 menuOpener=null;
 return !!wasOpen;
}
export function initMobileRuntime(){
 if(initialized)return;initialized=true;
 const keyboard=()=>{const vv=window.visualViewport;const el=document.activeElement;const typing=!!el?.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]),[contenteditable=true]');const height=(vv?.height||window.innerHeight)/(current?.zoom||1);doc().toggleAttribute('data-lex-keyboard',compactLayout()&&typing&&baseHeight-height>130);};
 window.visualViewport?.addEventListener('resize',keyboard,{passive:true});
 document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 const settle=()=>{if(!current?.scaled)initialScale=Math.min(initialScale,window.visualViewport?.scale||1);measure();};
 settle();syncStudyContents(document,true);
 window.addEventListener('load',settle,{once:true});
 window.addEventListener('resize',()=>{if(window.innerWidth!==lastWidth){initialScale=window.visualViewport?.scale||1;measure();}else if(current?.scaled){doc().style.setProperty('--lex-screen-height',Math.round(window.innerHeight/current.zoom)+'px');}keyboard();},{passive:true});
 window.screen.orientation?.addEventListener?.('change',()=>setTimeout(()=>{initialScale=window.visualViewport?.scale||1;measure();},100));
 byId('mob-drawer')?.addEventListener('click',e=>{if(e.target===byId('mob-drawer'))closeMobileMenu();});
 byId('mob-drawer')?.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMobileMenu();return;}
  if(e.key!=='Tab')return;
  const items=[...byId('mob-drawer').querySelectorAll('button:not([disabled]),a[href],input,select')].filter(el=>el.getClientRects().length);
  if(!items.length)return;
  if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}
  else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}
 });
 // The curriculum renders its readers dynamically. Only initialize new
 // disclosure elements, never re-close one the learner has opened.
 detailsObserver=new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)syncStudyContents(n);});
 detailsObserver.observe(byId('main-content'),{childList:true,subtree:true});
}
