// LexAscend — components/media-plates.js
import { appState } from "../state/store.js";
import { $, $$, escHtml, setHTML, setText } from "../utils/dom.js";

export const wm = (f, w = 900) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;

export const MEDIA_PLATES = [
  { id:'bayeux', rx:/1066|hastings|normand|norman|bayeux|law french/i, tag:'ARCHIVE · 1066', title:'Tapisserie de Bayeux', cap:'La conquête normande de 1066 introduit le Law French dans les cours anglaises.', cred:'Musée de Bayeux · Domaine public', motif:'medieval', fit:'object-cover', url:wm('Bayeux_Tapestry_scene55_William_Hastings_battlefield.jpg') },
  { id:'magna', rx:/1215|magna carta|runnymede|habeas corpus/i, tag:'MANUSCRIT · 1215', title:'Magna Carta', cap:'Scellée en 1215, elle pose les bases du due process et limite l’arbitraire royal.', cred:'British Library · Domaine public', motif:'manuscript', fit:'object-cover', url:wm('Magna_Carta_(1215)_-_BL_Cotton_MS_Augustus_II.106.jpg') },
  { id:'bor1689', rx:/1689|bill of rights|glorious/i, tag:'ARCHIVE · 1689', title:'English Bill of Rights (1689)', cap:'Consacre la souveraineté du Parlement britannique.', cred:'UK National Archives · Domaine public', motif:'manuscript', fit:'object-contain', url:wm('English_Bill_of_Rights_of_1689.jpg', 640) },
  { id:'usconst', rx:/1787|constitution|philadelphia|we the people/i, tag:'MANUSCRIT · 1787', title:'Constitution américaine (1787)', cap:'La plus ancienne constitution fédérale écrite toujours en vigueur.', cred:'U.S. National Archives · Domaine public', motif:'manuscript', fit:'object-cover', url:wm('Constitution_of_the_United_States,_page_1_(cropped,_Preamble).jpg') },
  { id:'marshall', rx:/1803|marbury|marshall/i, tag:'PORTRAIT · 1803', title:'Chief Justice John Marshall', cap:'Auteur de Marbury v. Madison (1803), instaurant le judicial review.', cred:'Library of Virginia · Domaine public', motif:'courthouse', fit:'object-contain', url:wm('John_Marshall_by_Henry_Inman,_1832.jpg', 640) },
  { id:'crash', rx:/1929|krach|wall street|sec|lbo|private equity/i, tag:'ARCHIVE · 1929', title:'Wall Street — Jeudi noir', cap:'Le krach de 1929 mène à la régulation fédérale des marchés et à la SEC.', cred:'Wikimedia Commons · Domaine public', motif:'skyline', fit:'object-cover', url:wm('Crowds_gathering_outside_New_York_Stock_Exchange_(3).jpg') },
  { id:'lords', rx:/1932|donoghue|snail|negligence|tort/i, tag:'CHAMBRE · 1932', title:'House of Lords Chamber', cap:'Siège historique où fut rendu l’arrêt Donoghue v. Stevenson (1932).', cred:'Cornell Library · Domaine public', motif:'gothic', fit:'object-cover', url:wm('House_of_Lords_chamber,_F._G._O._Stuart.jpg') },
  { id:'laborus', rx:/us labor|nlra|flsa|eeoc|title vii|at-will|1935|perkins/i, tag:'DROIT SOCIAL · US', title:'Frances Perkins (New Deal)', cap:'Secrétaire au Travail de FDR, architecte du FLSA et des lois sociales américaines.', cred:'Library of Congress · Domaine public', motif:'courthouse', fit:'object-contain', url:wm('Frances_Perkins_cph.3b40883.jpg', 640) },
  { id:'westm', rx:/uk employment|westminster|parliament|esg|csrd|brexit|understatement|1688/i, tag:'LONDRES · WESTMINSTER', title:'Palace of Westminster', cap:'Cœur législatif britannique où se votent les réformes sociales et constitutionnelles.', cred:'Wikimedia Commons · CC BY-SA', motif:'gothic', fit:'object-cover', url:wm('Palace_of_Westminster_from_the_dome_on_Methodist_Central_Hall_(cropped).jpg') },
  { id:'rcj', rx:/contract|salomon|1897|litigation|privilege|arbitration|1958|common law/i, tag:'JUSTICE · LONDRES', title:'Royal Courts of Justice', cap:'Haut lieu du droit des contrats et des affaires anglaises sur le Strand.', cred:'Wikimedia Commons · CC BY-SA', motif:'gothic', fit:'object-cover', url:wm('Royal_Courts_of_Justice_2019.jpg') },
  { id:'scotus', rx:/supreme court|us.*const|antitrust|sherman|ftc|sanctions|ofac/i, tag:'WASHINGTON · SCOTUS', title:'U.S. Supreme Court', cap:'« Equal Justice Under Law » — gardienne de la Constitution fédérale.', cred:'Wikimedia Commons · CC BY-SA', motif:'courthouse', fit:'object-cover', url:wm('US_Supreme_Court_Building_front.jpg') },
  { id:'uksc', rx:/2009|supreme court uk|equity/i, tag:'LONDRES · 2009', title:'UK Supreme Court', cap:'Créée en 2009 pour remplacer les Law Lords de la Chambre des Lords.', cred:'Wikimedia Commons · CC BY-SA', motif:'gothic', fit:'object-cover', url:wm('UK_Supreme_Court_Building_front.jpg') },
  { id:'city', rx:/m&a|law firm|magic circle|corporate|white-shoe|city|ip|tech|ai act/i, tag:'CITY DE LONDRES', title:'Quartier financier de Londres', cap:'Épicentre européen des cabinets Magic Circle et du M&A international.', cred:'Wikimedia Commons · CC BY-SA', motif:'skyline', fit:'object-cover', url:wm('City_of_London_skyline_from_London_City_Hall_-_Oct_2008.jpg') },
  { id:'boe', rx:/banking|finance|compliance|lma|restructuring|tax/i, tag:'FINANCE · LONDRES', title:'Bank of England', cap:'Institution centrale de la finance londonienne et des régulations prudentielles.', cred:'Wikimedia Commons · CC BY-SA', motif:'courthouse', fit:'object-cover', url:wm('Bank_of_England_Threadneedle_St.jpg') },
  { id:'temple', rx:/temple|inns of court|lincoln|1348|barrister/i, tag:'INNS OF COURT', title:'Temple Church, Londres', cap:'Cœur historique des barristers anglais depuis le Moyen Âge.', cred:'Wikimedia Commons · CC BY-SA', motif:'medieval', fit:'object-cover', url:wm('Temple_Church_London_exterior.jpg') }
];

export const pickPlate = (txt = '') => MEDIA_PLATES.find(p => p.rx.test(txt)) || MEDIA_PLATES[9];

export const renderEngraving = (motif = 'courthouse') => {
  const m = {
    courthouse:'<path d="M12 6l36 14H12z" opacity=".0"/><path d="M40 70L160 22L280 70Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M55 70v66m42-66v66m42-66v66m42-66v66m42-66v66M32 136h256" stroke="currentColor" stroke-width="2.2"/><path d="M24 146h272" stroke="var(--gold)" stroke-width="1.6"/>',
    gothic:'<path d="M40 142V72l28-36 28 36v70m28 0V52l36-26 36 26v90m28 0V68l22-28 22 28v74M24 142h272" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M148 92c0-18 24-18 24 0v50h-24z" fill="none" stroke="var(--gold)" stroke-width="1.4"/>',
    skyline:'<path d="M35 144V84h34v60m14 0V46h40v98m16 0V28l24-12 24 12v116m16 0V64h38v80m14 0V92h30v52M20 144h280" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M145 58h36M145 78h36M145 98h36" stroke="var(--gold)" stroke-width="1.2"/>',
    manuscript:'<rect x="64" y="20" width="192" height="126" rx="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M90 50h140M90 70h118M90 90h132M90 110h90" stroke="currentColor" stroke-width="1.4"/><circle cx="218" cy="116" r="14" fill="none" stroke="var(--gold)" stroke-width="2"/>',
    medieval:'<path d="M56 144V62h24v20h24V62h24v82m64 0V52c0-20 40-20 40 0v92M24 144h272" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M158 144v-36a14 14 0 0128 0v36" stroke="var(--gold)" stroke-width="1.5"/>'
  };
  return `<svg viewBox="0 0 320 164" class="w-full h-full text-oxford/70 bg-paper"><rect width="320" height="164" fill="var(--paper)"/><g opacity=".12"><path d="M0 16h320M0 32h320M0 48h320M0 148h320" stroke="var(--hairline)"/></g>${m[motif]||m.courthouse}</svg>`;
};

export const renderPlateInner = (pl, mode) => (mode === 'engraving' || !pl.url)
  ? renderEngraving(pl.motif)
  : `<img src="${pl.url}" alt="${escHtml(pl.title)}" loading="lazy" class="${pl.fit||'object-cover'}" onerror="this.outerHTML=window.__lexEng('${pl.motif}')" />`;

window.__lexEng = renderEngraving;

export const renderPlateHTML = (pl, cls = 'h-36 rounded-lg') => `
  <div class="lex-plate ${cls}" data-plid="${pl.id}">
    <div class="w-full h-full">${renderPlateInner(pl, appState.visualMode)}</div>
    <span class="lex-plate-tag absolute bottom-2 left-2 px-2 py-0.5 rounded font-mono text-[9px] uppercase tracking-wider">${escHtml(pl.tag)}</span>
    <span class="lex-plate-zoom absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center font-mono text-[10px]">+</span>
  </div>`;

export const openLightbox = (pl) => {
  if (!pl) return; appState.lbCurrent = pl; appState.lbMode = appState.visualMode;
  setHTML('lb-img-wrap', renderPlateInner(pl, appState.lbMode));
  setText('lb-tag', pl.tag); setText('lb-title', pl.title); setText('lb-cap', pl.cap); setText('lb-cred', pl.cred);
  $('lex-lightbox')?.classList.remove('hidden');
};

export const wirePlates = (root = document) => $$('.lex-plate', root).forEach(el => {
  if (el.dataset.w) return; el.dataset.w = '1';
  el.addEventListener('click', (e) => { e.stopPropagation(); openLightbox(MEDIA_PLATES.find(x => x.id === el.dataset.plid)); });
});
