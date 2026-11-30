// Primeiro acesso: enquanto não existir nenhum usuário, quem souber a senha do time (APP_PASSWORD)
// cria a conta do primeiro administrador. Depois disso, esta rota não cria mais nada.
import { route, HttpError } from '../_lib/http.js';
import { setSession, hashPassword, teamPasswordMatches } from '../_lib/auth.js';
import { db, newId } from '../_lib/db.js';
import { username, password, displayName } from '../_lib/validate.js';
import { checkLimit, recordFailure, clearFailures } from '../_lib/limit.js';

async function hasUsers(d) {
  const rows = await d.query(`select 1 from gv_users limit 1`);
  return rows.length > 0;
}

export default route({
  async GET() {
    const d = await db();
    return { needed: !(await hasUsers(d)) };
  },
  async POST({ req, res, body }) {
    const d = await db();
    if (await hasUsers(d)) throw new HttpError(409, 'O primeiro acesso já foi feito. Entre com seu usuário e senha.');
    const ip = await checkLimit(d, req);
    if (!teamPasswordMatches(body.teamPassword)) {
      await recordFailure(d, ip);
      throw new HttpError(401, 'Senha do time incorreta.');
    }
    const name = displayName(body.name);
    const user = username(body.username);
    const hash = await hashPassword(password(body.password));
    const [u] = await d.query(`insert into gv_users (id, username, name, pass_hash, role, last_login)
        select $1, $2, $3, $4, 'admin', now() where not exists (select 1 from gv_users)
        returning id, username, name, role, session_ver`, [newId('u'), user, name, hash]);
    if (!u) throw new HttpError(409, 'O primeiro acesso já foi feito. Entre com seu usuário e senha.');
    await clearFailures(d, ip);
    setSession(res, u);
    return { name: u.name };
  }
}, { auth: false });
