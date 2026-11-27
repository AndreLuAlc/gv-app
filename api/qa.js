// Respostas da agenda de valor. id = id do cliente, ou "draft" para o rascunho pessoal de quem está logado.
import { route, HttpError } from './_lib/http.js';
import { db } from './_lib/db.js';
import { id as validId, json } from './_lib/validate.js';

const key = (raw, user) => raw === 'draft' ? 'draft:' + user.name.toLowerCase().slice(0, 60) : validId(raw);

export default route({
  async GET({ query, user }) {
    const d = await db();
    const [row] = await d.query(`select data, updated_at, updated_by from gv_qa where id = $1`, [key(query.id, user)]);
    return row || { data: null };
  },
  async PUT({ query, body, user }) {
    const d = await db();
    const data = json(body.data || {});
    if (JSON.stringify(data).length > 400000) throw new HttpError(413, 'Respostas muito grandes.');
    const [row] = await d.query(`insert into gv_qa (id, data, updated_by) values ($1, $2::jsonb, $3)
        on conflict (id) do update set data = excluded.data, updated_at = now(), updated_by = excluded.updated_by
        returning updated_at, updated_by`, [key(query.id, user), JSON.stringify(data), user.name]);
    return row;
  }
});
