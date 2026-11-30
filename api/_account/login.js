import { route, HttpError } from '../_lib/http.js';
import { setSession, verifyPassword } from '../_lib/auth.js';
import { db } from '../_lib/db.js';
import { text, loginName } from '../_lib/validate.js';
import { checkLimit, recordFailure, clearFailures } from '../_lib/limit.js';

export default route({
  async POST({ req, res, body }) {
    const username = loginName(text(body.username, 60, 'usuário'));
    if (!username) throw new HttpError(400, 'Informe seu usuário.');
    const d = await db();
    const ip = await checkLimit(d, req);
    const [u] = await d.query(`select id, username, name, role, pass_hash, session_ver from gv_users where username = $1 and active`, [username]);
    const ok = await verifyPassword(body.password, u && u.pass_hash);
    if (!u || !ok) {
      await recordFailure(d, ip);
      throw new HttpError(401, 'Usuário ou senha incorretos.');
    }
    await clearFailures(d, ip);
    await d.query(`update gv_users set last_login = now() where id = $1`, [u.id]);
    setSession(res, u);
    return { name: u.name };
  }
}, { auth: false });
