// Limite de tentativas erradas por IP (login e primeiro acesso).
import { HttpError } from './http.js';
import { clientIp } from './validate.js';

const MAX_TRIES = 10; // por IP a cada 15 minutos

export async function checkLimit(d, req) {
  const ip = clientIp(req);
  const [{ n }] = await d.query(`select count(*)::int as n from gv_login_attempts where ip = $1 and ts > now() - interval '15 minutes'`, [ip]);
  if (n >= MAX_TRIES) throw new HttpError(429, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
  return ip;
}

export async function recordFailure(d, ip) {
  await d.query(`insert into gv_login_attempts (ip) values ($1)`, [ip]);
  await d.query(`delete from gv_login_attempts where ts < now() - interval '1 day'`);
}

export async function clearFailures(d, ip) {
  await d.query(`delete from gv_login_attempts where ip = $1`, [ip]);
}
