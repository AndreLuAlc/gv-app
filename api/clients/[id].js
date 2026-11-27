import { route, HttpError } from '../_lib/http.js';
import { db, touchBoard, SELECT } from '../_lib/db.js';
import { clientPatch, id as validId } from '../_lib/validate.js';

export default route({
  async GET({ query }) {
    const d = await db();
    const [row] = await d.query(`${SELECT} where c.id = $1`, [validId(query.id)]);
    if (!row) throw new HttpError(404, 'Cliente não encontrado.');
    return row;
  },
  async PATCH({ query, body, user }) {
    const d = await db();
    const cid = validId(query.id);
    const patch = clientPatch(body.patch || {});
    let pos = null;
    if (body.pos != null) { pos = Number(body.pos); if (!Number.isFinite(pos)) throw new HttpError(400, 'Posição inválida.'); }
    const upd = await d.query(`update gv_clients set data = gv_merge(data, $2::jsonb), pos = coalesce($3::double precision, pos),
        version = version + 1, updated_at = now(), updated_by = $4 where id = $1 returning id`,
      [cid, JSON.stringify(patch), pos, user.name]);
    if (!upd.length) throw new HttpError(404, 'Este cliente foi excluído por outra pessoa.');
    await touchBoard(d, user.name);
    const [row] = await d.query(`${SELECT} where c.id = $1`, [cid]);
    return row;
  },
  async DELETE({ query, user }) {
    const d = await db();
    const cid = validId(query.id);
    await d.query(`delete from gv_qa where id = $1`, [cid]);
    await d.query(`delete from gv_clients where id = $1`, [cid]);
    await touchBoard(d, user.name);
  }
});
