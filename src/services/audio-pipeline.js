// A bounded one-segment lookahead: start listening as soon as the first clip
// is ready and prepare the following clip while the current one is playing.
export const audioAbort=()=>new DOMException('Lecture arrêtée','AbortError');
export async function playSegments(chunks,{fetchSegment,playSegment,signal,onBuffering=()=>{}}){
 if(!chunks.length)return false;
 const ctl=new AbortController(),cancel=()=>ctl.abort();if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
 const check=()=>{if(ctl.signal.aborted)throw audioAbort();};
 // Convert rejection to a value immediately: a prefetched failure must not
 // become an unhandled rejection while the previous clip is still playing.
 const prepare=i=>Promise.resolve().then(()=>{check();return fetchSegment(chunks[i],ctl.signal,i);}).then(value=>({value}),error=>({error}));
 try{
  let next=prepare(0);
  for(let i=0;i<chunks.length;i++){
   check();onBuffering(i,chunks.length);const prepared=await next;check();if(prepared.error)throw prepared.error;
   const played=playSegment(prepared.value,ctl.signal,i,chunks.length);
   next=i+1<chunks.length?prepare(i+1):null;
   if(!await played){check();throw Error('Lecture audio interrompue. Réessayez.');}
  }
  check();return true;
 }finally{ctl.abort();signal?.removeEventListener('abort',cancel);}
}
