import {selectSettingsTab} from './profile.js';
import {isOffline} from '../services/connectivity.js';
import {inspectOfflineApp,repairOfflineApp} from '../services/offline.js';
import {offlineStorageInfo,requestOfflinePersistence} from '../services/studio-offline.js';
import {$,on,setText} from '../utils/dom.js';

let result=null,busy=false,sequence=0;
const size=n=>Number.isFinite(n)?(n/1e6).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Mo':'—';
function render(){
  const offline=isOffline(),root=$('offline-app');
  if(!root)return;
  $('lex-offline-notice').hidden=!offline;
  root.dataset.state=result?.ready?'ready':busy?'active':result?'partial':'pending';
  setText('offline-app-network',offline?'Réseau hors connexion':'Réseau signalé disponible');
  $('offline-app-check').disabled=busy;
  $('offline-app-repair').disabled=busy||offline||result?.ready===true;
  $('offline-app-progress').value=result?.count||0;
  $('offline-app-progress').max=Math.max(1,result?.total||0);
  if(result){
    setText('offline-app-status',result.ready?'Cours et application prêts hors ligne':'Préparation incomplète');
    setText('offline-app-count',result.count+'/'+result.total+' ressources présentes · '+size(result.bytes)+' / '+size(result.expectedBytes));
    setText('pwa-status',result.ready?'Application vérifiée — ressources locales disponibles.':'Cache incomplet — réparez-le avant de partir.');
  }
}
async function storageSummary(){
  const s=await offlineStorageInfo();
  setText('offline-app-storage',[
    Number.isFinite(s.usage)?size(s.usage)+' utilisés par le site':null,
    Number.isFinite(s.quota)&&Number.isFinite(s.usage)?'env. '+size(Math.max(0,s.quota-s.usage))+' disponibles':null,
    s.persisted?'Stockage persistant accordé':'Le navigateur peut libérer son stockage.'
  ].filter(Boolean).join(' · '));
  $('offline-app-persist').disabled=!!s.persisted||!navigator.storage?.persist;
}
export async function refreshOfflineApp(){
  if(busy)return;
  const id=++sequence;
  render();setText('offline-app-status','Vérification des ressources locales…');
  try{
    const value=await inspectOfflineApp();
    if(id!==sequence||busy)return;
    result=value;setText('offline-app-message','');render();
  }catch(error){
    if(id!==sequence||busy)return;
    result=null;render();
    setText('offline-app-status','Disponibilité non vérifiée');
    setText('offline-app-count','Ouvrez une première fois l’application en ligne ; actualisez après son installation.');
    setText('pwa-status',error.message);
  }
  await storageSummary();
}
export function bindOfflineApp(){
  const root=$('offline-app');if(!root||root.dataset.bound)return;
  root.dataset.bound='1';render();
  on('offline-app-check','click',refreshOfflineApp);
  on('offline-app-repair','click',async()=>{
    if(busy||isOffline())return;
    busy=true;sequence++;render();
    setText('offline-app-message','Récupération des fichiers manquants…');
    try{
      result=await repairOfflineApp(p=>{
        $('offline-app-progress').max=Math.max(1,p.total);
        $('offline-app-progress').value=p.count;
        setText('offline-app-message',p.count+'/'+p.total+' ressources vérifiées.');
      });
      setText('offline-app-message',result.ready?'Préparation terminée. Vos packs audio et votre progression sont conservés.':'Certaines ressources restent manquantes. Vérifiez la connexion et réessayez après actualisation.');
    }catch(error){setText('offline-app-message',error.message);}
    finally{busy=false;render();await storageSummary();}
  });
  on('offline-app-persist','click',async()=>{
    const ok=await requestOfflinePersistence();
    setText('offline-app-message',ok?'Stockage persistant accordé par le navigateur.':'Stockage persistant non accordé. Conservez une sauvegarde JSON et vérifiez les téléchargements.');
    await storageSummary();
  });
  on('offline-app-backup','click',()=>$('btn-export-json')?.click());
  on('offline-app-audio','click',()=>$('offline-studio-title')?.scrollIntoView({block:'start'}));
  on('lex-offline-open','click',()=>{$('btn-open-profile')?.click();selectSettingsTab('audio',{focus:true});root.scrollIntoView({block:'start',behavior:'instant'});});
  for(const event of ['offline','online'])window.addEventListener(event,()=>{
    render();
    if(!$('modal-profile')?.classList.contains('hidden'))refreshOfflineApp();
  });
  navigator.serviceWorker?.addEventListener('controllerchange',()=>refreshOfflineApp());
}
