import {VIEWS} from '../config/settings.js';

// URL and programmatic navigation use exactly the same allowlist. Inherited
// object keys (constructor, __proto__, etc.) are not routes.
export const isView = value => typeof value==='string' && Object.hasOwn(VIEWS,value);
export function readRoute(search){
 const params=new URLSearchParams(search);
 const view=isView(params.get('view'))?params.get('view'):'dashboard';
 return {view,documentId:view==='library'?params.get('doc'):null};
}
