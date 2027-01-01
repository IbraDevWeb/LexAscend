import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';

const dist = resolve('dist');
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = await Promise.all(entries.map(e =>
    e.isDirectory() ? walk(resolve(dir, e.name)) : [resolve(dir, e.name)]));
  return result.flat();
}
const workerPath = resolve(dist, 'sw.js');
const files = (await walk(dist)).filter(f => f !== workerPath).sort();
const hash = createHash('sha256');
const manifest = [];
for (const f of files) {
  const path = relative(dist, f).split(sep).join('/');
  // Mutable news and downloadable audio banks are maintained independently.
  if (path === '.nojekyll' || path === 'watch.json' || path.startsWith('media/kokoro-library/')) continue;
  const bytes = await readFile(f);
  hash.update(path);
  hash.update(bytes);
  manifest.push({path:'./'+path,bytes:bytes.length,sha:createHash('sha256').update(bytes).digest('hex')});
}
const worker = await readFile(workerPath, 'utf8');
hash.update(worker);
const assets = manifest.map(a=>a.path);
if (!assets.includes('./index.html')) throw new Error('Production shell missing');
if (!worker.includes('__LEXASCEND_BUILD_ID__')) throw new Error('Service worker template missing');
const id = hash.digest('hex').slice(0, 16);
const built = worker.replace('__LEXASCEND_BUILD_ID__', id)
  .replace(/\/\* precache:start \*\/[\s\S]*?\/\* precache:end \*\//, JSON.stringify(assets))
  .replace(/\/\* integrity:start \*\/[\s\S]*?\/\* integrity:end \*\//, JSON.stringify(manifest));
// Guard against accidental output of an unprocessed service worker.
if (built.includes('precache:start') || built.includes('integrity:start')) throw new Error('Precache manifest not generated');
await writeFile(workerPath, built);
console.log('PWA', id, ':', assets.length, 'assets locaux précachés');
