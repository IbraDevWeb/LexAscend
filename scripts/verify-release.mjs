import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const dist=resolve('dist'),root=resolve('.');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function walk(dir){
 const output=[];
 for(const item of await readdir(dir,{withFileTypes:true})){
  const path=resolve(dir,item.name);
  if(item.isDirectory())output.push(...await walk(path));else if(item.isFile())output.push(path);else throw Error('Ressource spéciale inattendue : '+path);
 }
 return output;
}
const entries=(await walk(dist)).map(path=>relative(dist,path).split(sep).join('/')).sort();
const worker=await readFile(resolve(dist,'sw.js'),'utf8');
const precache=JSON.parse(worker.match(/const PRE_CACHE = (\[.*?\]);/)?.[1]||'null');
const integrity=JSON.parse(worker.match(/const INTEGRITY = (\[.*?\]);/)?.[1]||'null');
assert.ok(Array.isArray(precache)&&Array.isArray(integrity)&&integrity.length>0,'Manifeste PWA compilé absent');
assert.match(worker,/const BUILD_ID = '[a-f0-9]{16}';/);
assert.ok(!worker.includes('__LEXASCEND_BUILD_ID__'),'Service worker non compilé');
const expected=entries.filter(p=>p!=='sw.js'&&p!=='.nojekyll'&&p!=='watch.json'&&!p.startsWith('media/kokoro-library/')).map(p=>'./'+p);
assert.deepEqual([...precache].sort(),expected,'Liste de précache incomplète ou périmée');
assert.deepEqual(integrity.map(e=>e.path).sort(),expected,'Manifeste d’intégrité incomplet ou dupliqué');
let shellBytes=0;
for(const item of integrity){
 assert.match(item.sha,/^[a-f0-9]{64}$/);
 const bytes=await readFile(resolve(dist,item.path));
 assert.equal(bytes.length,item.bytes,'Taille erronée : '+item.path);
 assert.equal(hash(bytes),item.sha,'Empreinte erronée : '+item.path);
 shellBytes+=bytes.length;
}
const html=await readFile(resolve(dist,'index.html'),'utf8');
const paths=[...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m=>m[1]);
assert.ok(paths.some(p=>p.endsWith('.js'))&&paths.some(p=>p.endsWith('.css')),'Entrées JavaScript/CSS absentes');
for(const asset of paths)assert.ok(precache.includes(asset),'Entrée HTML absente du cache : '+asset);
for(const folder of ['assets','licenses','media']){
 const published=(await walk(resolve(root,folder))).map(path=>relative(root,path).split(sep).join('/')).sort();
 assert.deepEqual(published,entries.filter(p=>p.startsWith(folder+'/')),'Fichiers obsolètes ou manquants dans '+folder);
}
for(const path of entries){
 const target=resolve(root,path);
 const [a,b]=await Promise.all([stat(resolve(dist,path)),stat(target)]);
 assert.equal(a.size,b.size,'Publication désynchronisée : '+path);
 const [built,published]=await Promise.all([readFile(resolve(dist,path)),readFile(target)]);
 assert.ok(built.equals(published),'Publication désynchronisée : '+path);
}
console.log('Publication vérifiée : '+entries.length+' fichiers identiques, '+integrity.length+' ressources hors ligne, '+shellBytes+' octets.');
