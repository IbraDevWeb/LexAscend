import { cpSync, existsSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// GitHub Pages serves the root of main. Copy only generated public assets;
// keep the modular source of truth in src/ and public/.
const dist = resolve('dist');
const expected = ['.nojekyll', 'assets', 'icon-192.png', 'icon-512.png', 'icon.svg', 'index.html', 'licenses', 'manifest.json', 'media', 'sw.js', 'watch.json'];
if (!existsSync(resolve(dist, 'index.html')) || !existsSync(resolve(dist, 'sw.js'))) {
  throw new Error('Run npm run build first.');
}
const files = readdirSync(dist);
if (files.some(file => !expected.includes(file)) || expected.some(file => !files.includes(file))) {
  throw new Error('Unexpected dist contents; inspect before publishing.');
}
if (!readFileSync(resolve(dist, 'index.html'), 'utf8').includes('./assets/')) {
  throw new Error('The publication must contain the compiled HTML, not the source template.');
}
for (const name of expected) {
  const target = resolve(name);
  if (name === 'assets' || name === 'licenses' || name === 'media') rmSync(target, { recursive: true, force: true });
  cpSync(resolve(dist, name), target, { recursive: true, force: true });
}
console.log('GitHub Pages files prepared at repository root.');
