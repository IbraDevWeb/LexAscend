// Distinguish an actual saved local copy from an acknowledged cloud write.
// Private adaptive/assessment data remains local as before.
let local='idle', cloud='idle', at='';
export function syncStatusText(local,cloud,at=''){
  const time=at?' · '+at:'';
  if(cloud==='offline')return (local==='saved'?'Local enregistré':local==='error'?'Échec de la sauvegarde locale':'Sauvegarde locale non confirmée')+' · cloud hors connexion';
  if(cloud==='pending')return (local==='saved'?'Local enregistré · ':'')+'Synchronisation…';
  if(cloud==='synced')return (local==='saved'?'Cloud + Local':'Cloud synchronisé'+(local==='error'?' · échec local':''))+time;
  if(cloud==='error')return (local==='saved'?'Local enregistré':'Sauvegarde locale non confirmée')+' · cloud indisponible';
  if(local==='error')return 'Échec de la sauvegarde locale';
  return local==='saved'?'Local'+time:'Sauvegarde locale active';
}
function render(){
  const text=syncStatusText(local,cloud,at),state=cloud==='pending'?'pending':local==='error'||cloud==='error'?'error':cloud==='synced'||local==='saved'?'saved':'idle';
  for(const el of (typeof document==='undefined'?[]:document.querySelectorAll('[data-lex-sync]'))){
    el.dataset.state=state;
    if(el.textContent!==text)el.textContent=text;
    el.setAttribute('aria-busy',String(cloud==='pending'));
  }
}
const time=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
export function recordLocalSave(ok){local=ok?'saved':'error';if(ok)at=time();render();}
export function setCloudSyncStatus(status){cloud=status;if(status==='synced')at=time();render();}
