// Stable editorial lesson IDs are derived from course ID and the chapter's position.
// Questions store the correct proposition independently of presentation order.
export const chapter=(title,text,detail,terms,sources,questions,practice)=>({
 title, paragraphs:text.trim().split(/\n\s*\n/), detail, terms:terms.map(([en,fr])=>({en,fr})),sources,
 questions:questions.map(([prompt,answer,distractor1,distractor2,explanation])=>({prompt,answer,options:[answer,distractor1,distractor2],explanation})),
 practice:practice?{prompt:practice[0],model:practice[1]}:null
});
export const course=(id,title,region,period,cover,intro,chapters,sequence,capstone)=>({id,title,region,period,cover,intro,chapters,sequence,capstone:{prompt:capstone[0],model:capstone[1]}});
