import { route, HttpError } from './_lib/http.js';
import { setSession, passwordMatches } from './_lib/auth.js';
import { db } from './_lib/db.js';
import { text, clientIp } from './_lib/validate.js';

const MAX_TRIES = 10; // por IP a cada 15 minutos

export default route({
  async POST({ req, res, body }) {
    const name = text(body.name, 60, 'nome').trim();
    if (!name) throw new HttpError(400, 'Informe seu nome.');
    const d = await db();
    const ip = clientIp(req);
    const [{ n }] = await d.query(`select count(*)::int as n from gv_login_attempts where ip = $1 and ts > now() - interval '15 minutes'`, [ip]);
    if (n >= MAX_TRIES) throw new HttpError(429, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
    if (!passwordMatches(body.password)) {
      await d.query(`insert into gv_login_attempts (ip) values ($1)`, [ip]);
      await d.query(`delete from gv_login_attempts where ts < now() - interval '1 day'`);
      throw new HttpError(401, 'Senha incorreta.');
    }
    await d.query(`delete from gv_login_attempts where ip = $1`, [ip]);
    setSession(res, name);
    return { name };
  }
}, { auth: false });
