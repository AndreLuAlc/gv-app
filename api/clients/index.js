import { route } from '../_lib/http.js';
import { db, touchBoard, newId, SELECT } from '../_lib/db.js';
import { clientPatch } from '../_lib/validate.js';

export default route({
  async GET() {
    const d = await db();
    const clients = await d.query(`${SELECT} order by c.pos asc`);
    const meta = await d.query(`select value from gv_meta where key = 'board_updated'`);
    const boardUpdated = meta[0]?.value?.t || (clients.length ? clients.reduce((m, c) => (c.updated_at > m ? c.updated_at : m), clients[0].updated_at) : null);
    return { clients, boardUpdated };
  },
  async POST({ user, body }) {
    const d = await db();
    const data = clientPatch(Object.assign({ nome: 'Novo cliente', col: 'iniciacao', produto: 'KMM5' }, body.data || {}));
    const id = newId('c');
    await d.query(`insert into gv_clients (id, data, pos, updated_by)
                   values ($1, $2::jsonb, (select coalesce(min(pos), 1000) - 1000 from gv_clients), $3)`, [id, JSON.stringify(data), user.name]);
    await touchBoard(d, user.name);
    const [row] = await d.query(`${SELECT} where c.id = $1`, [id]);
    return row;
  }
});
