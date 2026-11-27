// Substitui todos os dados pelos de um arquivo exportado (deste app ou da versão HTML anterior).
import { route, HttpError } from './_lib/http.js';
import { db, touchBoard, newId } from './_lib/db.js';
import { clientPatch, id as validId, text, json, TIPOS, ID_RE } from './_lib/validate.js';

export default route({
  async POST({ body, user }) {
    if (!Array.isArray(body.clients)) throw new HttpError(400, 'Arquivo inválido: não há lista de clientes.');
    if (body.clients.length > 2000) throw new HttpError(413, 'Arquivo com clientes demais.');
    const d = await db();
    const ops = [['delete from gv_notes'], ['delete from gv_clients'], [`delete from gv_qa where id not like 'draft:%'`]];
    const ids = new Set();
    let n = 0;
    body.clients.forEach((c, i) => {
      if (!c || typeof c !== 'object') return;
      const cid = typeof c.id === 'string' && ID_RE.test(c.id) && !ids.has(c.id) ? c.id : newId('c');
      ids.add(cid);
      const src = c.data && typeof c.data === 'object' ? c.data : c; // formato do app ou da versão HTML
      const data = clientPatch(src);
      const pos = Number.isFinite(Number(c.pos)) ? Number(c.pos) : (i + 1) * 1000;
      ops.push([`insert into gv_clients (id, data, pos, updated_by) values ($1, $2::jsonb, $3, $4)`, [cid, JSON.stringify(data), pos, user.name]]);
      n++;
      (Array.isArray(src.apont) ? src.apont : []).forEach(a => {
        const txt = text(a && a.txt, 5000).trim(); if (!txt) return;
        const ts = new Date(typeof a.ts === 'number' || typeof a.ts === 'string' ? a.ts : Date.now());
        ops.push([`insert into gv_notes (id, client_id, ts, tipo, autor, txt, auto) values ($1, $2, $3, $4, $5, $6, $7)`,
          [newId('n'), cid, isNaN(ts) ? new Date().toISOString() : ts.toISOString(), TIPOS.includes(a.tipo) ? a.tipo : 'Observação', text(a.autor, 60), txt, !!a.auto || (!a.autor && /^Status alterado de /.test(txt))]]);
      });
    });
    (Array.isArray(body.notes) ? body.notes : []).forEach(a => {
      if (!a || !ids.has(a.client_id)) return;
      const txt = text(a.txt, 5000).trim(); if (!txt) return;
      const ts = new Date(a.ts || Date.now());
      ops.push([`insert into gv_notes (id, client_id, ts, tipo, autor, txt, auto) values ($1, $2, $3, $4, $5, $6, $7)`,
        [newId('n'), a.client_id, isNaN(ts) ? new Date().toISOString() : ts.toISOString(), TIPOS.includes(a.tipo) ? a.tipo : 'Observação', text(a.autor, 60), txt, !!a.auto]]);
    });
    // respostas: array (app) ou mapa { idCliente: dados } (versão HTML)
    const qaList = Array.isArray(body.qa) ? body.qa.map(q => [q && q.id, q && q.data])
      : (body.qa && typeof body.qa === 'object' ? Object.entries(body.qa) : []);
    qaList.forEach(([qid, data]) => {
      if (typeof qid !== 'string' || !ids.has(qid) || !data) return;
      ops.push([`insert into gv_qa (id, data, updated_by) values ($1, $2::jsonb, $3)`, [validId(qid), JSON.stringify(json(data)), user.name]]);
    });
    await d.tx(ops);
    await touchBoard(d, user.name);
    return { clients: n };
  }
});
