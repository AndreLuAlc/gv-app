// Rotas de conta numa função só (o plano Hobby da Vercel aceita no máximo 12 funções).
// /api/account?op=login | logout | me | setup | password
import login from './_account/login.js';
import logout from './_account/logout.js';
import me from './_account/me.js';
import setup from './_account/setup.js';
import password from './_account/password.js';

const OPS = { login, logout, me, setup, password };

export default function handler(req, res) {
  const op = (req.query || {}).op;
  const fn = Object.prototype.hasOwnProperty.call(OPS, op) ? OPS[op] : null;
  if (!fn) { res.setHeader('Cache-Control', 'no-store'); res.status(404).json({ error: 'Não encontrado.' }); return; }
  return fn(req, res);
}
