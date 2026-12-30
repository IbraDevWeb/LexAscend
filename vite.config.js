import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// HTML partials are expanded before Vite resolves assets. The browser receives
// ordinary HTML; there is no template loader, runtime fetch or UI framework.
function htmlPartials() {
  const pattern = /<!--\s*include:\s*(src\/(?:components|pages)\/[\w-]+\.html)\s*-->/g;
  return {
    name: 'lexascend-html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        const html = readFileSync(resolve('src/index.template.html'), 'utf8');
        return html.replace(pattern, (_, filename) => readFileSync(resolve(filename), 'utf8'));
      },
    },
    configureServer(server) {
      server.watcher.add(['src/components', 'src/pages', 'src/index.template.html']);
    },
    handleHotUpdate({ file, server }) {
      if (file === resolve('src/index.template.html') || /[/\\]src[/\\](components|pages)[/\\].+\.html$/.test(file)) {
        server.ws.send({ type: 'full-reload', path: '*' });
        return [];
      }
    },
  };
}

// The local worker requests the exact ORT runtime on demand and caches it. Avoid
// Vite eagerly emitting the library's unused 21 MB fallback WASM into Pages.
function kokoroRuntimeAssets(){return {name:'kokoro-runtime-on-demand',enforce:'pre',transform(code,id){
 if(!id.includes('onnxruntime-web')||!id.endsWith('.mjs'))return;
 const source='new URL("ort-wasm-simd-threaded.jsep.wasm",import.meta.url).href';
 if(code.includes(source))return code.replaceAll(source,'"https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/ort-wasm-simd-threaded.jsep.wasm"');
}};}
export default defineConfig({
  worker: {format:'es',plugins:()=>[kokoroRuntimeAssets()]},
  base: './',
  plugins: [htmlPartials()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    target: 'es2022', sourcemap: false,
    rollupOptions: { output: {
      manualChunks(id) {
        if (id.includes('/src/data/document-library.js') || id.includes('\\src\\data\\document-library.js')) return 'document-corpus';
        if (id.includes('/src/data/academy') || id.includes('\\src\\data\\academy')) return 'academy-corpus';
        if (id.includes('/src/data/english') || id.includes('\\src\\data\\english')) return 'english-corpus';
        if (id.includes('/src/data/simulations') || id.includes('\\src\\data\\simulations')) return 'simulation-corpus';
      }
    } }
  },
});
