// LexAscend — one restrained motion vocabulary. Effects never change learning state.
import { $, $$, setText } from '../utils/dom.js';
import { tabMarkerGeometry } from '../services/mobile-layout.js';

const readingViews = new Set(['watch','culture','moocs','reference','english','library']);
const focusViews = new Set(['coach','foundations','exercises','flashcards','dictation','conversation','simulations']);
const canFocus=view=>readingViews.has(view)||focusViews.has(view);
const tabSelector = '.rwd-tab-btn,.culttab-btn,.reftab-btn,.extab-btn,.ctab-btn,.lb-tab-btn,.ped-tabs button,[data-watch-category]';
let activeView='dashboard', reading=false, marker, tabMarkers=new Map(), initialized=false, lastCrumb='';
export const motionAllowed = () => typeof window!=='undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const animate=(el,frames,options)=>{if(el && motionAllowed() && el.animate) return el.animate(frames,options);};
const reveal=(el,dy=5)=>animate(el,[{opacity:.55,transform:'translateY('+dy+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.7,.25,1)'});
export function formatCredits(value){return typeof value==='number'&&Number.isFinite(value)?value.toLocaleString('fr-FR')+' Cr':'— Cr';}
export function renderCreditBalance(value){const el=$('rwd-credits');if(el&&el.textContent!==formatCredits(value))el.textContent=formatCredits(value);}

export function sessionFriezeHTML(steps,current,fresh){
  const done=steps.filter(x=>x.status==='done').length, skipped=steps.filter(x=>x.status==='skipped').length;
  return '<div class="lex-session-frieze" role="img" aria-label="'+done+' sur '+steps.length+' activités effectuées, '+skipped+' passées">'+steps.map((x,i)=>{
    const state=['done','skipped'].includes(x.status)?x.status:'pending';
    return '<span class="lex-frieze-step" data-state="'+state+'" '+(x.key===current?'data-current="true" ':'')+(x.key===fresh?'data-fresh="true" ':'')+'title="Activité '+(i+1)+' : '+({done:'effectuée',skipped:'passée',pending:'à effectuer'}[state])+'"><i></i><i></i><i></i></span>';
  }).join('')+'</div>';
}
export function bookGlyphHTML(fresh=false){
  return '<span class="lex-book-glyph'+(fresh?' lex-book-close':'')+'" aria-hidden="true"><i></i><i></i><i></i></span>';
}
export function motionValidation(el,correct,fresh=true){
  if(!el)return;
  el.querySelector('.lex-valid-mark')?.remove();
  if(!correct)return;
  const mark=document.createElement('span');mark.className='lex-valid-mark';mark.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++)mark.append(document.createElement('i'));
  el.prepend(mark);if(!fresh)mark.classList.add('lex-motion-static');
}
export function animatePaper(el){
  if(!el)return;
  el.classList.remove('lex-paper-turn');void el.offsetWidth;el.classList.add('lex-paper-turn');
}
export function motionOnboarding(step){reveal($('welcome-step-'+(step===1?'one':'two')),4);}
export function setLoadingMotion(el,busy){
  if(!el)return;
  el.classList.toggle('lex-loading',!!busy);
  el.setAttribute('aria-busy',String(!!busy));
}

const particles=new Set();
function pixel(x,y,dx,dy,{color='var(--accent)',size=3,duration=420}={}){
  if(!motionAllowed()||particles.size>=24)return;
  const e=document.createElement('i');e.className='lex-fleeting-pixel';e.setAttribute('aria-hidden','true');
  Object.assign(e.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px',background:color});
  document.body.append(e);particles.add(e);
  animate(e,[{opacity:.75,transform:'translate(0,0)'},{opacity:0,transform:'translate('+dx+'px,'+dy+'px)'}],{duration,easing:'steps(6,end)'});
  setTimeout(()=>{e.remove();particles.delete(e);},duration);
}
export function motionExport(button){
  if(!button)return;
  // A browser download has been requested (the browser owns completion).
  const status=$('lex-export-status');if(status)status.textContent='Téléchargement lancé.';
  button.classList.remove('lex-exported');void button.offsetWidth;button.classList.add('lex-exported');
  setTimeout(()=>button.classList.remove('lex-exported'),1300);
  if(!motionAllowed())return;
  const r=button.getBoundingClientRect();
  for(let i=0;i<5;i++)pixel(r.left+r.width*.38+i*4,r.top+r.height*.5,r.width*.52-i*4,-4+i*2,{duration:300+i*35,size:3});
  animate(button,[{outline:'1px solid var(--accent)',outlineOffset:'2px'},{outline:'1px solid transparent',outlineOffset:'6px'}],{duration:520});
}

function setGroup(group,open){
  group.dataset.open=String(open);
  const toggle=group.querySelector('.lex-nav-group-toggle'), inner=group.querySelector('.lex-nav-inner');
  toggle.setAttribute('aria-expanded',String(open));inner.inert=!open;
  inner.setAttribute('aria-hidden',String(!open));
}
function moveMarker(reopen=false){
  const nav=$('lex-sidebar-nav'), button=nav?.querySelector('.nav-btn.is-active');
  if(!nav||!button||!marker)return;
  const group=button.closest('.lex-nav-group');
  if(reopen && group?.dataset.open==='false')setGroup(group,true);
  const a=button.getBoundingClientRect(),b=nav.getBoundingClientRect();
  marker.hidden=!a.height||group?.dataset.open==='false';
  marker.style.transform='translateY('+Math.round(a.top-b.top+nav.scrollTop+(a.height-14)/2)+'px)';
}
function initSidebar(){
  const nav=$('lex-sidebar-nav');if(!nav)return;
  [...nav.children].forEach((group,i)=>{
    const heading=group.querySelector(':scope > p');if(!heading)return;
    const toggle=document.createElement('button');toggle.type='button';toggle.className='lex-nav-group-toggle';toggle.textContent=heading.textContent;
    const inner=document.createElement('div');inner.className='lex-nav-inner';inner.id='lex-nav-group-'+i;
    const grid=document.createElement('div');grid.className='lex-nav-grid';
    toggle.setAttribute('aria-controls',inner.id);heading.remove();
    inner.append(...group.children);grid.append(inner);group.append(toggle,grid);group.classList.add('lex-nav-group');
    setGroup(group,true);
    toggle.addEventListener('click',()=>{setGroup(group,group.dataset.open!=='true');moveMarker();setTimeout(()=>moveMarker(),290);});
    grid.addEventListener('transitionend',()=>moveMarker());
  });
  marker=document.createElement('i');marker.className='lex-nav-marker';marker.setAttribute('aria-hidden','true');nav.append(marker);
  nav.addEventListener('scroll',()=>moveMarker(),{passive:true});
  if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(()=>moveMarker());ro.observe(nav);for(const g of nav.querySelectorAll('.lex-nav-group'))ro.observe(g);}
  moveMarker(true);
}
function updateBreadcrumb(){
  const btn=$('lex-breadcrumb-home'),sep=$('lex-breadcrumb-separator');
  if(btn)btn.hidden=activeView==='dashboard';if(sep)sep.hidden=activeView==='dashboard';
  const mobile=$('lex-mobile-breadcrumb');if(mobile)mobile.hidden=activeView==='dashboard';
  const selected=document.querySelector('#lex-space-nav .lex-module-btn.is-active > span:not(.px-icon):not(.lex-space-count)');
  const label=selected?.textContent?.trim()||$('hdr-view-label')?.textContent||'';
  setText('lex-mobile-current',label);
  const tab=document.querySelector('#view-'+activeView+' .lex-motion-tab-active');
  const suffix=$('lex-breadcrumb-tab');
  if(suffix){suffix.hidden=!tab;suffix.textContent=tab?tab.textContent.trim():'';}
  const path=activeView+'|'+(tab?.textContent?.trim()||'');
  if(path!==lastCrumb){lastCrumb=path;animate(sep,[{opacity:.1,transform:'translateX(-4px)'},{opacity:1,transform:'none'}],{duration:220,easing:'steps(4,end)'});animate(suffix,[{opacity:.2,transform:'translateX(-4px)'},{opacity:1,transform:'none'}],{duration:220,easing:'steps(4,end)'});}
}
export function motionTabs(){
  const section=$('view-'+activeView);if(!section)return;
  // Same parent = same actual tab strip; indicators follow state, not pressed buttons.
  const groups=new Map();
  section.querySelectorAll(tabSelector).forEach(btn=>{
    const p=btn.parentElement;if(!groups.has(p))groups.set(p,[]);groups.get(p).push(btn);
  });
  for(const [parent,buttons] of groups){
    if(buttons.length<2)continue;
    const active=buttons.find(b=>b.classList.contains('is-active')||b.classList.contains('ped-tab-active')||b.getAttribute('aria-selected')==='true'||b.getAttribute('aria-pressed')==='true');
    buttons.forEach(b=>b.classList.toggle('lex-motion-tab-active',b===active));
    let line=tabMarkers.get(parent);
    if(!line){line=document.createElement('i');line.className='lex-tab-marker';line.setAttribute('aria-hidden','true');parent.classList.add('lex-tab-track');parent.append(line);tabMarkers.set(parent,line);}
    if(!active||!parent.getClientRects().length||active.offsetParent!==parent){line.hidden=true;continue;}
    // The marker is positioned in layout CSS pixels, not viewport pixels.
    // Bounding rectangles already include the mobile fallback CSS zoom.
    // Reusing those rectangles as CSS widths/transforms doubles that scale.
    const geometry=tabMarkerGeometry({left:active.offsetLeft,top:active.offsetTop,
      width:active.offsetWidth,height:active.offsetHeight,
      trackWidth:parent.clientWidth,trackHeight:parent.clientHeight});
    if(!geometry){line.hidden=true;continue;}
    line.hidden=false;line.style.width=geometry.width+'px';
    line.style.transform='translate('+geometry.x+'px,'+geometry.y+'px)';
  }
  for(const [p,line] of tabMarkers)if(!p.isConnected){line.remove();tabMarkers.delete(p);}
  updateBreadcrumb();
}
function updateReading(){
  if(!canFocus(activeView))reading=false;
  const wasReading=document.body.classList.contains('lex-reading');
  const main=$('main-content'),before=main?.getBoundingClientRect();
  const anchor=[...($('view-'+activeView)?.children||[])].find(el=>{const r=el.getBoundingClientRect();return r.top<=100&&r.bottom>100;});
  const top=anchor?.getBoundingClientRect().top;
  document.body.classList.toggle('lex-reading',reading);
  if(wasReading!==reading&&before&&main){
    const after=main.getBoundingClientRect();
    if(anchor&&typeof top==='number'){const diff=anchor.getBoundingClientRect().top-top;if(diff)window.scrollBy(0,diff);}
    animate(main,[{transform:'translateX('+(before.left-after.left)+'px)',opacity:.85},{transform:'none',opacity:1}],{duration:280,easing:'cubic-bezier(.2,.7,.25,1)'});
  }
  for(const el of $$('[data-lex-reading]')){
    el.hidden=!canFocus(activeView);
    el.setAttribute('aria-pressed',String(reading));
    el.textContent=reading?(focusViews.has(activeView)?'Quitter le focus':'Quitter la lecture'):(focusViews.has(activeView)?'Concentration':'Mode lecture');
  }
  moveMarker();requestAnimationFrame(motionTabs);
}
function updateScroll(){
  const max=document.documentElement.scrollHeight-window.innerHeight;
  const ratio=max>0?Math.max(0,Math.min(1,window.scrollY/max)):0;
  const rail=$('lex-scroll-progress');
  if(rail){rail.hidden=max<2;rail.style.setProperty('--lex-scroll',Math.ceil(ratio*40)/40);}
}
let sectionObserver;
const observedSections=new WeakSet();
function observeSections(){
  if(!sectionObserver)return;
  const section=$('view-'+activeView);
  if(!section)return;
  for(const el of [...section.children].filter(e=>e.tagName!=='SCRIPT'&&!e.hidden)){
    if(observedSections.has(el))continue;observedSections.add(el);sectionObserver.observe(el);
  }
}
export function motionView(id,label,changed=true){
  activeView=id;updateReading();moveMarker(true);motionTabs();updateScroll();observeSections();
  if(!changed)return;
  const view=$('view-'+id);
  reveal(view,6);
  const strip=$('lex-page-strip');if(strip){strip.classList.remove('lex-strip-in');void strip.offsetWidth;strip.classList.add('lex-strip-in');}
  if(id==='dashboard')animate(view?.querySelector('.lex-image-motion'),[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:660,easing:'steps(5,end)'});
}
function engraving(e){
  if(!motionAllowed())return;
  const plate=e.target.closest('.lex-hero-art,.editorial-image,.academy-card-image');if(!plate)return;
  let canvas=plate.querySelector('.lex-engrave');
  if(!canvas){canvas=document.createElement('canvas');canvas.className='lex-engrave';canvas.setAttribute('aria-hidden','true');plate.append(canvas);
    plate.addEventListener('pointerleave',()=>canvas.style.opacity='0');}
  const r=plate.getBoundingClientRect();if(r.width<1||r.height<1)return;
  const w=Math.ceil(r.width/5),ht=Math.ceil(r.height/5);
  if(canvas.width!==w||canvas.height!==ht){canvas.width=w;canvas.height=ht;}
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const x=(e.clientX-r.left)/5,y=(e.clientY-r.top)/5;
  ctx.clearRect(0,0,w,ht);
  for(let j=Math.max(0,Math.floor(y-10));j<Math.min(ht,y+10);j++)
    for(let i=Math.max(0,Math.floor(x-10));i<Math.min(w,x+10);i++){
      const d=Math.hypot(i-x,j-y);
      if(d<10 && (i*7+j*11)%4===0){
        ctx.fillStyle=(i+j)%5===0?'rgba(246,245,240,'+((1-d/10)*.75)+')':'rgba(39,61,153,'+((1-d/10)*.58)+')';ctx.fillRect(i,j,1,1);
      }
    }
  canvas.style.opacity='1';
}
export function initMotion(){
  if(initialized)return;initialized=true;
  const rail=document.createElement('i');rail.id='lex-scroll-progress';rail.setAttribute('aria-hidden','true');
  const strip=document.createElement('span');strip.id='lex-page-strip';strip.setAttribute('aria-hidden','true');for(let i=0;i<9;i++)strip.append(document.createElement('i'));
  $('lex-global-header')?.append(rail,strip);
  initSidebar();
  const exportStatus=document.createElement('span');exportStatus.id='lex-export-status';exportStatus.className='sr-only';exportStatus.setAttribute('role','status');document.body.append(exportStatus);
  let stamp=0,x=0,y=0,engravingFrame=0,lastPointer=null;
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!motionAllowed())return;
    lastPointer=e;
    if(!engravingFrame)engravingFrame=requestAnimationFrame(()=>{
      engravingFrame=0;
      const pointer=lastPointer;lastPointer=null;
      if(pointer&&pointer.target?.isConnected)engraving(pointer);
    });
    const now=performance.now();if(now-stamp<70||Math.hypot(e.clientX-x,e.clientY-y)<15||!e.target.closest('#main-content'))return;
    x=e.clientX;y=e.clientY;stamp=now;pixel(x+5,y+5,-6,9,{size:2,duration:350});
  },{passive:true});
  document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&e.target.closest('.lex-hero-art,.editorial-image,.academy-card-image')){engraving(e);setTimeout(()=>{for(const c of $$('.lex-engrave'))c.style.opacity='0';},600);}}, {passive:true});
  document.addEventListener('click',e=>{
    const readingButton=e.target.closest('[data-lex-reading]');
    if(readingButton){reading=!reading;updateReading();}
    const button=e.target.closest('button:not(:disabled)');
    if(button&& !button.matches('.nav-btn,.mob-btn,.lex-nav-group-toggle')){
      const r=button.getBoundingClientRect();if(r.width&&r.height)pixel(r.right-7,r.top+r.height*.5,6,-6,{duration:280});
    }
    requestAnimationFrame(()=>{motionTabs();observeSections();updateScroll();});
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&reading&&!$('modal-profile')?.open&&!$('lex-guide')?.open){reading=false;updateReading();}});
  const modal=$('modal-search'),drawer=$('mob-drawer');
  for(const el of [modal,drawer])if(el)new MutationObserver(()=>{
    if(!el.classList.contains('hidden'))reveal(el.firstElementChild,5);
  }).observe(el,{attributes:true,attributeFilter:['class']});
  let waiting=false;
  const scroll=()=>{if(waiting)return;waiting=true;requestAnimationFrame(()=>{waiting=false;updateScroll();});};
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',()=>{updateScroll();moveMarker();motionTabs();},{passive:true});
  if(typeof IntersectionObserver!=='undefined')sectionObserver=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){sectionObserver.unobserve(entry.target);reveal(entry.target,4);}
  },{threshold:.08});
}
