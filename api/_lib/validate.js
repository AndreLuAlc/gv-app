// Validação das entradas na fronteira da API.
import { HttpError } from './http.js';

export const COLS = ['iniciacao', 'onda1', 'golive', 'onda2', 'onda3', 'cabotagem', 'semtep', 'congelado'];
export const TIPOS = ['Observação', 'Pendência', 'Risco', 'Feedback do cliente', 'Agenda realizada'];
const STR = ['nome', 'etapa', 'lider', 'motivo', 'seg', 'opsOutro', 'implantador', 'respValor', 'fase', 'produto', 'decisao', 'conclusaoObs'];
const DATES = ['gl', 'o2', 'o3', 'inicio', 'conclusao'];
const BOOLS = ['o2ok', 'o3ok', 'churn', 'concluido'];
const OBJS = ['crono', 'check', 'ctext', 'marcos'];
const ARRS = ['ops', 'tarefas'];
export const CLIENT_KEYS = new Set([...STR, ...DATES, ...BOOLS, ...OBJS, ...ARRS, 'col']);

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
export const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

export function id(v, what = 'id') {
  if (typeof v !== 'string' || !ID_RE.test(v)) throw new HttpError(400, `Identificador inválido (${what}).`);
  return v;
}

export function text(v, max = 5000, field = 'texto') {
  if (v == null) return '';
  if (typeof v !== 'string') throw new HttpError(400, `Campo inválido: ${field}.`);
  return v.length > max ? v.slice(0, max) : v;
}

// JSON genérico com limites de profundidade, tamanho e tipos.
export function json(v, depth = 0) {
  if (depth > 5) throw new HttpError(400, 'Estrutura de dados muito profunda.');
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new HttpError(400, 'Número inválido.'); return v; }
  if (typeof v === 'string') return v.length > 10000 ? v.slice(0, 10000) : v;
  if (Array.isArray(v)) { if (v.length > 1000) throw new HttpError(400, 'Lista muito grande.'); return v.map(x => json(x, depth + 1)); }
  if (typeof v === 'object') {
    const keys = Object.keys(v);
    if (keys.length > 500) throw new HttpError(400, 'Objeto muito grande.');
    const out = {};
    for (const k of keys) { if (k.length > 100 || k === '__proto__') continue; out[k] = json(v[k], depth + 1); }
    return out;
  }
  throw new HttpError(400, 'Tipo de dado inválido.');
}

export function clientPatch(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) throw new HttpError(400, 'Alteração inválida.');
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (!CLIENT_KEYS.has(k)) continue;
    if (k === 'col') { if (!COLS.includes(v)) throw new HttpError(400, 'Status inválido.'); out[k] = v; }
    else if (STR.includes(k)) out[k] = text(v, k === 'motivo' || k === 'conclusaoObs' ? 5000 : 300, k);
    else if (DATES.includes(k)) { if (v && !(typeof v === 'string' && isoDate.test(v))) throw new HttpError(400, `Data inválida: ${k}.`); out[k] = v || ''; }
    else if (BOOLS.includes(k)) out[k] = !!v;
    else if (OBJS.includes(k)) { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new HttpError(400, `Campo inválido: ${k}.`); out[k] = json(v); }
    else if (ARRS.includes(k)) { if (!Array.isArray(v)) throw new HttpError(400, `Campo inválido: ${k}.`); out[k] = json(v); }
  }
  if ('nome' in out && !out.nome.trim()) out.nome = 'Sem nome';
  if (JSON.stringify(out).length > 300000) throw new HttpError(413, 'Alteração muito grande.');
  return out;
}

// Controle de tempo
export const ATIVIDADES = ['Agenda de valor com o cliente', 'Preparação de agenda', 'Checklist de Geração de Valor', 'Acompanhamento / follow-up',
  'Reunião interna', 'Análise de chamados', 'Treinamento', 'Documentação / relatório', 'Outros'];
export function atividade(v) {
  if (!ATIVIDADES.includes(v)) throw new HttpError(400, 'Atividade inválida.');
  return v;
}
// Data e hora em ISO (ex.: 2026-11-30T14:05:00.000Z).
export function timestamp(v, field = 'data') {
  const d = typeof v === 'string' && v.length <= 40 ? new Date(v) : null;
  if (!d || isNaN(d) || d.getUTCFullYear() < 2020 || d.getUTCFullYear() > 2100) throw new HttpError(400, `Data e hora inválidas (${field}).`);
  return d;
}

// Usuários
export const ROLES = ['admin', 'user'];
// "João.Ávila" → "joao.avila": tira acentos e cedilha e passa para minúsculas.
const isMark = c => c.charCodeAt(0) >= 0x300 && c.charCodeAt(0) <= 0x36f; // acentos soltos depois do NFD
export const loginName = v => Array.from((typeof v === 'string' ? v : '').normalize('NFD')).filter(c => !isMark(c)).join('').trim().toLowerCase();
const BAD_CHAR = String.fromCharCode(0xFFFD); // "�": texto que chegou com codificação errada
export function username(v) {
  const u = loginName(v);
  if (!/^[a-z0-9._-]{3,40}$/.test(u)) throw new HttpError(400, 'Usuário inválido: use de 3 a 40 letras, números, ponto, hífen ou sublinhado, sem espaços.');
  return u;
}
export function password(v, field = 'senha') {
  if (typeof v !== 'string' || v.length < 8) throw new HttpError(400, `A ${field} precisa ter pelo menos 8 caracteres.`);
  if (v.length > 200) throw new HttpError(400, `A ${field} pode ter no máximo 200 caracteres.`);
  return v;
}
export function displayName(v) {
  const n = text(v, 60, 'nome').normalize('NFC').trim();
  if (!n) throw new HttpError(400, 'Informe o nome.');
  if (n.includes(BAD_CHAR)) throw new HttpError(400, 'O nome chegou com caracteres inválidos. Digite de novo, com os acentos.');
  return n;
}
export function role(v) {
  if (!ROLES.includes(v)) throw new HttpError(400, 'Perfil inválido.');
  return v;
}

export function clientIp(req) {
  const xf = String(req.headers['x-forwarded-for'] || '');
  return (xf.split(',')[0] || req.socket?.remoteAddress || 'local').trim().slice(0, 64);
}
