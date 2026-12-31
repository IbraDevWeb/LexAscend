import {L,R,Q} from './english-schema.js';
import {D} from './english-manual.js';
// New written-only chapters keep their stable progress IDs. Audio-enabled
// legacy text stays exactly the same, preserving the published offline packs.
export function N(id,kind,title,goal,intro,rules,patterns,trap,questions,writing,examples,method,table=null){
 const lesson=L(id,kind,title,goal,rules.map(args=>R(...args)),patterns,trap,questions.map(args=>Q(...args)),writing);
 return {...lesson,audio:false,reading:D(intro,[],examples,method),referenceTable:table};
}
