import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tabMarkerGeometry} from '../src/services/mobile-layout.js';

test('le marqueur utilise exclusivement les pixels CSS locaux, y compris au zoom mobile',()=>{
 const geometry={left:0,top:0,width:168,height:48,trackWidth:342,trackHeight:100};
 assert.deepEqual(tabMarkerGeometry(geometry),{x:6,y:46,width:156});
 // A forced viewport scales the visible rectangle, not the offset dimensions.
 const zoom=980/390;
 const marker=tabMarkerGeometry(geometry);
 assert.ok((marker.x+marker.width)*zoom<=geometry.trackWidth*zoom);
 assert.ok((marker.y+2)*zoom<=geometry.trackHeight*zoom);
});
test('le marqueur suit un onglet placé sur la deuxième ligne',()=>{
 assert.deepEqual(tabMarkerGeometry({left:0,top:52,width:342,height:48,trackWidth:342,trackHeight:100}),{x:6,y:98,width:330});
});
test('un onglet au bord de la piste ne produit aucun débordement horizontal',()=>{
 assert.deepEqual(tabMarkerGeometry({left:178,top:0,width:184,height:48,trackWidth:342,trackHeight:48}),{x:184,y:46,width:158});
});
test('une piste ou un onglet masqué ne produit pas de marqueur',()=>{
 const d={left:0,top:0,width:0,height:0,trackWidth:342,trackHeight:100};
 assert.equal(tabMarkerGeometry(d),null);
 assert.equal(tabMarkerGeometry({...d,width:342,height:48,trackWidth:0}),null);
 assert.equal(tabMarkerGeometry({...d,width:342,height:48,left:400}),null);
});
