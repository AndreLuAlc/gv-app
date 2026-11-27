// Gestão de usuários (somente administradores): listar, criar, alterar nome/perfil,
// ativar/desativar e redefinir senha. Contas não são excluídas, só desativadas, para manter o histórico.
import { route, HttpError } from './_lib/http.js';
import { hashPassword } from './_lib/auth.js';
import { db, newId } from './_lib/db.js';
import { id as validId, username, password, displayName, role } from './_lib/validate.js';

const COLS = `id, username, name, role, active, created_at, last_login`;

export default route({
  async GET() {
    const d = await db();
    return d.query(`select ${COLS} from gv_users order by active desc, lower(name)`);
  },

  async POST({ body }) {
    const d = await db();
    const user = username(body.username);
    const name = displayName(body.name);
    const r = role(body.role || 'user');
    const hash = await hashPassword(password(body.password, 'senha inicial'));
    const [u] = await d.query(`insert into gv_users (id, username, name, pass_hash, role) values ($1, $2, $3, $4, $5)
        on conflict (username) do nothing returning ${COLS}`, [newId('u'), user, name, hash, r]);
    if (!u) throw new HttpError(409, `Já existe um usuário "${user}".`);
    return u;
  },

  async PATCH({ body, user: me }) {
    const d = await db();
    const uid = validId(body.id, 'usuário');
    const [cur] = await d.query(`select id, role, active from gv_users where id = $1`, [uid]);
    if (!cur) throw new HttpError(404, 'Usuário não encontrado.');

    const sets = [], params = [uid];
    const add = (sql, v) => { params.push(v); sets.push(sql.replace('?', '$' + params.length)); };
    let bump = false;

    if ('name' in body) add('name = ?', displayName(body.name));
    if ('role' in body) add('role = ?', role(body.role));
    if ('active' in body) {
      const active = !!body.active;
      if (!active && uid === me.id) throw new HttpError(400, 'Você não pode desativar a sua própria conta.');
      add('active = ?', active);
      if (!active) bump = true;
    }
    if ('password' in body) { add('pass_hash = ?', await hashPassword(password(body.password, 'nova senha'))); bump = true; }
    if (!sets.length) throw new HttpError(400, 'Nada para alterar.');

    // Sempre precisa sobrar pelo menos um administrador ativo.
    const willBeAdmin = ('role' in body ? body.role : cur.role) === 'admin' && ('active' in body ? !!body.active : cur.active);
    if (cur.role === 'admin' && cur.active && !willBeAdmin) {
      const [{ n }] = await d.query(`select count(*)::int as n from gv_users where role = 'admin' and active and id <> $1`, [uid]);
      if (n === 0) throw new HttpError(400, 'É preciso manter pelo menos um administrador ativo.');
    }

    if (bump) sets.push('session_ver = session_ver + 1');
    const [u] = await d.query(`update gv_users set ${sets.join(', ')}, updated_at = now() where id = $1 returning ${COLS}`, params);
    return u;
  }
}, { admin: true });
