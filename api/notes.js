import { route, HttpError } from './_lib/http.js';
import { db, newId } from './_lib/db.js';
import { id as validId, text, TIPOS } from './_lib/validate.js';

export default route({
  async GET({ query }) {
    const d = await db();
    return d.query(`select id, client_id, ts, tipo, autor, txt, auto from gv_notes where client_id = $1 order by ts desc limit 500`, [validId(query.client, 'cliente')]);
  },
  async POST({ body, user }) {
    const d = await db();
    const cid = validId(body.client_id, 'cliente');
    const txt = text(body.txt, 5000, 'apontamento').trim();
    if (!txt) throw new HttpError(400, 'Escreva o apontamento.');
    const tipo = TIPOS.includes(body.tipo) ? body.tipo : 'Observação';
    const exists = await d.query(`select 1 from gv_clients where id = $1`, [cid]);
    if (!exists.length) throw new HttpError(404, 'Cliente não encontrado.');
    const [row] = await d.query(`insert into gv_notes (id, client_id, tipo, autor, txt, auto) values ($1, $2, $3, $4, $5, $6)
        returning id, client_id, ts, tipo, autor, txt, auto`, [newId('n'), cid, tipo, user.name, txt, !!body.auto]);
    return row;
  },
  async DELETE({ query }) {
    const d = await db();
    await d.query(`delete from gv_notes where id = $1`, [validId(query.id)]);
  }
});
