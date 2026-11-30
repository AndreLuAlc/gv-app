// Troca da própria senha. Derruba as sessões abertas em outros aparelhos e mantém esta.
import { route, HttpError } from '../_lib/http.js';
import { setSession, hashPassword, verifyPassword } from '../_lib/auth.js';
import { db } from '../_lib/db.js';
import { password } from '../_lib/validate.js';

export default route({
  async POST({ res, body, user }) {
    const d = await db();
    const [row] = await d.query(`select pass_hash from gv_users where id = $1`, [user.id]);
    if (!row || !(await verifyPassword(body.current, row.pass_hash))) throw new HttpError(400, 'A senha atual não confere.');
    const hash = await hashPassword(password(body.password, 'nova senha'));
    const [u] = await d.query(`update gv_users set pass_hash = $2, session_ver = session_ver + 1, updated_at = now()
        where id = $1 returning id, session_ver`, [user.id, hash]);
    setSession(res, u);
    return { ok: true };
  }
});
