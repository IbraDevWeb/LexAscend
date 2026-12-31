// Navigation is a presentation layer: the stable view IDs remain the routes,
// content keys and destinations used by the rest of the application.
const module = (view, label, icon) => ({view, label, icon});
export const SPACES = [
  {id:'home', label:'Accueil', icon:'home', modules:[
    module('dashboard','Accueil','home'), module('coach','Mon parcours','path')
  ]},
  {id:'learn', label:'Apprendre', icon:'english', modules:[
    module('english','Anglais général · A2–C1','english'), module('foundations','Socle A2 → B1','steps')
  ]},
  {id:'practice', label:'Pratiquer', icon:'pencil', modules:[
    module('exercises','Entraînement','pencil'), module('conversation','Laboratoire oral','mic'),
    module('dictation','Dictées audio','headphones'), module('simulations','Dossiers immersifs','briefcase')
  ]},
  {id:'review', label:'Réviser', icon:'cards', modules:[
    module('flashcards','Fiches de vocabulaire','cards'), module('errors','Carnet d’erreurs','errors'),
    module('reference','Mémento & modèles','reference')
  ]},
  {id:'academy', label:'Académie', icon:'court', modules:[
    module('moocs','MOOCs · Droit comparé','book'), module('culture','Culture & Histoire','court'),
    module('watch','Veille anglophone','news'), module('library','Bibliothèque documentaire','folder')
  ]},
  {id:'progress', label:'Progression', icon:'progress', modules:[
    module('pedagogy','Bilan & progrès','progress'), module('rewards','Carrière & récompenses','medal'),
    module('leaderboard','Classement & Duo','trophy')
  ]}
];
export const QUICK_SPACES = SPACES.slice(0,4);
export const MORE_SPACES = SPACES.slice(4);
export const spaceForView = view => SPACES.find(space => space.modules.some(m => m.view === view));
export const moduleForView = view => spaceForView(view)?.modules.find(m => m.view === view);
