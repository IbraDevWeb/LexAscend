import {isOffline} from './connectivity.js';

// Only the controlling worker can attest to the release actually in use.
// Neither a registration nor navigator.onLine proves that a cache is complete.
export function offlineCommand(type,{onProgress=()=>{},timeout=12000}={}){
  const worker=typeof navigator!=='undefined'&&navigator.serviceWorker?.controller;
  if(!worker)return Promise.reject(Error('L’application n’est pas encore contrôlée par le Service Worker.'));
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    let timer;
    function finish(fn,value){clearTimeout(timer);channel.port1.close();fn(value);}
    const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>finish(reject,Error('Vérification indisponible. Réessayez ou actualisez la page.')),timeout);};
    channel.port1.onmessage=({data})=>{
      if(data?.type==='progress'){arm();onProgress(data);return;}
      if(data?.type==='error')return finish(reject,Error(data.message));
      if(data?.type==='result')finish(resolve,data);
    };
    arm();
    try{worker.postMessage({type},[channel.port2]);}catch(error){finish(reject,error);}
  });
}
export const inspectOfflineApp=()=>offlineCommand('LEX_OFFLINE_STATUS');
export function repairOfflineApp(onProgress){
  if(isOffline())return Promise.reject(Error('Reconnectez-vous pour récupérer les ressources manquantes.'));
  return offlineCommand('LEX_OFFLINE_REPAIR',{onProgress,timeout:90000});
}
