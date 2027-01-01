import {isOffline} from '../services/connectivity.js';
import {readAudioPreferences,saveAudioPreferences} from '../services/kokoro-policy.js';
import {STUDIO_VOICES} from '../services/kokoro-library-policy.js';
import {VOICE_INFO,OFFLINE_EXPECTED} from '../services/studio-offline-policy.js';
import {inspectOfflineVoice,downloadOfflineVoice,deleteOfflineVoice,offlineSupported,offlineStorageInfo,requestOfflinePersistence} from '../services/studio-offline.js';
import {$,escHtml,on,setText} from '../utils/dom.js';
import {toast} from '../utils/feedback.js';

const states=new Map(),progress=new Map();
let busy=null,refreshId=0,confirmDelete=null;
const size=n=>Number.isFinite(n)?n>=1e6?(n/1e6).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Mo':Math.ceil(n/1000)+' ko':'—';
const disabled=value=>value?'disabled':'';
function row(voice){
 const info=VOICE_INFO[voice],state=states.get(voice),p=progress.get(voice);
 let title='Vérification…',detail='Catalogue de '+OFFLINE_EXPECTED.segments+' segments',status='pending',button='Télécharger',mayDownload=false;
 let value=0,total=1;
 if(state?.error){title=state.error;detail='';status='pending';}
 else if(state){
  const plan=state.plan;
  mayDownload=!!plan?.banks?.length;
  if(plan){total=Math.max(1,state.total);value=state.done;}
  else if(state.installedReady){total=1;value=1;}
  if(state.installedComplete){
   title='Prêt hors ligne';status='ready';detail=OFFLINE_EXPECTED.segments+' segments · '+size(state.storedBytes)+' conservés';
   button=state.ready?'Déjà téléchargé':'Mettre à jour';mayDownload=mayDownload&&!state.ready;
  }else if(state.installedReady&&state.ready){
   title='Pack partiel prêt';status='partial';detail=state.installedSegments+'/'+OFFLINE_EXPECTED.segments+' segments · '+size(state.storedBytes);
   button='Extraits disponibles téléchargés';mayDownload=false;
  }else if(plan){
   title=plan.complete?'Bibliothèque complète disponible':'Génération en cours · pack partiel';
   status=state.done?'partial':'pending';detail=plan.segments+'/'+plan.expected+' segments disponibles · env. '+size(plan.minBytes);
   if(state.done){button=state.done===state.total?'Finaliser':'Reprendre';detail+=' · '+size(state.bytes)+' enregistrés';}
   else if(!plan.complete)button='Télécharger le pack partiel';
   if(state.installedReady)button='Mettre à jour';
  }else{title='Catalogue non disponible';detail='Connectez-vous pour vérifier les fichiers.';}
 }
 if(p){value=p.done;total=Math.max(1,p.total);title=p.phase==='ready'?(p.complete?'Prêt hors ligne':'Pack partiel prêt'):'Téléchargement…';status=p.phase==='ready'?(p.complete?'ready':'partial'):'active';detail=p.done+'/'+p.total+' banques · '+size(p.bytes)+' / env. '+size(p.expectedBytes);button='En cours…';}
 const canDelete=!!state?.storedBytes&&!busy;
 const region=voice==='bf_emma'?'GB':'US',prefs=readAudioPreferences(),canUse=state?.installedReady&&!busy&&(prefs.engine!=='kokoro'||prefs[region]!==voice);
 return `<article class="offline-studio-voice" data-offline-voice="${voice}">
   <div class="offline-studio-voice-main"><div class="offline-studio-glyph"><span class="px-icon" data-pixel="headphones" aria-hidden="true"></span></div>
   <div class="offline-studio-voice-text"><h5>${info.title}</h5><p>${info.speaker}</p></div><span class="offline-studio-indicator" data-state="${status}" aria-hidden="true"></span></div>
   <div class="offline-studio-state"><strong data-pack-status>${escHtml(title)}</strong><small>${escHtml(detail)}</small></div>
   <progress class="offline-studio-meter" value="${value}" max="${total}" aria-label="Banques audio ${info.speaker} vérifiées"></progress>
   <div class="offline-studio-row-actions"><button type="button" class="offline-studio-secondary" data-offline-download="${voice}" ${disabled(!!busy||!mayDownload||isOffline())}>${escHtml(button)}</button>
   ${canUse?`<button type="button" class="offline-studio-link" data-offline-use="${voice}">Utiliser cette voix</button>`:''}
   ${canDelete?`<button type="button" class="offline-studio-link offline-studio-remove" data-offline-delete="${voice}">${confirmDelete===voice?'Confirmer la suppression':'Supprimer'}</button>`:''}</div>
 </article>`;
}
function render(){
 const root=$('offline-studio-voices');if(!root)return;
 const supported=offlineSupported();
 if(!supported){root.innerHTML='<p class="text-muted">Le stockage hors ligne nécessite un navigateur récent et une connexion HTTPS ou localhost.</p>';}
 else root.innerHTML=STUDIO_VOICES.map(row).join('');
 const all=$('offline-studio-all'),stop=$('offline-studio-stop'),refresh=$('offline-studio-refresh');
 if(all)all.disabled=!supported||isOffline()||!!busy||!STUDIO_VOICES.every(v=>states.get(v)?.plan?.banks.length||states.get(v)?.installedReady)||STUDIO_VOICES.every(v=>states.get(v)?.ready);
 if(stop){stop.classList.toggle('hidden',!busy);stop.disabled=!!busy?.signal.aborted;}
 if(refresh)refresh.disabled=!!busy;
}
async function storageSummary(){
 const s=await offlineStorageInfo();
 const used=[...states.values()].reduce((n,v)=>n+(v.storedBytes||0),0);
 const parts=[size(used)+' de packs audio enregistrés'];
 if(Number.isFinite(s.quota)&&Number.isFinite(s.usage))parts.push('env. '+size(Math.max(0,s.quota-s.usage))+' disponibles');
 if(s.persisted)parts.push('stockage persistant accordé');
 else parts.push('le navigateur peut libérer son stockage');
 setText('offline-studio-storage',parts.join(' · '));
}
export async function refreshOfflineStudio({quiet=false}={}){
 if(busy)return;const id=++refreshId;confirmDelete=null;
 if(!quiet){setText('offline-studio-progress','Vérification de la bibliothèque…');render();}
 if(!offlineSupported()){render();setText('offline-studio-progress','Téléchargement hors ligne indisponible sur cet appareil.');return;}
 await Promise.all(STUDIO_VOICES.map(async voice=>{
  let value;try{value=await inspectOfflineVoice(voice,{refresh:!isOffline()});}catch(e){value={voice,error:e.message};}
  if(id===refreshId&&!busy){states.set(voice,value);render();}
 }));
 if(id===refreshId&&!busy){if(!quiet)setText('offline-studio-progress','');await storageSummary();}
}
async function download(voices){
 if(busy||!offlineSupported()||isOffline())return;
 // Request persistent storage directly in the user's click handler; a refusal
 // does not prevent normal downloads.
 const persistence=requestOfflinePersistence();
 const ctl=new AbortController();busy=ctl;refreshId++;confirmDelete=null;progress.clear();render();
 let finished=[],failure=null;
 try{
  for(const voice of voices){
   if(ctl.signal.aborted)throw new DOMException('Téléchargement interrompu','AbortError');
   if(states.get(voice)?.ready)continue;
   setText('offline-studio-progress',`Préparation · ${VOICE_INFO[voice].speaker}…`);
   const result=await downloadOfflineVoice(voice,{signal:ctl.signal,onProgress:p=>{
    progress.set(voice,p);render();setText('offline-studio-progress',`${VOICE_INFO[voice].speaker} · ${p.done}/${p.total} banques vérifiées`);
   }});
   finished.push(result);
  }
  await persistence;
 }catch(e){failure=e;}
 finally{busy=null;progress.clear();await refreshOfflineStudio({quiet:true});}
 if(failure){
  const message=ctl.signal.aborted||failure.name==='AbortError'?'Téléchargement interrompu. Les banques déjà vérifiées sont conservées ; vous pourrez reprendre.':failure.message;
  setText('offline-studio-progress',message);toast(message,ctl.signal.aborted?'info':'err');
 }else{
  const ready=finished.length&&finished.every(x=>x.complete);
  const message=ready?'Bibliothèque sélectionnée prête hors ligne.':'Extraits disponibles enregistrés. Le studio complet sera téléchargeable après sa publication.';
  setText('offline-studio-progress',message);toast(message,'ok');
 }
}
export function bindOfflineStudio(){
 const root=$('offline-studio-voices');if(!root||root.dataset.bound)return;root.dataset.bound='1';
 on(root,'click',async e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const voice=b.dataset.offlineDownload||b.dataset.offlineDelete||b.dataset.offlineUse;
  if(!STUDIO_VOICES.includes(voice))return;
  if(b.dataset.offlineDownload){download([voice]);return;}
  if(b.dataset.offlineUse){
   const region=voice==='bf_emma'?'GB':'US',prefs={...readAudioPreferences(),engine:'kokoro',[region]:voice};
   if(!saveAudioPreferences(prefs)){setText('offline-studio-progress','Impossible de sauvegarder le choix de voix.');return;}
   if($('prof-audio-engine'))$('prof-audio-engine').value='kokoro';
   if($('prof-kokoro-'+region.toLowerCase()))$('prof-kokoro-'+region.toLowerCase()).value=voice;
   setText('offline-studio-progress',VOICE_INFO[voice].speaker+' activée. L’accent global est inchangé.');render();return;
  }
  if(confirmDelete!==voice){confirmDelete=voice;render();return;}
  confirmDelete=null;
  try{await deleteOfflineVoice(voice);states.delete(voice);await refreshOfflineStudio({quiet:true});setText('offline-studio-progress','Pack supprimé. Les autres voix et votre progression sont conservées.');}
  catch(e){setText('offline-studio-progress',e.message);toast(e.message,'err');}
 });
 on('offline-studio-refresh','click',()=>refreshOfflineStudio());
 on('offline-studio-all','click',()=>download(STUDIO_VOICES));
 on('offline-studio-stop','click',()=>{busy?.abort();setText('offline-studio-progress','Interruption…');render();});
 for(const event of ['offline','online'])window.addEventListener(event,()=>{render();if(!$('modal-profile')?.classList.contains('hidden'))refreshOfflineStudio({quiet:true});});
 render();
}
