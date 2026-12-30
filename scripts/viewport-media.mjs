// Mirror width-only media queries for the exceptional desktop-site scale
// correction. Normal browsers keep the exact original media behavior.
import { VIEWPORT_BREAKPOINTS,widthQueryTokens } from '../src/services/mobile-layout.js';
import selectorParser from 'postcss-selector-parser';
function scopeRules(container,prefix){
 container.walkRules(rule=>{
  // A media rule may contain an animation; its keyframe selectors are not DOM.
  for(let parent=rule.parent;parent;parent=parent.parent)if(parent.type==='atrule'&&/keyframes$/i.test(parent.name))return;
  rule.selector=selectorParser(root=>{
   root.each(sel=>{
    const first=sel.at(0),isRoot=first?.type==='tag'&&first.value.toLowerCase()==='html'||first?.type==='pseudo'&&first.value===':root';
    const node=selectorParser().astSync(prefix).first.first.clone();
    if(isRoot)sel.insertAfter(first,node);else {sel.prepend(selectorParser.combinator({value:' '}));sel.prepend(node);}
   });
  }).processSync(rule.selector);
 });
}
export default function viewportMedia(){
 return {postcssPlugin:'lexascend-viewport-media',OnceExit(root){
  const media=[];root.walkAtRules('media',rule=>media.push(rule));
  for(const rule of media){
   const parts=widthQueryTokens(rule.params);if(!parts)continue;
   if(parts.some(t=>!VIEWPORT_BREAKPOINTS.includes(Number(t.split('-')[1]))))throw Error('Unknown viewport breakpoint: '+rule.params);
   const other=rule.clone();
   scopeRules(rule,':where(html:not([data-lex-scaled]))');
   const condition=':where(html[data-lex-scaled]'+parts.map(t=>'[data-lex-breakpoints~="'+t+'"]').join('')+')';
   scopeRules(other,condition);
   let after=rule;
   for(const node of [...other.nodes]){after.after(node);after=node;}
  }
 }};
}
