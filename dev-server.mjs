// Servidor local que imita a Vercel: arquivos de /public + funções de /api.
// Uso: npm run dev  (lê variáveis de .env.local, se existir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
for (const f of ['.env.local', '.env']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
process.env.APP_PASSWORD ||= 'nstech';
process.env.SESSION_SECRET ||= 'desenvolvimento-local-apenas-0123456789';

const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };

function resolveApi(pathname) {
  const parts = pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'clients' && parts[1]) return ['api/clients/[id].js', { id: decodeURIComponent(parts[1]) }];
  if (parts[0] === 'clients') return ['api/clients/index.js', {}];
  if (parts.length === 1 && /^[a-z]+$/.test(parts[0])) return [`api/${parts[0]}.js`, {}];
  return [null, {}];
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  for (const rule of vercel.headers) {
    if (new RegExp('^' + rule.source.replace('(.*)', '.*') + '$').test(url.pathname)) rule.headers.forEach(h => res.setHeader(h.key, h.value));
  }
  if (url.pathname.startsWith('/api/')) {
    const [file, params] = resolveApi(url.pathname);
    if (!file || !fs.existsSync(path.join(root, file))) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end('{"error":"Não encontrado."}'); }
    // Junta os bytes e decodifica uma vez só: um acento dividido entre dois pedaços não vira "�".
    const chunks = []; let size = 0;
    for await (const chunk of req) { chunks.push(chunk); size += chunk.length; if (size > 4.5e6) { res.writeHead(413); return res.end(); } }
    const raw = Buffer.concat(chunks).toString('utf8');
    req.query = Object.assign(Object.fromEntries(url.searchParams), params);
    try { req.body = raw && String(req.headers['content-type'] || '').includes('application/json') ? JSON.parse(raw) : {}; }
    catch { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end('{"error":"JSON inválido."}'); }
    res.status = code => { res.statusCode = code; return res; };
    res.json = obj => { if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); return res; };
    const mod = await import(pathToFileURL(path.join(root, file)).href);
    return mod.default(req, res);
  }
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  let file = path.join(root, 'public', p);
  if (!file.startsWith(path.join(root, 'public'))) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Não encontrado'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
  console.log(`Geração de Valor rodando em http://localhost:${port}`);
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) console.log('Banco local: .data/pglite (defina DATABASE_URL para usar o Neon).');
});
