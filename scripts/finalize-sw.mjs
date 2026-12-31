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
for (const f of files) {
  hash.update(relative(dist, f));
  hash.update(await readFile(f));
}
const worker = await readFile(workerPath, 'utf8');
hash.update(worker);
const assets = files.filter(f=>!relative(dist,f).split(sep).join('/').startsWith('media/kokoro-library/')).map(f => './' + relative(dist, f).split(sep).join('/'));
if (!assets.includes('./index.html')) throw new Error('Production shell missing');
if (!worker.includes('__LEXASCEND_BUILD_ID__')) throw new Error('Service worker template missing');
const id = hash.digest('hex').slice(0, 16);
const built = worker.replace('__LEXASCEND_BUILD_ID__', id)
  .replace(/\/\* precache:start \*\/[\s\S]*?\/\* precache:end \*\//, JSON.stringify(assets));
// Guard against accidental output of an unprocessed service worker.
if (built.includes('precache:start')) throw new Error('Precache manifest not generated');
await writeFile(workerPath, built);
console.log('PWA', id, ':', assets.length, 'assets locaux précachés');
