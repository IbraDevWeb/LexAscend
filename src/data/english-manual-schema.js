import {L,R,Q} from './english-schema.js';
import {D} from './english-manual.js';
// The additional chapters now offer pre-rendered audio for rule examples.
// Keep stable progress IDs and all written exercises unchanged.
export function N(id,kind,title,goal,intro,rules,patterns,trap,questions,writing,examples,method,table=null){
 const lesson=L(id,kind,title,goal,rules.map(args=>R(...args)),patterns,trap,questions.map(args=>Q(...args)),writing);
 return {...lesson,audio:true,reading:D(intro,[],examples,method),referenceTable:table};
}
