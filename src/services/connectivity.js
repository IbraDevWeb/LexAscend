// navigator.onLine is an OS hint, not proof of Internet connectivity.
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
export function requireNetwork(activity='Cette activité'){
  if(isOffline())throw Error(activity+' nécessite Internet. Les cours et exercices locaux restent accessibles.');
}
