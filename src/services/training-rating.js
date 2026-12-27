export const isScore=(value,max=100)=>Number.isInteger(value)&&value>=0&&value<=max;
export const isFeedback=value=>typeof value==='string'&&value.trim().length>0;
export function isTrainingRating(value,keys,max){
  return !!value&&isScore(value.total)&&isFeedback(value.feedback)&&keys.every(k=>isScore(value[k],max))&&value.total===keys.reduce((sum,k)=>sum+value[k],0);
}
