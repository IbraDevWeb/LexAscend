import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const portArg = process.argv.indexOf('--port');
const port = portArg >= 0 ? Number(process.argv[portArg + 1]) : 4173;
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Port invalide');
if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('dist/index.html est absent. Exécutez npm ci puis npm run build.');
  process.exit(1);
}
const files = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.woff':'font/woff',
  '.ico':'image/x-icon', '.webp':'image/webp',
};
const server = http.createServer(async (req, res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405, { Allow:'GET, HEAD' }); return res.end(); }
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(dist, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(resolve(dist) + sep)) { res.writeHead(403); return res.end(); }
    const info = await stat(file);
    if (!info.isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {
      'Content-Type': files[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control':'no-cache',
      'X-Content-Type-Options':'nosniff',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404); res.end('Not Found');
  }
});
server.on('error', error => { console.error('Serveur local :', error.message); process.exit(1); });
server.listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + port + '/';
  console.log('LexAscend : ' + url + '\nCtrl+C pour quitter.');
  if (process.argv.includes('--open')) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd.exe', ['/c','start','',url]] :
      process.platform === 'darwin' ? ['open',[url]] : ['xdg-open',[url]];
    const child = spawn(cmd,args,{stdio:'ignore',detached:true});
    child.on('error',()=>{}); child.unref();
  }
});
