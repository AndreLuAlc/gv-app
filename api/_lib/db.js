// Acesso ao Postgres. Na Vercel usa o Neon (DATABASE_URL); localmente, sem DATABASE_URL, usa PGlite em .data/
import { seedRows } from './seed.js';

let ready = null;

async function connect() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    return {
      query: (text, params = []) => sql.query(text, params),
      tx: list => sql.transaction(list.map(([t, p]) => sql.query(t, p || [])))
    };
  }
  if (process.env.VERCEL) {
    const e = new Error('Banco de dados não configurado. Conecte um banco Neon ao projeto na Vercel (variável DATABASE_URL).');
    e.status = 500; e.expose = true;
    throw e;
  }
  const modName = '@electric-sql/pglite'; // variável: evita empacotar o PGlite na Vercel
  const { PGlite } = await import(modName);
  const fs = await import('node:fs');
  const dir = process.env.PGLITE_DIR || './.data/pglite';
  fs.mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  return {
    query: async (text, params = []) => (await pg.query(text, params)).rows,
    tx: list => pg.transaction(async t => { for (const [q, p] of list) await t.query(q, p || []); })
  };
}

const SCHEMA = [
  `create table if not exists gv_clients (
     id text primary key,
     data jsonb not null default '{}'::jsonb,
     pos double precision not null default 0,
     version integer not null default 1,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now(),
     updated_by text)`,
  `create table if not exists gv_notes (
     id text primary key,
     client_id text not null references gv_clients(id) on delete cascade,
     ts timestamptz not null default now(),
     tipo text not null default 'Observação',
     autor text,
     txt text not null,
     auto boolean not null default false)`,
  `create index if not exists gv_notes_client_idx on gv_notes (client_id, ts desc)`,
  `create table if not exists gv_qa (
     id text primary key,
     data jsonb not null default '{}'::jsonb,
     updated_at timestamptz not null default now(),
     updated_by text)`,
  `create table if not exists gv_meta (key text primary key, value jsonb)`,
  `create table if not exists gv_login_attempts (ip text not null, ts timestamptz not null default now())`,
  `create table if not exists gv_users (
     id text primary key,
     username text not null unique,
     name text not null,
     pass_hash text not null,
     role text not null default 'user',
     active boolean not null default true,
     session_ver integer not null default 1,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now(),
     last_login timestamptz)`,
  // Controle de tempo: fim vazio = atividade em andamento (no máximo uma por usuário).
  `create table if not exists gv_time (
     id text primary key,
     client_id text not null references gv_clients(id) on delete cascade,
     user_id text not null,
     user_name text not null,
     atividade text not null,
     descricao text not null default '',
     inicio timestamptz not null,
     fim timestamptz,
     created_at timestamptz not null default now())`,
  `create index if not exists gv_time_client_idx on gv_time (client_id, inicio desc)`,
  `create index if not exists gv_time_user_idx on gv_time (user_id, inicio desc)`,
  `create index if not exists gv_login_attempts_idx on gv_login_attempts (ip, ts)`
];

// Mescla em dois níveis: objetos (check, marcos, crono…) são mesclados chave a chave; o resto é substituído.
const MERGE_FN = `create or replace function gv_merge(a jsonb, b jsonb) returns jsonb language sql immutable as $fn$
  select coalesce(a, '{}'::jsonb) || coalesce((
    select jsonb_object_agg(k, case when jsonb_typeof(v) = 'object' and jsonb_typeof(a -> k) = 'object' then (a -> k) || v else v end)
    from jsonb_each(coalesce(b, '{}'::jsonb)) as e(k, v)
  ), '{}'::jsonb)
$fn$`;

async function ensureSchema(db) {
  for (const stmt of SCHEMA) await db.query(stmt);
  const fn = await db.query(`select 1 from pg_proc where proname = 'gv_merge'`);
  if (!fn.length) {
    try { await db.query(MERGE_FN); } catch (e) { /* outra instância criou ao mesmo tempo */ }
  }
  const seeded = await db.query(`insert into gv_meta (key, value) values ('seeded', 'true'::jsonb) on conflict (key) do nothing returning key`);
  if (seeded.length && process.env.SEED_DEMO !== 'false') {
    const rows = seedRows();
    for (const r of rows) {
      await db.query(`insert into gv_clients (id, data, pos, updated_by) values ($1, $2::jsonb, $3, 'sistema') on conflict (id) do nothing`,
        [r.id, JSON.stringify(r.data), r.pos]);
    }
  }
}

export async function db() {
  if (!ready) {
    ready = (async () => { const d = await connect(); await ensureSchema(d); return d; })();
    ready.catch(() => { ready = null; });
  }
  return ready;
}

export async function touchBoard(d, user) {
  await d.query(`insert into gv_meta (key, value) values ('board_updated', jsonb_build_object('t', now(), 'by', $1::text))
                 on conflict (key) do update set value = excluded.value`, [user || '']);
}

export const newId = (p = 'c') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Clientes com a contagem de apontamentos manuais (registros automáticos não contam).
export const SELECT = `select c.id, c.data, c.pos, c.version, c.updated_at, c.updated_by,
  coalesce(n.cnt, 0)::int as notes
  from gv_clients c
  left join (select client_id, count(*) as cnt from gv_notes where not auto group by client_id) n on n.client_id = c.id`;
