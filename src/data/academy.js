import { DOCUMENT_ENQUIRIES, APPLICATIONS } from "./academy-enquiries.js";
import { MOOC_COURSES } from './academy-moocs.js';
import { CULTURE_COURSES } from './academy-culture.js';
import { WORLD_COURSES } from './academy-world.js';
import { COMMERCIAL_COURSES } from './academy-commercial.js';
import { ACADEMY_SOURCES } from './academy-sources.js';
export { ACADEMY_SOURCES };
export const ACADEMY_MOOCS=MOOC_COURSES;
export const ACADEMY_CULTURE=[...CULTURE_COURSES,...WORLD_COURSES];
export const ACADEMY_COMMERCIAL=COMMERCIAL_COURSES;
export const COURSES=[...ACADEMY_MOOCS,...ACADEMY_CULTURE,...ACADEMY_COMMERCIAL];
for(const c of COURSES){
 const doc=DOCUMENT_ENQUIRIES[c.id];
 if(doc){const l=c.chapters[doc.chapter];l.enquiry=doc;if(!l.sources.includes(doc.source))l.sources.push(doc.source);}
 const application=APPLICATIONS[c.id];
 if(application){const [i,prompt,model]=application;c.chapters[i].practice={prompt,model};}
}
export const courseById=id=>COURSES.find(c=>c.id===id);
export const courseKind=c=>ACADEMY_MOOCS.includes(c)?'mooc':ACADEMY_COMMERCIAL.includes(c)?'commercial':'culture';
export const searchKey=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const matchesCourse=(c,q)=>searchKey([c.title,c.region,c.period,c.intro,...c.chapters.flatMap(l=>[l.title,...l.terms.flatMap(t=>[t.en,t.fr]),...l.paragraphs])].join(' ')).includes(searchKey(q));
export const duration=c=>Math.ceil(c.chapters.flatMap(l=>[...l.paragraphs,l.enquiry?.description||""]).join(' ').split(/\s+/).length/125)+c.chapters.length*3+5;
export const TIMELINE_DETAILS={
 '1066':['1066','La conquête normande','La conquête modifie le pouvoir politique et les langues administratives. Le français juridique s’installe progressivement ; le vocabulaire anglais conserve ces couches historiques.','norman','art1'],
 '1154':['1154–1189','Les réformes d’Henri II','Les juridictions royales et les procédures communes se développent sous Henri II. La common law est un processus historique, non un code promulgué en une année.','henry','common-law'],
 '1215':['1215','Magna Carta','La charte obtenue du roi Jean protège d’abord certains intérêts précis ; ses rééditions et interprétations ultérieures lui donnent une portée symbolique plus large.','magna','art7'],
 '1348':['XIVe siècle','Les Inns of Court','Des communautés londoniennes de formation et de pratique juridique deviennent des institutions professionnelles. La date d’origine exacte n’est pas fixée à 1348.','inns','art1'],
 '1628':['1628','Petition of Right','Le Parlement conteste notamment les prélèvements sans consentement parlementaire et les emprisonnements arbitraires.','petright','art7'],
 '1679':['1679','Habeas Corpus Act','La loi renforce des procédures permettant de contester une détention ; le recours existait déjà.','habeas','art7'],
 '1689':['1689','Bill of Rights','Le texte limite certains pouvoirs de la Couronne et protège les prérogatives parlementaires.','ukconstitution','const-law'],
 '1787':['1787','Constitution des États-Unis','La Convention de Philadelphie adopte un texte constitutionnel fédéral, dont la ratification et l’entrée en vigueur suivent.','constitution2','const-law'],
 '1803':['1803','Marbury v. Madison','La Cour suprême articule le contrôle juridictionnel de la constitutionnalité d’une loi fédérale.','marbury','const-law'],
 '1897':['1896 · publié en 1897','Salomon v Salomon','La Chambre des lords confirme la personnalité juridique distincte de la société. La date de décision et l’année du recueil diffèrent.','salomoncase','art5'],
 '1929':['1929','Le krach de Wall Street','La crise s’inscrit dans le contexte conduisant aux réformes fédérales de 1933 et 1934 et à la création de la SEC.','sec','art3'],
 '1932':['1932','Donoghue v Stevenson','La décision de la Chambre des lords développe la notion de devoir de diligence en matière de négligence.','donoghue','art2'],
 '1958':['1958','Convention de New York','Le traité organise la reconnaissance et l’exécution des sentences arbitrales étrangères, sous conditions.','nyc','art8'],
 '2009':['2009','UK Supreme Court','La nouvelle Cour suprême du Royaume-Uni reprend les fonctions juridictionnelles des Law Lords.','uksc','common-law']
};
