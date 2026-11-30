// Controle de tempo por projeto e atividade.
// GET  ?running=1            atividade em andamento de quem está logado (ou null)
// GET  ?summary=1            total de segundos por projeto
// GET  ?client=&user=&from=&to=   registros (from/to em ISO; filtra pelo início)
// POST { action: 'start' | 'stop' | 'manual', ... }
// PATCH { id, client_id, atividade, descricao, inicio, fim }   (o próprio registro; administrador edita qualquer um)
// DELETE ?id=
import { route, HttpError } from './_lib/http.js';
import { db, newId } from './_lib/db.js';
import { id as validId, text, atividade, timestamp } from './_lib/validate.js';

const MAX_ENTRY = 24 * 3600 * 1000; // um registro manual tem no máximo 24 horas
const COLS = `t.id, t.client_id, c.data->>'nome' as client_nome, t.user_id, coalesce(u.name, t.user_name) as user_name,
  t.atividade, t.descricao, t.inicio, t.fim,
  greatest(0, extract(epoch from (coalesce(t.fim, now()) - t.inicio)))::int as segundos`;
const FROM = `from gv_time t left join gv_clients c on c.id = t.client_id left join gv_users u on u.id = t.user_id`;

async function clientExists(d, cid) {
  const rows = await d.query(`select 1 from gv_clients where id = $1`, [cid]);
  if (!rows.length) throw new HttpError(404, 'Projeto não encontrado.');
}
async function one(d, id) {
  const [row] = await d.query(`select ${COLS} ${FROM} where t.id = $1`, [id]);
  return row || null;
}
// Encerra a atividade em andamento da pessoa. Menos de 1 minuto é descartado (cronômetro iniciado sem querer).
async function stopRunning(d, uid) {
  const rows = await d.query(`update gv_time set fim = now() where user_id = $1 and fim is null returning id, extract(epoch from (fim - inicio))::int as s`, [uid]);
  if (!rows.length) return { entry: null, discarded: false };
  if (rows[0].s < 60) { await d.query(`delete from gv_time where id = $1`, [rows[0].id]); return { entry: null, discarded: true }; }
  return { entry: await one(d, rows[0].id), discarded: false };
}
function checkRange(inicio, fim) {
  if (fim <= inicio) throw new HttpError(400, 'O fim precisa ser depois do início.');
  if (fim - inicio > MAX_ENTRY) throw new HttpError(400, 'Um registro pode ter no máximo 24 horas. Divida em mais de um.');
  if (inicio.getTime() > Date.now() + 5 * 60 * 1000) throw new HttpError(400, 'O início não pode estar no futuro.');
}

export default route({
  async GET({ query, user }) {
    const d = await db();
    if (query.running) {
      const [row] = await d.query(`select ${COLS} ${FROM} where t.user_id = $1 and t.fim is null order by t.inicio desc limit 1`, [user.id]);
      return { running: row || null };
    }
    if (query.summary) {
      return d.query(`select client_id, sum(greatest(0, extract(epoch from (coalesce(fim, now()) - inicio))))::int as segundos
        from gv_time group by client_id`);
    }
    const where = [], params = [];
    const add = (sql, v) => { params.push(v); where.push(sql.replace('?', '$' + params.length)); };
    if (query.client) add('t.client_id = ?', validId(query.client, 'projeto'));
    if (query.user) add('t.user_id = ?', validId(query.user, 'usuário'));
    if (query.from) add('t.inicio >= ?', timestamp(query.from, 'de').toISOString());
    if (query.to) add('t.inicio < ?', timestamp(query.to, 'até').toISOString());
    return d.query(`select ${COLS} ${FROM} ${where.length ? 'where ' + where.join(' and ') : ''} order by t.inicio desc limit 5000`, params);
  },

  async POST({ body, user }) {
    const d = await db();
    const action = body.action;

    if (action === 'stop') return stopRunning(d, user.id);

    const cid = validId(body.client_id, 'projeto');
    await clientExists(d, cid);
    const atv = atividade(body.atividade);
    const desc = text(body.descricao, 500, 'descrição').trim();

    if (action === 'start') {
      // Só uma atividade em andamento por pessoa: iniciar outra encerra a anterior.
      const prev = await stopRunning(d, user.id);
      const id = newId('t');
      await d.query(`insert into gv_time (id, client_id, user_id, user_name, atividade, descricao, inicio) values ($1, $2, $3, $4, $5, $6, now())`,
        [id, cid, user.id, user.name, atv, desc]);
      return { entry: await one(d, id), stopped: prev.entry ? 1 : 0 };
    }

    if (action === 'manual') {
      const inicio = timestamp(body.inicio, 'início'), fim = timestamp(body.fim, 'fim');
      checkRange(inicio, fim);
      const id = newId('t');
      await d.query(`insert into gv_time (id, client_id, user_id, user_name, atividade, descricao, inicio, fim) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, cid, user.id, user.name, atv, desc, inicio.toISOString(), fim.toISOString()]);
      return { entry: await one(d, id) };
    }

    throw new HttpError(400, 'Ação inválida.');
  },

  async PATCH({ body, user }) {
    const d = await db();
    const tid = validId(body.id, 'registro');
    const [cur] = await d.query(`select user_id, fim from gv_time where id = $1`, [tid]);
    if (!cur) throw new HttpError(404, 'Registro não encontrado.');
    if (cur.user_id !== user.id && user.role !== 'admin') throw new HttpError(403, 'Você só pode editar os seus próprios registros.');
    const cid = validId(body.client_id, 'projeto');
    await clientExists(d, cid);
    const inicio = timestamp(body.inicio, 'início');
    let fim = null;
    if (body.fim) { fim = timestamp(body.fim, 'fim'); checkRange(inicio, fim); }
    else if (cur.fim) throw new HttpError(400, 'Informe o fim.');
    else if (inicio.getTime() > Date.now()) throw new HttpError(400, 'O início não pode estar no futuro.');
    await d.query(`update gv_time set client_id = $2, atividade = $3, descricao = $4, inicio = $5, fim = $6 where id = $1`,
      [tid, cid, atividade(body.atividade), text(body.descricao, 500, 'descrição').trim(), inicio.toISOString(), fim && fim.toISOString()]);
    return one(d, tid);
  },

  async DELETE({ query, user }) {
    const d = await db();
    const tid = validId(query.id, 'registro');
    const rows = await d.query(`delete from gv_time where id = $1 and (user_id = $2 or $3) returning id`, [tid, user.id, user.role === 'admin']);
    if (!rows.length) throw new HttpError(403, 'Você só pode excluir os seus próprios registros.');
  }
});
