// LexAscend — data/progression.js


export const CAREER_GRADES = [
  { name:'Legal Intern', xp:0 }, { name:'Paralegal', xp:1500 }, { name:'Trainee Solicitor', xp:4000 },
  { name:'Junior Associate', xp:8000 }, { name:'Mid-Level Associate', xp:13000 },
  { name:'Senior Associate', xp:18500 }, { name:'Counsel', xp:22000 }, { name:'Equity Partner', xp:25000 }
];

export const TRAINING_TIERS = [
  { lvl:'Étape 1', xp:0, reqs:[] },
  { lvl:'Étape 2', xp:2000, reqs:[{ lbl:'XP', tgt:2000, val:p=>p.xp||0 },{ lbl:'QCM réussis', tgt:8, val:p=>Object.keys(p.exMastered||{}).length },{ lbl:'Fiches maîtrisées', tgt:6, val:p=>Object.values(p.fcStatus||{}).filter(x=>x==='master').length }] },
  { lvl:'Étape 3', xp:5000, reqs:[{ lbl:'XP', tgt:5000, val:p=>p.xp||0 },{ lbl:'QCM réussis', tgt:20, val:p=>Object.keys(p.exMastered||{}).length },{ lbl:'Précision', tgt:60, u:'%', val:p=>p.attempted?Math.round((p.correct/p.attempted)*100):0 },{ lbl:'MOOCs', tgt:2, val:p=>Object.keys(p.moocDone||{}).length },{ lbl:'Dictées ≥70%', tgt:2, val:p=>Object.values(p.dictBest||{}).filter(v=>v>=70).length }] },
  { lvl:'Étape 4', xp:9500, reqs:[{ lbl:'XP', tgt:9500, val:p=>p.xp||0 },{ lbl:'Précision', tgt:65, u:'%', val:p=>p.attempted?Math.round((p.correct/p.attempted)*100):0 },{ lbl:'MOOCs', tgt:4, val:p=>Object.keys(p.moocDone||{}).length },{ lbl:'Dictées ≥70%', tgt:5, val:p=>Object.values(p.dictBest||{}).filter(v=>v>=70).length },{ lbl:'Upgrade C1', tgt:3, val:p=>Object.keys(p.upgBest||{}).length }] },
  { lvl:'Étape 5', xp:14500, reqs:[{ lbl:'XP', tgt:14500, val:p=>p.xp||0 },{ lbl:'Précision', tgt:70, u:'%', val:p=>p.attempted?Math.round((p.correct/p.attempted)*100):0 },{ lbl:'MOOCs', tgt:6, val:p=>Object.keys(p.moocDone||{}).length },{ lbl:'Dictées ≥70%', tgt:8, val:p=>Object.values(p.dictBest||{}).filter(v=>v>=70).length },{ lbl:'Échanges Gemini', tgt:10, val:p=>p.convCount||0 }] },
  { lvl:'Étape 6', xp:19500, reqs:[{ lbl:'XP', tgt:19500, val:p=>p.xp||0 },{ lbl:'Précision', tgt:75, u:'%', val:p=>p.attempted?Math.round((p.correct/p.attempted)*100):0 },{ lbl:'MOOCs', tgt:8, val:p=>Object.keys(p.moocDone||{}).length },{ lbl:'Dictées ≥70%', tgt:12, val:p=>Object.values(p.dictBest||{}).filter(v=>v>=70).length },{ lbl:'Emails BLUF', tgt:3, val:p=>Object.keys(p.blufBest||{}).length }] },
  { lvl:'Étape 7', xp:25000, reqs:[{ lbl:'XP', tgt:25000, val:p=>p.xp||0 },{ lbl:'Précision', tgt:80, u:'%', val:p=>p.attempted?Math.round((p.correct/p.attempted)*100):0 },{ lbl:'MOOCs', tgt:10, val:p=>Object.keys(p.moocDone||{}).length },{ lbl:'Dictées ≥70%', tgt:15, val:p=>Object.values(p.dictBest||{}).filter(v=>v>=70).length },{ lbl:'Entretiens Partner', tgt:2, val:p=>(p.partnerHistory||[]).length }] }
];

export const SHOP_THEMES = [
  { id:'oxford', name:'LexAscend Édition', desc:'Papier ivoire, carbone et bleu outremer.', cost:0 },
  { id:'lincoln', name:"Lincoln's Inn", desc:'Parchemin ancien & bleu marine britannique.', cost:120 },
  { id:'slate', name:'Wall Street Slate', desc:'Ardoise épurée & rigueur new-yorkaise.', cost:180 },
  { id:'night', name:'Bibliothèque Nocturne', desc:'Variante nocturne vert forêt de la collection.', cost:250 },
  { id:'goldseal', name:"Sceau d'Or", desc:'Ivoire noble & dorures d’apparat.', cost:380 }
];

export const SHOP_TITLES = [
  { id:'t1', label:'Rising Trainee', cost:80 }, { id:'t2', label:'Cross-Border Counsel', cost:140 },
  { id:'t3', label:'M&A Tactician', cost:180 }, { id:'t4', label:'Master of Precedent', cost:240 },
  { id:'t5', label:'King’s Counsel (Hon.)', cost:320 }, { id:'t6', label:'Managing Partner', cost:450 }
];
