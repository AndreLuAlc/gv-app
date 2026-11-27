// Sessão assinada (HMAC) em cookie httpOnly + senha única do time.
import crypto from 'node:crypto';

const COOKIE = 'gv_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    const e = new Error('SESSION_SECRET ausente ou curto (mínimo 16 caracteres).');
    e.status = 500; e.expose = true;
    throw e;
  }
  return s;
}
const mac = body => crypto.createHmac('sha256', secret()).update(body).digest('base64url');

function parseCookies(header) {
  const out = {};
  String(header || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

export function getUser(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(mac(body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!p || typeof p.n !== 'string' || !p.exp || p.exp < Date.now()) return null;
    return { name: p.n };
  } catch { return null; }
}

const secure = () => (process.env.VERCEL || process.env.NODE_ENV === 'production') ? '; Secure' : '';

export function setSession(res, name) {
  const body = Buffer.from(JSON.stringify({ n: name, exp: Date.now() + MAX_AGE * 1000 })).toString('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${body}.${mac(body)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure()}`);
}

export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
}

export function passwordMatches(input) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) { const e = new Error('APP_PASSWORD não configurada.'); e.status = 500; e.expose = true; throw e; }
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(pw).digest();
  return crypto.timingSafeEqual(a, b);
}
