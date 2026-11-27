// Utilidades HTTP compartilhadas pelas funções da API.
import { readSession } from './auth.js';
import { db } from './db.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Usuário da sessão, conferido no banco: precisa estar ativo e com a mesma versão de sessão
// (redefinir a senha ou desativar a conta derruba as sessões abertas).
async function loadUser(req) {
  const s = readSession(req);
  if (!s) return null;
  const d = await db();
  const [u] = await d.query(`select id, username, name, role, session_ver from gv_users where id = $1 and active and session_ver = $2`, [s.u, s.v]);
  return u || null;
}

/**
 * Envolve um handler por método HTTP.
 * - exige sessão (exceto quando auth: false)
 * - exige JSON + cabeçalho X-GV em requisições que alteram dados (proteção contra CSRF)
 * - nunca expõe detalhes internos de erro
 */
export function route(handlers, { auth = true, admin = false } = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const fn = handlers[req.method];
      if (!fn) {
        res.setHeader('Allow', Object.keys(handlers).join(', '));
        throw new HttpError(405, 'Método não permitido.');
      }
      if (req.method !== 'GET') {
        const ct = String(req.headers['content-type'] || '');
        if (!ct.includes('application/json') || req.headers['x-gv'] !== '1') throw new HttpError(400, 'Requisição inválida.');
      }
      const user = auth ? await loadUser(req) : null;
      if (auth && !user) throw new HttpError(401, 'Sessão expirada. Entre novamente.');
      if (admin && user.role !== 'admin') throw new HttpError(403, 'Apenas administradores podem fazer isso.');
      const body = typeof req.body === 'object' && req.body !== null ? req.body : {};
      const out = await fn({ req, res, user, body, query: req.query || {} });
      if (out === undefined) { if (!res.headersSent) res.status(204).end(); return; }
      res.status(200).json(out);
    } catch (err) {
      const known = err instanceof HttpError || err.expose;
      const status = known ? (err.status || 500) : 500;
      if (status >= 500) console.error('[api]', err);
      res.status(status).json({ error: known ? err.message : 'Erro interno. Tente novamente.' });
    }
  };
}
