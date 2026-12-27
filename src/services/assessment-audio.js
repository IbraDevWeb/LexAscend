// WAV conversion keeps the API payload predictable. It checks duration and
// rejects obvious silence, but cannot establish whether the audio is authentic.
export async function prepareClip(blob, minSeconds, maxSeconds) {
  if(!blob?.size || blob.size>20*1024*1024)throw new Error('Fichier vide ou supérieur à 20 Mo.');
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context||!window.OfflineAudioContext)throw new Error('Décodage audio non disponible sur ce navigateur.');
  const ctx=new Context();
  let decoded;
  try {decoded=await ctx.decodeAudioData(await blob.arrayBuffer());}
  finally {await ctx.close().catch(()=>{});}
  if(decoded.duration<minSeconds||decoded.duration>maxSeconds)throw new Error(`Durée attendue : ${minSeconds} à ${maxSeconds} secondes.`);
  const offline=new OfflineAudioContext(1,Math.ceil(decoded.duration*16000),16000);
  const source=offline.createBufferSource(); source.buffer=decoded; source.connect(offline.destination); source.start();
  const samples=(await offline.startRendering()).getChannelData(0);
  let squares=0,active=0;for(const x of samples){squares+=x*x;if(Math.abs(x)>0.008)active++;}
  if(Math.sqrt(squares/samples.length)<0.003||active/samples.length<0.015)throw new Error('Audio trop faible ou silencieux : réessayez.');
  const bytes=new Uint8Array(44+samples.length*2),view=new DataView(bytes.buffer);
  const ascii=(offset,str)=>{for(let i=0;i<str.length;i++)bytes[offset+i]=str.charCodeAt(i);};
  ascii(0,'RIFF');view.setUint32(4,bytes.length-8,true);ascii(8,'WAVE');ascii(12,'fmt ');view.setUint32(16,16,true);
  view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,16000,true);view.setUint32(28,32000,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);ascii(36,'data');view.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++){const x=Math.max(-1,Math.min(1,samples[i]));view.setInt16(44+2*i,Math.round(x*(x<0?32768:32767)),true);}
  let binary='';for(let i=0;i<bytes.length;i+=16000)binary+=String.fromCharCode(...bytes.subarray(i,i+16000));
  return {duration:decoded.duration,base64:btoa(binary),blob:new Blob([bytes],{type:'audio/wav'})};
}
