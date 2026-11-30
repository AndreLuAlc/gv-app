import { route } from '../_lib/http.js';
import { db } from '../_lib/db.js';

export default route({
  async GET() {
    const d = await db();
    const clients = await d.query(`select id, data, pos, updated_at, updated_by from gv_clients order by pos`);
    const notes = await d.query(`select id, client_id, ts, tipo, autor, txt, auto from gv_notes order by ts`);
    const qa = await d.query(`select id, data, updated_at, updated_by from gv_qa where id not like 'draft:%'`);
    const time = await d.query(`select id, client_id, user_id, user_name, atividade, descricao, inicio, fim from gv_time order by inicio`);
    return { app: 'nstech-geracao-de-valor', format: 'server-v1', exportedAt: new Date().toISOString(), clients, notes, qa, time };
  }
});
