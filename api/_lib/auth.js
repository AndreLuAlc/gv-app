// Sessão assinada (HMAC) em cookie httpOnly + senhas individuais (scrypt).
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'gv_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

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

// Lê o cookie e devolve { u: id do usuário, v: versão da sessão } se a assinatura for válida e não tiver expirado.
export function readSession(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(mac(body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!p || typeof p.u !== 'string' || !Number.isInteger(p.v) || !p.exp || p.exp < Date.now()) return null;
    return { u: p.u, v: p.v };
  } catch { return null; }
}

const secure = () => (process.env.VERCEL || process.env.NODE_ENV === 'production') ? '; Secure' : '';

export function setSession(res, user) {
  const body = Buffer.from(JSON.stringify({ u: user.id, v: user.session_ver, exp: Date.now() + MAX_AGE * 1000 })).toString('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${body}.${mac(body)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure()}`);
}

export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
}

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(String(pw), salt, 64, SCRYPT);
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

// Hash fictício: quando o usuário não existe, o login gasta o mesmo tempo e não revela quais usuários existem.
const DUMMY = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA$' + 'A'.repeat(86);

export async function verifyPassword(pw, stored) {
  const [alg, s, k] = String(stored || DUMMY).split('$');
  if (alg !== 'scrypt' || !s || !k) return false;
  const expected = Buffer.from(k, 'base64url');
  const got = await scrypt(String(pw || ''), Buffer.from(s, 'base64url'), expected.length, SCRYPT);
  return crypto.timingSafeEqual(got, expected) && !!stored;
}

// Senha do time (APP_PASSWORD): agora só serve para criar o primeiro administrador.
export function teamPasswordMatches(input) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) { const e = new Error('APP_PASSWORD não configurada.'); e.status = 500; e.expose = true; throw e; }
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(pw).digest();
  return crypto.timingSafeEqual(a, b);
}
