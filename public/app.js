/* nstech | Geração de Valor — aplicação (dados compartilhados via /api) */
(function () {
  'use strict';

  /* ================================================================ dados fixos */
  const STAGES = [
    { id: 'prego', n: 'Pré-Go-Live', w: '', d: 'Observação inicial', o: 'Ativ. de Valor' },
    { id: 'golive', n: 'Go-Live', w: '', d: 'Acompanhamento direto', o: 'Ativ. de Valor' },
    { id: 'hyper', n: 'Hypercare', w: 'D0–D15', d: 'Sustentação intensiva', o: 'Implantação + Ativ. de Valor' },
    { id: 'handoff', n: 'Handoff', w: 'D+15', d: 'Passagem de bastão', o: 'Implantação → Ativ. de Valor' },
    { id: 'diag', n: 'Diagnóstico', w: '', d: 'Assume o cliente', o: 'Ativ. de Valor' },
    { id: 'ondas', n: 'Ondas 2 e 3', w: '', d: 'Monitoramento + Frota', o: 'Ativ. de Valor' },
    { id: 'tomb', n: 'Tombamento', w: '', d: 'TEP + valor percebido', o: '→ Sustentação' }
  ];
  const COLS = [
    { id: 'iniciacao', n: 'Iniciação', s: 'KickOff · ASIS · BBP', bg: '#FCD7C2', fg: '#2B2B2B', ac: '#F5A06E', show: ['etapa', 'gl'] },
    { id: 'onda1', n: 'Onda 1', s: 'Fluxo Logístico', bg: '#F9B48E', fg: '#2B2B2B', ac: '#F48C5A', wide: true, show: ['etapa', 'gl'] },
    { id: 'golive', n: 'Go Live', s: 'Hypercare', bg: '#FFC20E', fg: '#2B2B2B', ac: '#FFC20E', show: ['gl', 'o2', 'o3'], pct: true },
    { id: 'onda2', n: 'Onda 2', s: 'Monitoramento', bg: '#F7822F', fg: '#FFFFFF', ac: '#F7822F', show: ['gl', 'o2', 'o3'], pct: true },
    { id: 'onda3', n: 'Onda 3', s: 'Frota', bg: '#F2501C', fg: '#FFFFFF', ac: '#F2501C', show: ['gl', 'o2', 'o3'], pct: true },
    { id: 'cabotagem', n: 'Cabotagem', s: 'em implantação', bg: '#1B4F64', fg: '#FFFFFF', ac: '#1B4F64', show: ['etapa', 'inicio', 'lider'] },
    { id: 'semtep', n: 'Sem TEP', s: 'aguardando aceite', bg: '#2B3540', fg: '#FFFFFF', ac: '#2B3540', show: ['gl', 'o2', 'o3'], pct: true },
    { id: 'congelado', n: 'Congelado', s: 'motivo no card', bg: '#6E7781', fg: '#FFFFFF', ac: '#6E7781', show: ['motivo'] }
  ];
  const COL = Object.fromEntries(COLS.map(c => [c.id, c]));
  const CRONO = ['Discovery', 'Cadastros básicos', 'Logística', 'Backoffice', 'Pré Go-Live', 'Go-Live', 'Onda 2', 'Onda 3', 'Sustentação'];
  const IMPED = ['Impedimentos para Go-Live', 'Impedimentos para TEP'];
  const CHK = [
    { id: 's1', t: '1. Classificação e contexto do cliente', special: 'classif' },
    { id: 's2', t: '2. Base e ambiente do cliente', items: ['A base do cliente já existe?', 'A base está disponível para atuação?', 'O emissor está configurado e validado?', 'Existem particularidades ou configurações específicas da base que precisam ser conhecidas?'] },
    { id: 's3', t: '3. BBP e integrações', d: 'Avaliar, com base no BBP, os principais processos levantados e as integrações previstas.', items: ['O BBP está atualizado?', 'Todas as principais integrações foram identificadas?', 'Temos as credenciais e acessos necessários para as integrações?', 'A integração já funciona em outro cliente?', 'A integração já foi homologada?', 'A integração necessita de desenvolvimento?', 'Existem integrações ainda sem definição?', 'Existem dependências externas para execução das integrações?'], notes: ['Impedimentos/pendências'] },
    { id: 's4', t: '4. Operação e validação E2E', items: ['As principais operações do cliente já estão configuradas?', 'Os principais fluxos foram parametrizados?', 'O processo E2E já foi executado com o cliente?', 'O E2E foi concluído 100%?', 'O checklist de validação está preenchido?', 'Existem itens do checklist pendentes?', 'Existem impeditivos identificados no checklist?', 'Existem processos críticos ainda não validados?'], notes: ['Principais impeditivos'] },
    { id: 's5', t: '5. Momento atual do projeto', fields: ['Qual é a etapa atual do projeto?', 'Qual é o percentual aproximado de conclusão?', 'Quais são as próximas etapas?'], items: ['As datas previstas estão atualizadas?'] },
    { id: 's6', t: '6. Fluxo de Sustentação', items: ['Plantão ativo (Go Live + 7)', 'Abertura de chamado (Go Live + 15)', 'Tombado sustentação (Go Live + 21)'] },
    { id: 's7', t: '7. Chamados de Sustentação', items: ['Existem chamados de sustentação em aberto?', 'Existem chamados classificados como impeditivos para Go-Live?', 'Existem chamados classificados como impeditivos para TEP?', 'Existem chamados críticos sem previsão de solução?', 'Existe algum chamado que precisa ser acompanhado diretamente durante a implantação?'], notes: IMPED },
    { id: 's8', t: '8. Chamados de Produto', items: ['Existem chamados de Produto em aberto?', 'Existem chamados impeditivos para Go-Live?', 'Existem chamados impeditivos para TEP?', 'Existem correções de Produto aguardando desenvolvimento?', 'Existe previsão de entrega para os chamados críticos?'], notes: IMPED },
    { id: 's9', t: '9. Infraestrutura', items: ['Existem chamados de Infraestrutura em aberto?', 'Existem chamados impeditivos para Go-Live?', 'Existem chamados impeditivos para TEP?', 'Os ambientes necessários estão disponíveis?', 'Os acessos necessários estão liberados?', 'Existem pendências de infraestrutura que podem impactar o cronograma?'], notes: IMPED },
    { id: 's10', t: '10. Go / No Go', items: ['A reunião de Go / No Go já foi realizada?', 'O Gerente de Projeto participou?', 'O Analista de Implantação participou?', 'Os principais riscos foram apresentados?', 'Os impeditivos foram avaliados?', 'Existe definição formal de Go / No Go?', 'Existem ações pendentes após a reunião?'], decision: true, notes: ['Pendências'] },
    { id: 's11', t: '11. Mapa de riscos e impeditivos', d: 'Antes de iniciar a atuação no projeto:', items: ['É de conhecimento algum impeditivo para o Go-Live?', 'Existem riscos que podem comprometer o cronograma?', 'Existem dependências de outras áreas?', 'Existem dependências do cliente?', 'Existem dependências de terceiros/fornecedores?', 'Existem integrações ou desenvolvimentos críticos pendentes?', 'Existe algum ponto que ainda não possui responsável definido?'] }
  ];
  const CHK_TOTAL = CHK.reduce((n, s) => n + (s.items ? s.items.length : 0), 0);
  const CHK_KEYS = CHK.flatMap(s => (s.items || []).map((_, i) => `${s.id}_${i}`));
  const CHK_NAME = 'Checklist de Geração de Valor';
  const ATIVIDADES = ['Agenda de valor com o cliente', 'Preparação de agenda', 'Checklist de Geração de Valor', 'Acompanhamento / follow-up',
    'Reunião interna', 'Análise de chamados', 'Treinamento', 'Documentação / relatório', 'Outros'];
  const MARCOS = [
    { k: 'p', l: 'P', n: 'Plantão', off: 7, chk: 's6_0', cor: '#2563C9' },
    { k: 'c', l: 'C', n: 'Chamado', off: 15, chk: 's6_1', cor: '#F2A900' },
    { k: 't', l: 'T', n: 'Tombado', off: 21, chk: 's6_2', cor: '#12945A' }
  ];
  const OPS = ['Após 18h', 'Aos finais de semana', 'Na madrugada', 'E-commerce', 'Outras'];
  const SEGS = ['Bronze', 'Silver', 'Gold', 'Platinum'];
  const BALDES = ['Tarefas pendentes', 'Em andamento', 'Concluídas'];
  const TIPOS = ['Observação', 'Pendência', 'Risco', 'Feedback do cliente', 'Agenda realizada'];
  const ICON_TASK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M8.5 12.5l2.3 2.3 4.7-4.8"/></svg>';
  const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5l1.8 1.8L9 5"/><path d="M4 12.5l1.8 1.8L9 11"/><path d="M4 18.5l1.8 1.8L9 17"/><path d="M12.5 7h7.5M12.5 13h7.5M12.5 19h7.5"/></svg>';
  const ICON_NOTE ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/></svg>';

  const OPEN = [
    { q: 'O que levou a empresa a escolher o KMM5? Essa necessidade já está sendo atendida?', p: 'O que ainda falta para considerar essa dor resolvida?', c: 'a-red' },
    { q: 'Hoje, como a empresa avalia o sistema de forma geral?', p: 'Quais pontos mais ajudaram e quais ainda incomodam no dia a dia?', c: 'a-orange' },
    { q: 'Como estão funcionando as integrações com os demais sistemas e parceiros?', p: 'Existe alguma integração com falha, pendente de entrega ou pouco utilizada?', c: 'a-teal' },
    { q: 'Como foram os treinamentos? O conteúdo foi adequado ao perfil de cada usuário?', p: 'Há alguma área, rotina ou usuário novo que precisa de reforço?', c: 'a-blue' },
    { q: 'Existe algum processo interno que ainda gera dificuldade e não foi resolvido?', p: 'Qual o impacto disso na operação hoje e quem é afetado?', c: 'a-navy' }
  ];
  const CHECK = [
    { t: 'Dados e BIs', q: 'Os relatórios e BIs atendem às necessidades de acompanhamento da operação e da gestão?', c: 'a-red' },
    { t: 'Emissão', q: 'O processo de emissão de documentos (CT-e, MDF-e e demais) está fluindo sem dificuldades?', c: 'a-orange' },
    { t: 'Financeiro', q: 'As rotinas financeiras no sistema (contas a pagar, contas a receber e faturamento) estão em dia?', c: 'a-teal' },
    { t: 'Fluxo de carga', q: 'O fluxo de carga, com as tabelas de frete, trouxe mais clareza ao controle de receitas e despesas?', c: 'a-blue' },
    { t: 'Ocorrências', q: 'A equipe está utilizando o registro de ocorrências no dia a dia?', c: 'a-red' },
    { t: 'Atendimentos', q: 'A equipe está utilizando o módulo de atendimentos?', c: 'a-orange' },
    { t: 'Recebimento', q: 'Algum fluxo de recebimento de cargas já foi automatizado?', c: 'a-teal' },
    { t: 'Ganho percebido', q: 'Já é possível perceber ganhos com o uso do sistema? Quais?', c: 'a-blue' },
    { t: 'Expectativa', q: 'A expectativa que motivou a compra do sistema está sendo atendida até aqui?', c: 'a-navy' }
  ];
  const OPTS = ['Sim', 'Parcialmente', 'Não'];
  const STATUS = ['Não iniciado', 'Em andamento', 'Concluído'];
  const ORIGENS = ['Pergunta aberta 1 (motivo da compra)', 'Pergunta aberta 2 (percepção geral)', 'Pergunta aberta 3 (integrações)',
    'Pergunta aberta 4 (treinamentos)', 'Pergunta aberta 5 (processos internos)'].concat(CHECK.map(c => 'Checklist: ' + c.t)).concat(['Outro']);

  /* ================================================================ utilidades */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pad = n => String(n).padStart(2, '0');
  const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayISO = () => isoOf(new Date());
  const parseISO = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const addDays = (v, n) => { const d = parseISO(v); if (!d) return ''; d.setDate(d.getDate() + n); return isoOf(d); };
  const fmtShort = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : ''; };
  const fmtLong = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (v || ''); };
  const fmtTs = v => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
  const daysSince = v => { const d = parseISO(v); if (!d) return null; return Math.round((parseISO(todayISO()) - d) / 86400000); };
  const clone = v => JSON.parse(JSON.stringify(v));
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }

  /* ================================================================ API */
  const ME = { id: '', username: '', name: '', role: 'user' };
  async function api(path, opts) {
    const { method = 'GET', body } = opts || {};
    let res;
    try {
      res = await fetch(path, {
        method, credentials: 'same-origin', keepalive: !!(opts && opts.keepalive),
        headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-GV': '1' },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (e) { const err = new Error('Sem conexão com o servidor.'); err.status = 0; throw err; }
    if (res.status === 401) { location.href = '/login'; const err = new Error('Sessão expirada.'); err.status = 401; throw err; }
    let data = null;
    if (res.status !== 204) { try { data = await res.json(); } catch (e) { data = null; } }
    if (!res.ok) { const err = new Error((data && data.error) || 'Erro ao comunicar com o servidor.'); err.status = res.status; throw err; }
    return data;
  }
  const syncEl = $('#syncState');
  const SYNC = { loading: 'Carregando…', saving: 'Salvando…', saved: 'Tudo salvo', error: 'Sem conexão. Tentando de novo…' };
  function setSync(s) { syncEl.dataset.s = s; syncEl.textContent = SYNC[s]; }

  /* ================================================================ estado */
  let state = { clients: [], boardUpdated: null };
  function blankClient() {
    return { nome: '', col: 'iniciacao', etapa: '', gl: '', o2: '', o2ok: false, o3: '', o3ok: false, inicio: '', lider: '',
      motivo: '', churn: false, seg: '', ops: [], opsOutro: '', implantador: '', respValor: '', fase: '', produto: 'KMM5',
      crono: {}, check: {}, ctext: {}, decisao: '', tarefas: [],
      marcos: { p: { on: false, data: '' }, c: { on: false, data: '' }, t: { on: false, data: '' } } };
  }
  function fromRow(r) {
    const c = Object.assign(blankClient(), clone(r.data || {}));
    MARCOS.forEach(m => { if (!c.marcos[m.k]) c.marcos[m.k] = { on: false, data: '' }; });
    if (!Array.isArray(c.tarefas)) c.tarefas = [];
    if (!Array.isArray(c.ops)) c.ops = [];
    c.id = r.id; c._pos = Number(r.pos) || 0; c._ver = r.version; c._by = r.updated_by; c._at = r.updated_at; c._notes = r.notes || 0;
    return c;
  }
  const byId = id => state.clients.find(c => c.id === id);
  const active = () => state.clients.filter(c => !c.concluido);
  const concluded = () => state.clients.filter(c => c.concluido);
  const sortClients = () => state.clients.sort((a, b) => a._pos - b._pos);

  // fila de alterações por cliente (envia só os campos alterados)
  const pending = new Map();
  let flushTimer = null, flushing = false;
  function touch(c, keys, pos) {
    const p = pending.get(c.id) || { patch: {} };
    keys.forEach(k => { p.patch[k] = clone(c[k]); });
    if (pos != null) p.pos = pos;
    pending.set(c.id, p);
    state.boardUpdated = new Date().toISOString();
    scheduleFlush();
  }
  function scheduleFlush(ms) { clearTimeout(flushTimer); setSync('saving'); flushTimer = setTimeout(flush, ms == null ? 450 : ms); }
  async function flush() {
    if (flushing) { scheduleFlush(300); return; }
    flushing = true;
    let failed = false;
    try {
      for (const [id, p] of Array.from(pending)) {
        pending.delete(id);
        try {
          const row = await api(`/api/clients/${encodeURIComponent(id)}`, { method: 'PATCH', body: p });
          const c = byId(id);
          if (c) { c._ver = row.version; c._at = row.updated_at; c._by = row.updated_by; c._pos = Number(row.pos); }
        } catch (e) {
          if (e.status === 404) { removeLocal(id); toast(e.message); continue; }
          if (e.status === 400 || e.status === 413) { toast(e.message); continue; }
          const again = pending.get(id) || { patch: {} };
          pending.set(id, { patch: Object.assign({}, p.patch, again.patch), pos: again.pos != null ? again.pos : p.pos });
          failed = true; break;
        }
      }
    } finally {
      flushing = false;
      if (failed) { setSync('error'); clearTimeout(flushTimer); flushTimer = setTimeout(flush, 5000); }
      else if (pending.size) scheduleFlush(300);
      else if (!qaDirty) setSync('saved');
    }
  }
  function removeLocal(id) {
    state.clients = state.clients.filter(c => c.id !== id);
    if (cur && cur.id === id && drawer.open) drawer.close();
    if (activeTab === 'clientes') renderBoard();
  }

  /* ================================================================ abas */
  const TABS = ['roteiro', 'perguntas', 'clientes', 'concluidos', 'tempo'];
  let activeTab = 'roteiro';
  function showTab(name, focus) {
    if (!TABS.includes(name)) name = 'roteiro';
    activeTab = name;
    $$('.tab').forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    if (name === 'clientes') renderBoard();
    if (name === 'perguntas') { fillQaSelect(); $$('#panel-perguntas textarea').forEach(grow); }
    if (name === 'concluidos') { renderConcluded(); loadTimeSummary(); }
    if (name === 'tempo') loadReport();
    if (focus) $('#tab-' + name).focus();
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));
  $('.tabs').addEventListener('keydown', e => {
    const i = TABS.indexOf(document.activeElement.dataset.tab); if (i < 0) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); showTab(TABS[(i + 1) % TABS.length], true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); showTab(TABS[(i + TABS.length - 1) % TABS.length], true); }
  });
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

  $('#btnLogout').addEventListener('click', async () => {
    await Promise.allSettled([flush(), flushQa()]);
    try { await api('/api/account?op=logout', { method: 'POST', body: {} }); } catch (e) { /* segue para o login */ }
    location.href = '/login';
  });

  /* ================================================================ conta: trocar senha e usuários */
  $$('dialog.modal [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

  const dlgPw = $('#dlgPassword'), pwForm = $('#pwForm');
  $('#btnPassword').addEventListener('click', () => { pwForm.reset(); $('#pw-err').textContent = ''; dlgPw.showModal(); $('#pw-cur').focus(); });
  pwForm.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#pw-err'), btn = $('#pw-save');
    const current = $('#pw-cur').value, password = $('#pw-new').value;
    if (!current) { err.textContent = 'Informe a senha atual.'; $('#pw-cur').focus(); return; }
    if (password.length < 8) { err.textContent = 'A nova senha precisa ter pelo menos 8 caracteres.'; $('#pw-new').focus(); return; }
    if (password !== $('#pw-new2').value) { err.textContent = 'As senhas não são iguais.'; $('#pw-new2').focus(); return; }
    err.textContent = ''; btn.disabled = true;
    try {
      await api('/api/account?op=password', { method: 'POST', body: { current, password } });
      dlgPw.close(); toast('Senha alterada.');
    } catch (e2) { err.textContent = e2.message; }
    finally { btn.disabled = false; }
  });

  const dlgUs = $('#dlgUsers');
  let users = [];
  const ROLE_N = { admin: 'Administrador', user: 'Usuário' };
  const isMark = c => c.charCodeAt(0) >= 0x300 && c.charCodeAt(0) <= 0x36f; // acentos soltos depois do NFD
  const loginName = v => Array.from(v.normalize('NFD')).filter(c => !isMark(c)).join('').trim().toLowerCase();
  function userRow(u) {
    const self = u.id === ME.id;
    return `<tr data-id="${esc(u.id)}" class="${u.active ? '' : 'off'}">
      <td><b>${esc(u.name)}</b>${self ? ' <span class="tag">você</span>' : ''}</td>
      <td>${esc(u.username)}</td>
      <td><select class="ctl" data-act="role" aria-label="Perfil de ${esc(u.name)}">${Object.keys(ROLE_N).map(r => `<option value="${r}"${r === u.role ? ' selected' : ''}>${ROLE_N[r]}</option>`).join('')}</select></td>
      <td><span class="tag${u.active ? ' on' : ''}">${u.active ? 'Ativo' : 'Inativo'}</span></td>
      <td>${u.last_login ? esc(fmtTs(u.last_login)) : '—'}</td>
      <td><div class="us-actions">
        <button type="button" class="btn btn-sm" data-act="rename">Editar nome</button>
        ${self ? '' : `<button type="button" class="btn btn-sm" data-act="reset">Redefinir senha</button>
        <button type="button" class="btn btn-sm${u.active ? ' btn-danger' : ''}" data-act="toggle">${u.active ? 'Desativar' : 'Reativar'}</button>`}
      </div></td></tr>`;
  }
  function renderUsers() {
    $('#usRows').innerHTML = users.length ? users.map(userRow).join('') : '<tr><td colspan="6" class="loading">Nenhum usuário.</td></tr>';
  }
  async function loadUsers() {
    try { users = await api('/api/users'); renderUsers(); }
    catch (e) { $('#usRows').innerHTML = `<tr><td colspan="6" class="loading">${esc(e.message)}</td></tr>`; }
  }
  async function patchUser(body) {
    try {
      const u = await api('/api/users', { method: 'PATCH', body });
      users = users.map(x => x.id === u.id ? u : x); renderUsers(); return u;
    } catch (e) { toast(e.message); renderUsers(); return null; }
  }
  $('#btnUsers').addEventListener('click', () => { $('#usNew').reset(); $('#un-err').textContent = ''; dlgUs.showModal(); loadUsers(); });

  $('#usNew').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#un-err'), btn = $('#un-save');
    const body = { name: $('#un-name').value.trim(), username: loginName($('#un-user').value), password: $('#un-pass').value, role: $('#un-role').value };
    if (!body.name) { err.textContent = 'Informe o nome.'; $('#un-name').focus(); return; }
    if (!/^[a-z0-9._-]{3,40}$/.test(body.username)) { err.textContent = 'Usuário: de 3 a 40 letras, números, ponto, hífen ou sublinhado, sem espaços.'; $('#un-user').focus(); return; }
    if (body.password.length < 8) { err.textContent = 'A senha inicial precisa ter pelo menos 8 caracteres.'; $('#un-pass').focus(); return; }
    err.textContent = ''; btn.disabled = true;
    try {
      const u = await api('/api/users', { method: 'POST', body });
      users.push(u); renderUsers(); $('#usNew').reset(); $('#un-name').focus();
      toast(`Usuário ${u.username} criado.`);
    } catch (e2) { err.textContent = e2.message; }
    finally { btn.disabled = false; }
  });

  $('#usRows').addEventListener('change', e => {
    if (e.target.dataset.act !== 'role') return;
    patchUser({ id: e.target.closest('tr').dataset.id, role: e.target.value }).then(u => { if (u) toast('Perfil alterado.'); });
  });
  $('#usRows').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT') return;
    const tr = b.closest('tr'), u = users.find(x => x.id === tr.dataset.id); if (!u) return;
    const box = $('.us-actions', tr);
    if (b.dataset.act === 'toggle') {
      if (u.active && !confirm(`Desativar ${u.name}? A pessoa não vai mais conseguir entrar. O histórico dela continua no app.`)) return;
      patchUser({ id: u.id, active: !u.active }).then(r => { if (r) toast(r.active ? 'Usuário reativado.' : 'Usuário desativado.'); });
    } else if (b.dataset.act === 'reset') {
      box.innerHTML = `<input class="ctl" type="text" data-new-pass placeholder="Nova senha (mín. 8)" minlength="8" autocomplete="off" aria-label="Nova senha de ${esc(u.name)}">
        <button type="button" class="btn btn-sm btn-primary" data-act="resetSave">Salvar</button>
        <button type="button" class="btn btn-sm" data-act="resetCancel">Cancelar</button>`;
      $('[data-new-pass]', box).focus();
    } else if (b.dataset.act === 'rename') {
      box.innerHTML = `<input class="ctl" type="text" data-new-name maxlength="60" autocomplete="off" aria-label="Novo nome de ${esc(u.name)}">
        <button type="button" class="btn btn-sm btn-primary" data-act="renameSave">Salvar</button>
        <button type="button" class="btn btn-sm" data-act="resetCancel">Cancelar</button>`;
      const inp = $('[data-new-name]', box); inp.value = u.name; inp.select();
    } else if (b.dataset.act === 'renameSave') {
      const name = $('[data-new-name]', box).value.trim();
      if (!name) { toast('Informe o nome.'); return; }
      patchUser({ id: u.id, name }).then(r => {
        if (!r) return;
        toast('Nome alterado.');
        if (r.id === ME.id) { ME.name = r.name; $('#whoName').textContent = r.name; }
      });
    } else if (b.dataset.act === 'resetCancel') {
      renderUsers();
    } else if (b.dataset.act === 'resetSave') {
      const pw = $('[data-new-pass]', box).value;
      if (pw.length < 8) { toast('A nova senha precisa ter pelo menos 8 caracteres.'); return; }
      patchUser({ id: u.id, password: pw }).then(r => { if (r) toast(`Senha de ${r.name} redefinida.`); });
    }
  });
  $('#usRows').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('[data-new-pass]')) { e.preventDefault(); $('[data-act="resetSave"]', e.target.closest('tr')).click(); }
    if (e.key === 'Enter' && e.target.matches('[data-new-name]')) { e.preventDefault(); $('[data-act="renameSave"]', e.target.closest('tr')).click(); }
  });

  /* ================================================================ roteiro */
  function journeyHTML(active, asButtons) {
    return STAGES.map(s => {
      const tag = asButtons ? 'button' : 'div';
      const attrs = asButtons ? ` type="button" data-fase="${s.id}" aria-pressed="${s.id === active}"` : '';
      const hl = (active ? s.id === active : s.id === 'handoff') ? ' hl' : '';
      return `<${tag} class="stage${hl}"${attrs}><b>${esc(s.n)}</b><span class="when">${esc(s.w) || '&nbsp;'}</span><span class="what">${esc(s.d)}</span><span class="who">${esc(s.o)}</span></${tag}>`;
    }).join('');
  }
  $('#journeyStatic').innerHTML = journeyHTML(null, false);
  $$('[data-icon="task"]').forEach(el => { el.innerHTML = ICON_TASK; });
  $$('[data-icon="note"]').forEach(el => { el.innerHTML = ICON_NOTE; });
  $$('[data-icon="check"]').forEach(el => { el.innerHTML = ICON_CHECK; });

  /* ================================================================ perguntas e respostas */
  $('#f-etapa').innerHTML = '<option value="">Selecione</option>' + STAGES.map(s => `<option>${esc(s.n)}</option>`).join('');
  $('#openList').innerHTML = OPEN.map((o, i) => `
    <div class="card ${o.c}">
      <div class="q-top"><span class="q-num">${i + 1}</span><h3>${esc(o.q)}</h3></div>
      <p class="probe"><b>Para aprofundar:</b> ${esc(o.p)}</p>
      <div class="field"><label class="lbl" for="open-${i}">Anotações</label>
        <textarea class="ctl" id="open-${i}" data-key="open_${i}" data-lines="3" rows="3"></textarea></div>
    </div>`).join('');
  $('#checkList').innerHTML = CHECK.map((c, i) => `
    <div class="card check-row ${c.c}" data-idx="${i}">
      <span class="tema">${esc(c.t)}</span>
      <span class="pergunta" id="cq-${i}">${esc(c.q)}</span>
      <div class="seg" role="radiogroup" aria-labelledby="cq-${i}">
        ${OPTS.map(o => `<label><input type="radio" name="chk_${i}" value="${o}"><span>${o}</span></label>`).join('')}
      </div>
      <div class="comment">
        <input class="ctl" type="text" data-key="chkc_${i}" data-lines="1" aria-label="Comentário: ${esc(c.t)}" placeholder="Comentário">
        <button type="button" class="btn-link to-gap" data-idx="${i}">Adicionar aos gaps</button>
      </div>
    </div>`).join('');

  let gaps = [];
  let qaKey = 'draft';
  try { qaKey = localStorage.getItem('gv-qa-key') || 'draft'; } catch (e) { qaKey = 'draft'; }
  let qaDirty = false, qaTimer = null, qaLoading = false;
  const gapBody = $('#gapBody');

  function renderGaps(list) {
    list = list || gaps;
    gapBody.innerHTML = list.map((g, i) => `
      <tr data-i="${i}">
        <td><input class="ctl" data-g="gap" type="text" value="${esc(g.gap)}" aria-label="Gap ${i + 1}"></td>
        <td><select class="ctl" data-g="origem" aria-label="Origem do gap ${i + 1}"><option value="">Selecione</option>${ORIGENS.map(o => `<option${o === g.origem ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></td>
        <td><input class="ctl" data-g="resp" type="text" value="${esc(g.resp)}" aria-label="Responsável do gap ${i + 1}"></td>
        <td><input class="ctl" data-g="prazo" type="date" value="${esc(g.prazo)}" aria-label="Prazo do gap ${i + 1}"></td>
        <td><select class="ctl" data-g="status" aria-label="Status do gap ${i + 1}">${g.status === '' ? '<option value="" selected></option>' : ''}${STATUS.map(s => `<option${s === (g.status ?? STATUS[0]) ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
        <td><button type="button" class="rm" aria-label="Remover gap ${i + 1}" data-rm="${i}">×</button></td>
      </tr>`).join('');
    $('#gapEmpty').style.display = list.length ? 'none' : '';
  }
  function addGap(g) {
    gaps.push(Object.assign({ gap: '', origem: '', resp: '', prazo: '', status: STATUS[0] }, g || {}));
    renderGaps(); saveQa();
    const last = gapBody.querySelector('tr:last-child input'); if (last) last.focus();
  }
  gapBody.addEventListener('input', e => { const tr = e.target.closest('tr'); if (!tr) return; gaps[+tr.dataset.i][e.target.dataset.g] = e.target.value; saveQa(); });
  gapBody.addEventListener('change', e => { if (e.target.tagName !== 'SELECT') return; const tr = e.target.closest('tr'); if (!tr) return; gaps[+tr.dataset.i][e.target.dataset.g] = e.target.value; saveQa(); });
  gapBody.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; gaps.splice(+b.dataset.rm, 1); renderGaps(); saveQa(); });
  $('#btnAddGap').addEventListener('click', () => addGap());

  function refreshAttention() {
    $$('.check-row').forEach(row => {
      const v = (row.querySelector('input[type=radio]:checked') || {}).value;
      const att = v === 'Não' || v === 'Parcialmente';
      row.classList.toggle('attention', att);
      row.querySelector('.comment .ctl').placeholder = att ? 'Qual o motivo? Quem citou?' : 'Comentário';
    });
  }
  $('#checkList').addEventListener('click', e => {
    const b = e.target.closest('.to-gap'); if (!b) return;
    const i = +b.dataset.idx;
    const comment = $(`[data-key="chkc_${i}"]`).value.trim();
    addGap({ gap: comment || CHECK[i].t, origem: 'Checklist: ' + CHECK[i].t });
    toast('Gap adicionado ao encerramento.');
  });

  function collectQa() {
    const data = { fields: {}, radios: {}, gaps: clone(gaps), savedAt: Date.now() };
    $$('#panel-perguntas [data-key]').forEach(el => { data.fields[el.dataset.key] = el.value; });
    $$('#checkList .seg input:checked').forEach(el => { data.radios[el.name] = el.value; });
    return data;
  }
  function saveQa() {
    if (qaLoading) return;
    qaDirty = true; setSync('saving');
    clearTimeout(qaTimer); qaTimer = setTimeout(flushQa, 800);
  }
  async function flushQa() {
    clearTimeout(qaTimer);
    if (!qaDirty) return;
    qaDirty = false;
    const key = qaKey, data = collectQa();
    try {
      await api('/api/qa?id=' + encodeURIComponent(key), { method: 'PUT', body: { data } });
      if (!pending.size && !qaDirty) setSync('saved');
    } catch (e) {
      if (e.status === 400 || e.status === 413) { toast(e.message); return; }
      qaDirty = true; setSync('error'); qaTimer = setTimeout(flushQa, 5000);
    }
  }
  function fillQaForm(data, key) {
    qaLoading = true;
    data = data || { fields: {}, radios: {}, gaps: [] };
    $$('#panel-perguntas [data-key]').forEach(el => { el.value = (data.fields || {})[el.dataset.key] || ''; });
    $$('#checkList .seg input').forEach(el => { el.checked = (data.radios || {})[el.name] === el.value; });
    gaps = Array.isArray(data.gaps) ? clone(data.gaps) : [];
    if (key !== 'draft') {
      const c = byId(key);
      if (c) {
        if (!$('#f-cliente').value) $('#f-cliente').value = c.nome;
        if (!$('#f-produtos').value && c.produto) $('#f-produtos').value = c.produto;
        if (!$('#f-analista').value) $('#f-analista').value = c.respValor || ME.name;
      }
    }
    renderGaps(); refreshAttention(); $$('#panel-perguntas textarea').forEach(t => { t.style.height = ''; grow(t); });
    qaLoading = false;
  }
  async function loadQa(key) {
    await flushQa();
    qaKey = key;
    try { localStorage.setItem('gv-qa-key', key); } catch (e) { /* sem armazenamento */ }
    const sel = $('#qaClient');
    sel.disabled = true;
    try {
      const r = await api('/api/qa?id=' + encodeURIComponent(key));
      if (qaKey !== key) return;
      fillQaForm(r && r.data, key);
      $('#qaStatus').textContent = r && r.updated_by ? `Última edição por ${r.updated_by} em ${fmtTs(r.updated_at)}. Salvo automaticamente para o time.` : 'As respostas são salvas automaticamente e ficam disponíveis para todo o time.';
    } catch (e) { toast(e.message); }
    finally { sel.disabled = false; }
  }
  function fillQaSelect() {
    const sel = $('#qaClient');
    const opts = ['<option value="draft">Rascunho pessoal (sem cliente)</option>'].concat(
      state.clients.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(c => `<option value="${esc(c.id)}">${esc(c.nome || 'Sem nome')}</option>`));
    sel.innerHTML = opts.join('');
    if (qaKey !== 'draft' && !byId(qaKey)) { qaKey = 'draft'; }
    sel.value = qaKey;
  }
  $('#qaClient').addEventListener('change', async e => {
    const key = e.target.value;
    await loadQa(key);
    toast(key === 'draft' ? 'Rascunho aberto.' : 'Agenda de ' + ((byId(key) || {}).nome || '') + ' aberta.');
  });
  $('#panel-perguntas').addEventListener('input', e => { if (e.target.matches('[data-key]')) saveQa(); if (e.target.tagName === 'TEXTAREA') grow(e.target); });
  $('#panel-perguntas').addEventListener('change', e => {
    if (e.target.matches('.seg input')) { refreshAttention(); saveQa(); }
    else if (e.target.tagName === 'SELECT' && e.target.matches('[data-key]')) saveQa();
  });
  function grow(t) { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
  $('#btnClear').addEventListener('click', () => {
    if (!confirm('Limpar todas as respostas desta agenda? A limpeza vale para todo o time.')) return;
    $$('#panel-perguntas [data-key]').forEach(el => { el.value = ''; });
    $$('#checkList .seg input').forEach(el => { el.checked = false; });
    gaps = []; renderGaps(); refreshAttention(); saveQa();
    $$('#panel-perguntas textarea').forEach(t => { t.style.height = ''; });
    toast('Respostas apagadas.');
  });

  // impressão: campos viram texto
  function valueOf(el) {
    if (el.tagName === 'SELECT') return el.value ? el.options[el.selectedIndex].text : '';
    if (el.type === 'date') return fmtLong(el.value);
    return el.value.trim();
  }
  function syncPrint() {
    if (!gaps.length) renderGaps([0, 1, 2].map(() => ({ gap: '', origem: '', resp: '', prazo: '', status: '' })));
    $$('#panel-perguntas .ctl').forEach(el => {
      if (el.id === 'qaClient') return;
      let pv = el.nextElementSibling;
      if (!pv || !pv.classList.contains('pv')) { pv = document.createElement('div'); pv.className = 'pv'; el.after(pv); }
      const v = valueOf(el);
      pv.textContent = v || '\u00a0';
      pv.className = 'pv' + (v ? '' : ' empty lines-' + (el.dataset.lines || '1'));
    });
    $$('[data-mirror]').forEach(el => {
      const src = $(`[data-key="${el.dataset.mirror}"]`);
      const v = src ? valueOf(src) : '';
      el.textContent = v ? (el.dataset.prefix || '') + v : '';
    });
  }
  window.addEventListener('beforeprint', syncPrint);
  window.addEventListener('afterprint', () => { if (!gaps.length) renderGaps(); });
  $('#btnPrint').addEventListener('click', () => { syncPrint(); window.print(); });

  /* ================================================================ painel de clientes */
  function marcosHTML(c, buttons) {
    return MARCOS.map(m => {
      const v = c.marcos[m.k] || {}, on = !!v.on;
      const tip = `${m.n} (GL+${m.off})` + (on ? (v.data ? ` marcado em ${fmtLong(v.data)}` : ' marcado') : ' não marcado');
      if (!buttons) return on ? `<i class="dot ${m.k}" title="${tip}">${m.l}</i>` : '';
      return `<button type="button" class="dot ${on ? m.k : 'off'}" data-marco="${m.k}" aria-pressed="${on}" title="${tip}. Clique para ${on ? 'desmarcar' : 'marcar'}." aria-label="${m.n}: ${on ? 'marcado' : 'não marcado'}">${m.l}</button>`;
    }).join('');
  }
  function syncCheckFromMarcos(c) {
    MARCOS.forEach(m => { const on = !!(c.marcos[m.k] || {}).on; if (on) c.check[m.chk] = 'sim'; else if (c.check[m.chk] === 'sim') c.check[m.chk] = ''; });
  }
  function setMarco(c, k, on, data) {
    const m = c.marcos[k] || (c.marcos[k] = { on: false, data: '' });
    m.on = on;
    if (data !== undefined) m.data = data;
    else if (on && !m.data) m.data = todayISO();
    syncCheckFromMarcos(c);
  }
  const openTasks = c => c.tarefas.filter(t => t.balde !== 'Concluídas').length;
  function chkIcon(c) {
    const s = chkStatus(c);
    const txt = s.state === 'done' ? '✓' : s.state === 'part' ? `${s.n}/${CHK_TOTAL}` : '—';
    const tip = s.state === 'done' ? `${CHK_NAME} feito` : s.state === 'part' ? `${CHK_NAME} em andamento: ${s.n} de ${CHK_TOTAL} itens` : `${CHK_NAME} não iniciado`;
    return `<span class="chk-ic ${s.state}" title="${tip}" aria-label="${tip}">${ICON_CHECK}${txt}</span>`;
  }
  function iconsHTML(c) {
    const out = [chkIcon(c)];
    if (c.tarefas.length) {
      const o = openTasks(c);
      out.push(`<span class="${o ? 'open' : ''}" title="${o ? o + ' tarefa(s) em aberto de ' + c.tarefas.length : 'Todas as ' + c.tarefas.length + ' tarefa(s) concluídas'}">${ICON_TASK}${o || '✓'}</span>`);
    }
    if (c._notes) out.push(`<span class="note-ic" title="${c._notes} apontamento(s)">${ICON_NOTE}${c._notes}</span>`);
    return `<div class="kicons">${out.join('')}</div>`;
  }
  function dateSpan(v, ok, emptyTxt) {
    if (ok) return '<span class="ok">OK</span>';
    if (!v) return emptyTxt || '—';
    const d = daysSince(v);
    return `<span class="${d != null && d >= 0 ? 'ok' : 'late'}">${fmtShort(v)}</span>`;
  }
  // Checklist feito = todos os itens respondidos (Sim, Não ou N/A).
  const chkProgress = c => CHK_KEYS.filter(k => (c.check || {})[k]).length;
  function chkStatus(c) {
    const n = chkProgress(c);
    return { n, state: n >= CHK_TOTAL ? 'done' : n > 0 ? 'part' : 'none' };
  }
  const chkLabel = c => { const s = chkStatus(c); return s.state === 'done' ? 'Checklist feito' : s.state === 'part' ? `Checklist ${s.n}/${CHK_TOTAL}` : 'Checklist não iniciado'; };
  function cardHTML(c) {
    const col = COL[c.col] || COLS[0];
    const lines = [];
    col.show.forEach(f => {
      if (f === 'etapa') lines.push(`Etapa: <b>${esc(c.etapa) || '—'}</b>`);
      if (f === 'gl') lines.push(`Go Live: ${c.gl ? dateSpan(c.gl) : '<b>a definir</b>'}`);
      if (f === 'o2') lines.push(`Onda 2: ${dateSpan(c.o2, c.o2ok)}`);
      if (f === 'o3') lines.push(`Onda 3: ${dateSpan(c.o3, c.o3ok)}`);
      if (f === 'inicio') lines.push(`Início: <b>${c.inicio ? fmtShort(c.inicio) : '—'}</b>`);
      if (f === 'lider') lines.push(`Líder: <b>${esc(c.lider) || '—'}</b>`);
      if (f === 'motivo') lines.push(`<span style="color:var(--text)">${esc(c.motivo) || '—'}</span>`);
    });
    const anyOn = MARCOS.some(m => (c.marcos[m.k] || {}).on);
    const badges = (col.pct || c.gl || anyOn) ? marcosHTML(c, true) : '';
    const churn = c.churn ? '<i class="churn warn" title="Risco churn" aria-label="Risco churn"></i>' : '';
    return `<div class="kcard" draggable="true" data-id="${esc(c.id)}" style="--cac:${col.ac}">
      <span class="badges">${badges}</span><button type="button" class="nm-btn" aria-label="Abrir ficha de ${esc(c.nome)}, ${esc(col.n)}"><span class="nm">${esc(c.nome) || 'Sem nome'}</span></button>${lines.join('<br>')}${iconsHTML(c)}${churn}</div>`;
  }
  function renderBoard() {
    const q = ($('#search').value || '').trim().toLowerCase();
    const cf = $('#chkFilter').value;
    const chkOk = c => { const s = chkStatus(c).state; return !cf || (cf === 'pend' ? s !== 'done' : s === cf); };
    sortClients();
    $('#board').innerHTML = COLS.map(col => {
      const list = active().filter(c => c.col === col.id);
      const shown = list.filter(c => (!q || (c.nome || '').toLowerCase().includes(q)) && chkOk(c));
      return `<div class="col${col.wide ? ' wide' : ''}" style="--cbg:${col.bg};--cfg:${col.fg}">
        <div class="col-head"><b>${esc(col.n)}</b> <span>(${list.length})</span><small>${esc(col.s)}</small></div>
        <div class="col-body" data-col="${col.id}">${shown.map(cardHTML).join('') || (q || cf ? '' : '<div class="drop-hint">Arraste um card para cá</div>')}</div>
      </div>`;
    }).join('');
    const n = id => active().filter(c => c.col === id).length;
    const impl = ['iniciacao', 'onda1', 'golive', 'onda2', 'onda3'].reduce((s, id) => s + n(id), 0);
    const upd = state.boardUpdated ? new Date(state.boardUpdated) : new Date();
    $('#boardSum').innerHTML = `Atualizado em <b>${pad(upd.getDate())}/${pad(upd.getMonth() + 1)}/${upd.getFullYear()}</b> &nbsp;|&nbsp; ${impl} em implantação + ${n('cabotagem')} cabotagem &nbsp;|&nbsp; ${n('semtep')} sem TEP &nbsp;|&nbsp; ${n('congelado')} congelados`;
  }
  $('#search').addEventListener('input', renderBoard);
  $('#chkFilter').addEventListener('change', renderBoard);

  function autoNote(c, txt) {
    api('/api/notes', { method: 'POST', body: { client_id: c.id, tipo: 'Observação', txt, auto: true } })
      .then(row => { if (cur && cur.id === c.id && Array.isArray(cur._apont)) cur._apont.unshift(row); })
      .catch(() => { /* registro automático: falha silenciosa */ });
  }

  // arrastar e soltar
  let dragId = null;
  const board = $('#board');
  board.addEventListener('dragstart', e => {
    const card = e.target.closest('.kcard'); if (!card) return;
    dragId = card.dataset.id; card.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId);
  });
  board.addEventListener('dragend', () => { dragId = null; $$('.kcard.dragging').forEach(c => c.classList.remove('dragging')); $$('.col-body.over').forEach(b => b.classList.remove('over')); });
  board.addEventListener('dragover', e => {
    const body = e.target.closest('.col-body'); if (!body || !dragId) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    $$('.col-body.over').forEach(b => { if (b !== body) b.classList.remove('over'); });
    body.classList.add('over');
  });
  board.addEventListener('dragleave', e => { const body = e.target.closest('.col-body'); if (body && !body.contains(e.relatedTarget)) body.classList.remove('over'); });
  board.addEventListener('drop', e => {
    const body = e.target.closest('.col-body'); if (!body || !dragId) return;
    e.preventDefault();
    const c = byId(dragId); if (!c) return;
    const target = body.dataset.col;
    const before = $$('.kcard:not(.dragging)', body).find(el => { const r = el.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 && (!body.closest('.wide') || e.clientX < r.right); });
    const colList = active().filter(x => x.col === target && x !== c).sort((a, b) => a._pos - b._pos);
    let pos;
    if (before) {
      const b = byId(before.dataset.id), i = colList.indexOf(b), prev = colList[i - 1];
      pos = prev ? (prev._pos + b._pos) / 2 : b._pos - 1000;
    } else {
      const last = colList[colList.length - 1];
      pos = last ? last._pos + 1000 : Math.max(0, ...state.clients.map(x => x._pos)) + 1000;
    }
    const from = c.col;
    c.col = target; c._pos = pos;
    touch(c, ['col'], pos);
    if (from !== target) autoNote(c, `Status alterado de ${COL[from].n} para ${COL[target].n}.`);
    renderBoard();
    toast(`${c.nome} movido para ${COL[target].n}.`);
  });
  board.addEventListener('click', e => {
    const card = e.target.closest('.kcard'); if (!card) return;
    const mk = e.target.closest('[data-marco]');
    if (mk) {
      const c = byId(card.dataset.id), k = mk.dataset.marco, on = !(c.marcos[k] || {}).on;
      setMarco(c, k, on); touch(c, ['marcos', 'check']); renderBoard();
      const again = $(`.kcard[data-id="${CSS.escape(c.id)}"] [data-marco="${k}"]`); if (again) again.focus();
      toast(`${MARCOS.find(x => x.k === k).n} ${on ? 'marcado' : 'desmarcado'} em ${c.nome}.`);
      return;
    }
    openDrawer(card.dataset.id);
  });

  $('#btnNewClient').addEventListener('click', async () => {
    try {
      const row = await api('/api/clients', { method: 'POST', body: { data: { nome: 'Novo cliente' } } });
      const c = fromRow(row);
      state.clients.push(c); renderBoard(); openDrawer(c.id, 'resumo', true);
    } catch (e) { toast(e.message); }
  });

  // backup: exportar / importar
  $('#btnExport').addEventListener('click', async () => {
    try {
      await flush();
      const data = await api('/api/backup');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `geracao-de-valor-${todayISO()}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('Backup exportado.');
    } catch (e) { toast(e.message); }
  });
  $('#btnImport').addEventListener('click', () => $('#fileImport').click());
  $('#fileImport').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = async () => {
      e.target.value = '';
      let d;
      try { d = JSON.parse(r.result); } catch (err) { alert('O arquivo não é um JSON válido.'); return; }
      if (!Array.isArray(d.clients)) { alert('O arquivo não é um backup deste painel.'); return; }
      if (!confirm(`Importar ${d.clients.length} clientes? Todos os dados atuais do time serão substituídos pelos do arquivo, inclusive os registros de tempo.`)) return;
      try {
        await flush();
        const res = await api('/api/backup', { method: 'POST', body: d });
        await reloadAll();
        toast(`${res.clients} clientes importados.`);
      } catch (err) { alert('Não foi possível importar: ' + err.message); }
    };
    r.readAsText(f);
  });

  /* ================================================================ ficha do cliente */
  const drawer = $('#drawer');
  let cur = null, curTab = 'resumo';
  const DTABS = [['resumo', 'Resumo'], ['jornada', 'Jornada e cronograma'], ['checklist', 'Checklist'], ['tarefas', 'Tarefas'], ['apont', 'Apontamentos'], ['agenda', 'Agenda de valor'], ['tempo', 'Tempo']];

  function openDrawer(id, tab, focusName) {
    cur = byId(id); if (!cur) return;
    curTab = tab || 'resumo';
    cur._apont = null;
    renderDrawer();
    if (!drawer.open) drawer.showModal();
    if (focusName) { const n = $('#drName'); n.focus(); n.select(); }
    loadNotes(cur);
  }
  async function loadNotes(c) {
    try {
      const list = await api('/api/notes?client=' + encodeURIComponent(c.id));
      if (cur !== c) return;
      c._apont = list; c._notes = list.filter(a => !a.auto).length;
      if (curTab === 'apont' || curTab === 'resumo') renderBody();
      refreshMeta();
    } catch (e) { toast(e.message); }
  }
  drawer.addEventListener('close', () => {
    cur = null; flush(); renderBoard(); poll(true);
    if (activeTab === 'concluidos') renderConcluded();
  });
  drawer.addEventListener('click', e => { if (e.target === drawer) drawer.close(); });

  function metaHTML(c) {
    const col = COL[c.col];
    return `${c.concluido ? `<span class="status-chip" style="--cbg:var(--ok);--cfg:#fff">Concluído${c.conclusao ? ' em ' + fmtLong(c.conclusao) : ''}</span>` : ''}
      <span class="status-chip" style="--cbg:${col.bg};--cfg:${col.fg}">${esc(col.n)}</span>
      ${c.churn ? '<span class="status-chip" style="--cbg:var(--red);--cfg:#fff">Risco churn</span>' : ''}
      ${marcosHTML(c, false)}
      <span class="status-chip chk-${chkStatus(c).state}">${chkLabel(c)}</span><span>${openTasks(c)} tarefa(s) em aberto</span><span>${c._notes} apontamento(s)</span>
      ${c._by ? `<span>Última alteração: ${esc(c._by)}, ${fmtTs(c._at)}</span>` : ''}`;
  }
  function renderDrawer() {
    const c = cur;
    drawer.innerHTML = `<div class="dr-wrap">
      <div class="dr-head">
        <div class="dr-top">
          <input class="dr-name" id="drName" value="${esc(c.nome)}" aria-label="Nome do cliente" data-f="nome" maxlength="300">
          <button type="button" class="btn btn-sm" data-act="qa">Abrir agenda de valor</button>
          <button type="button" class="btn btn-sm" data-act="timeStart">Iniciar atividade</button>
          ${c.concluido ? '<button type="button" class="btn btn-sm" data-act="reopen">Reabrir projeto</button>' : '<button type="button" class="btn btn-sm btn-primary" data-act="conclude">Concluir projeto</button>'}
          <button type="button" class="btn btn-sm btn-danger" data-act="del">Excluir</button>
          <button type="button" class="btn btn-sm" data-act="close" aria-label="Fechar ficha">Fechar</button>
        </div>
        <div class="dr-meta" id="drMeta">${metaHTML(c)}</div>
        ${c.concluido ? `<div class="done-note">Projeto concluído${c.conclusao ? ' em ' + fmtLong(c.conclusao) : ''}. Ele aparece na aba Concluídos e não fica mais no painel.</div>` : ''}
        <div id="drRemote"></div>
        <div class="dr-tabs" role="tablist" aria-label="Seções da ficha">
          ${DTABS.map(([k, n]) => `<button class="dr-tab" role="tab" data-dtab="${k}" aria-selected="${k === curTab}">${n}</button>`).join('')}
        </div>
      </div>
      <div class="dr-body" id="drBody">${drawerBody(c)}</div></div>`;
    afterBody();
  }
  function renderBody() { if (!cur) return; $('#drBody').innerHTML = drawerBody(cur); afterBody(); }
  function afterBody() { if (curTab === 'agenda' && cur) loadAgenda(cur); if (curTab === 'tempo' && cur) loadClientTime(cur); }
  function refreshMeta() { if (cur && $('#drMeta')) $('#drMeta').innerHTML = metaHTML(cur); }
  function showRemoteNotice(row) {
    const box = $('#drRemote'); if (!box) return;
    box.innerHTML = `<div class="remote-note"><span><b>${esc(row.updated_by)}</b> alterou este cliente em ${fmtTs(row.updated_at)}.</span><button type="button" class="btn btn-sm" data-act="reload">Ver alterações</button></div>`;
  }

  const inp = (f, label, val, type) => `<div><label class="lbl" for="d-${f}">${label}</label><input class="ctl" id="d-${f}" data-f="${f}" type="${type || 'text'}" value="${esc(val)}"></div>`;
  const sel = (f, label, val, opts) => `<div><label class="lbl" for="d-${f}">${label}</label><select class="ctl" id="d-${f}" data-f="${f}"><option value="">Selecione</option>${opts.map(o => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select></div>`;
  function marcosForm(c) {
    return MARCOS.map(m => {
      const v = c.marcos[m.k] || {};
      const ref = c.gl ? `Referência: ${fmtLong(addDays(c.gl, m.off))} (GL+${m.off})` : `Referência: GL+${m.off} (defina o Go Live)`;
      return `<div class="marco${v.on ? ' on' : ''}" style="--mc:${m.cor}">
        <label class="marco-top"><input type="checkbox" data-marco-on="${m.k}"${v.on ? ' checked' : ''}><i class="dot ${v.on ? m.k : 'off'}" aria-hidden="true">${m.l}</i>${m.n}</label>
        <div class="ref">${ref}</div>
        <label class="lbl" for="mk-${m.k}">Data do marco</label>
        <input class="ctl" type="date" id="mk-${m.k}" data-marco-data="${m.k}" value="${esc(v.data)}">
      </div>`;
    }).join('');
  }
  function noteCard(a, i) {
    const accent = a.tipo === 'Risco' ? 'a-red' : a.tipo === 'Pendência' ? 'a-orange' : a.tipo === 'Feedback do cliente' ? 'a-teal' : a.auto ? 'a-navy' : 'a-blue';
    return `<div class="card ${accent}">
      <div class="when">${fmtTs(a.ts)} · ${esc(a.auto ? 'Registro automático' : a.tipo)}${a.autor ? ' · ' + esc(a.autor) : ''}</div>
      <div class="txt">${esc(a.txt)}</div>
      ${i != null ? `<button type="button" class="rm del" data-lrm="${esc(a.id)}" aria-label="Excluir apontamento">×</button>` : ''}</div>`;
  }

  function drawerBody(c) {
    if (curTab === 'resumo') {
      const last = (c._apont || []).find(a => !a.auto);
      const ds = daysSince(c.gl);
      return `
        <div class="kpis">
          <div class="kpi"><div class="v">${c.gl ? fmtLong(c.gl) : '—'}</div><div class="l">Go Live</div></div>
          <div class="kpi"><div class="v">${ds == null ? '—' : Math.abs(ds) + ' dias'}</div><div class="l">${ds != null && ds < 0 ? 'Até o Go Live' : 'Desde o Go Live'}</div></div>
          <div class="kpi"><div class="v">${chkStatus(c).state === 'done' ? 'Feito ✓' : chkProgress(c) + '/' + CHK_TOTAL}</div><div class="l">${CHK_NAME}</div></div>
          <div class="kpi"><div class="v">${openTasks(c)}</div><div class="l">Tarefas em aberto</div></div>
        </div>
        <div class="card a-blue" style="margin-bottom:16px">
          <h3>Marcos de sustentação</h3>
          <p style="color:var(--muted);font-size:13.5px;margin-bottom:12px">Marque o que o cliente já teve e a data em que aconteceu. A referência é calculada a partir do Go Live.</p>
          <div class="marcos" id="drMarcos">${marcosForm(c)}</div>
        </div>
        <div class="card a-navy">
          <div class="form-grid">
            ${sel('col', 'Status no painel', c.col, COLS.map(x => [x.id, x.n]))}
            ${inp('etapa', 'Etapa atual', c.etapa)}
            ${sel('seg', 'Segmentação', c.seg, SEGS)}
            ${inp('produto', 'Produto(s)', c.produto)}
            ${inp('implantador', 'Implantador / gerente de projeto', c.implantador)}
            ${inp('respValor', 'Responsável Valor', c.respValor)}
            ${inp('lider', 'Líder', c.lider)}
            ${inp('inicio', 'Início do projeto', c.inicio, 'date')}
            ${inp('gl', 'Go Live', c.gl, 'date')}
            <div><label class="lbl" for="d-o2">Onda 2</label><input class="ctl" id="d-o2" data-f="o2" type="date" value="${esc(c.o2)}"><label class="inline-check"><input type="checkbox" data-f="o2ok"${c.o2ok ? ' checked' : ''}> Concluída (OK)</label></div>
            <div><label class="lbl" for="d-o3">Onda 3</label><input class="ctl" id="d-o3" data-f="o3" type="date" value="${esc(c.o3)}"><label class="inline-check"><input type="checkbox" data-f="o3ok"${c.o3ok ? ' checked' : ''}> Concluída (OK)</label></div>
            <div><span class="lbl">Risco</span><label class="inline-check" style="min-height:40px;margin:0"><input type="checkbox" data-f="churn"${c.churn ? ' checked' : ''}> Risco de churn</label></div>
            <div class="span3"><label class="lbl" for="d-motivo">Motivo de congelamento / observação do card</label><textarea class="ctl" id="d-motivo" data-f="motivo" rows="2">${esc(c.motivo)}</textarea></div>
          </div>
        </div>
        <div class="card a-orange" style="margin-top:16px">
          <h3>Último apontamento</h3>
          ${c._apont === null ? '<p style="color:var(--muted)">Carregando…</p>' : last ? `<div class="when" style="font-size:12px;color:var(--muted);font-weight:700">${fmtTs(last.ts)} · ${esc(last.tipo)}${last.autor ? ' · ' + esc(last.autor) : ''}</div><p style="white-space:pre-wrap;margin-top:4px">${esc(last.txt)}</p>` : '<p style="color:var(--muted)">Nenhum apontamento ainda.</p>'}
          <button type="button" class="btn-link" data-dtab-go="apont">Ver todos os apontamentos</button>
        </div>`;
    }
    if (curTab === 'jornada') {
      return `
        <div class="sec-head"><h2 style="font-size:20px">Fase da Ativação de Valor</h2><p>Clique na etapa em que o cliente está.</p></div>
        <div class="journey" id="drJourney">${journeyHTML(c.fase || 'none', true)}</div>
        <div class="sec-head" style="margin-top:28px"><h2 style="font-size:20px">Cronograma</h2></div>
        <table class="tbl"><thead><tr><th>Etapa</th><th>Data prevista</th><th>Implantador</th><th>Responsável Valor</th></tr></thead><tbody>
        ${CRONO.map((e, i) => { const r = c.crono[i] || {}; return `<tr><td class="etp">${i + 1}. ${esc(e)}</td>
          <td><input class="ctl" type="date" data-crono="${i}" data-k="data" value="${esc(r.data)}" aria-label="Data prevista: ${esc(e)}"></td>
          <td><input class="ctl" type="text" data-crono="${i}" data-k="impl" value="${esc(r.impl)}" aria-label="Implantador: ${esc(e)}"></td>
          <td><input class="ctl" type="text" data-crono="${i}" data-k="resp" value="${esc(r.resp)}" aria-label="Responsável Valor: ${esc(e)}"></td></tr>`; }).join('')}
        </tbody></table>`;
    }
    if (curTab === 'checklist') {
      return `<div class="sec-head"><h2 style="font-size:20px">${CHK_NAME}</h2><p>Checklist com o cliente/projeto. <span id="chkCount">${chkProgress(c)}</span> de ${CHK_TOTAL} itens respondidos; ele fica como <b>feito</b> quando todos tiverem resposta (Sim, Não ou N/A). Use “+ tarefa” para transformar um item em tarefa da ficha.</p></div>` +
        CHK.map((s, si) => {
          const items = s.items || [];
          const done = items.filter((_, i) => c.check[`${s.id}_${i}`]).length;
          let inner = s.d ? `<p class="desc">${esc(s.d)}</p>` : '';
          if (s.special === 'classif') {
            inner += `<span class="lbl">Qual é a segmentação do cliente?</span><div class="opts" style="margin-bottom:14px">${SEGS.map(g => `<label class="opt"><input type="radio" name="dseg" data-f="seg" value="${g}"${c.seg === g ? ' checked' : ''}> ${g}</label>`).join('')}</div>
              <span class="lbl">Quais são as principais operações/processos do cliente? O cliente possui operação:</span>
              <div class="opts">${OPS.map(o => `<label class="opt"><input type="checkbox" data-op="${esc(o)}"${c.ops.includes(o) ? ' checked' : ''}> ${esc(o)}</label>`).join('')}</div>
              <div style="margin-top:10px"><label class="lbl" for="d-opsOutro">Outras operações</label><input class="ctl" id="d-opsOutro" data-f="opsOutro" value="${esc(c.opsOutro)}"></div>`;
          }
          (s.fields || []).forEach((f, i) => { inner += `<div style="margin-bottom:10px"><label class="lbl" for="ct-${s.id}-f${i}">${esc(f)}</label><input class="ctl" id="ct-${s.id}-f${i}" data-ct="${s.id}_f${i}" value="${esc(c.ctext[s.id + '_f' + i])}"></div>`; });
          items.forEach((it, i) => {
            const k = `${s.id}_${i}`, v = c.check[k] || '';
            inner += `<div class="chk-item"><span id="lb-${k}">${esc(it)}</span>
              <div class="seg sm" role="radiogroup" aria-labelledby="lb-${k}">${[['sim', 'Sim'], ['nao', 'Não'], ['na', 'N/A']].map(([val, t]) => `<label><input type="radio" name="ck_${k}" data-ck="${k}" value="${val}"${v === val ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
              <button type="button" class="btn-link" data-task="${esc(it)}">+ tarefa</button></div>`;
          });
          if (s.decision) inner += `<span class="lbl" style="margin-top:12px">Decisão</span><div class="opts">${['GO', 'NO GO', 'GO condicionado a pendências'].map(g => `<label class="opt"><input type="radio" name="ddec" data-f="decisao" value="${g}"${c.decisao === g ? ' checked' : ''}> ${g}</label>`).join('')}</div>`;
          if (s.notes) inner += `<div class="chk-notes">${s.notes.map((n, i) => `<div><label class="lbl" for="ct-${s.id}-n${i}">${esc(n)}</label><textarea class="ctl" id="ct-${s.id}-n${i}" data-ct="${s.id}_n${i}" rows="2">${esc(c.ctext[s.id + '_n' + i])}</textarea></div>`).join('')}</div>`;
          return `<details class="card chk-sec a-${['red', 'orange', 'teal', 'blue', 'navy'][si % 5]}"${si < 2 ? ' open' : ''}><summary>${esc(s.t)}${items.length ? `<span class="prog">${done}/${items.length}</span>` : ''}</summary>${inner}</details>`;
        }).join('');
    }
    if (curTab === 'tarefas') {
      return `<div class="sec-head"><h2 style="font-size:20px">Tarefas</h2><p>Pendências do cliente com responsável e data. Itens do checklist também podem virar tarefa.</p></div>
        <div class="task-add">
          <input class="ctl" id="tNew" placeholder="Descreva a tarefa" aria-label="Nova tarefa" maxlength="500">
          <input class="ctl" id="tWho" placeholder="Atribuído a" aria-label="Atribuído a" maxlength="100">
          <input class="ctl" id="tDate" type="date" aria-label="Data de conclusão">
          <button type="button" class="btn btn-primary" data-act="addTask">Adicionar</button>
        </div>
        ${c.tarefas.length ? `<table class="tbl"><thead><tr><th>Tarefa</th><th>Atribuído a</th><th>Data de conclusão</th><th>Balde</th><th><span class="sr">Remover</span></th></tr></thead><tbody>
        ${c.tarefas.map((t, i) => `<tr data-ti="${i}">
          <td><input class="ctl" data-tk="txt" value="${esc(t.txt)}" aria-label="Tarefa ${i + 1}"></td>
          <td><input class="ctl" data-tk="quem" value="${esc(t.quem)}" aria-label="Atribuído a, tarefa ${i + 1}"></td>
          <td><input class="ctl" type="date" data-tk="data" value="${esc(t.data)}" aria-label="Data de conclusão, tarefa ${i + 1}"></td>
          <td><select class="ctl" data-tk="balde" aria-label="Balde, tarefa ${i + 1}">${BALDES.map(b => `<option${b === t.balde ? ' selected' : ''}>${b}</option>`).join('')}</select></td>
          <td><button type="button" class="rm" data-trm="${i}" aria-label="Remover tarefa ${i + 1}">×</button></td></tr>`).join('')}
        </tbody></table>` : '<div class="empty">Nenhuma tarefa cadastrada.</div>'}`;
    }
    if (curTab === 'apont') {
      return `<div class="sec-head"><h2 style="font-size:20px">Apontamentos</h2><p>Registre o que foi percebido nas conversas com o cliente. O mais recente aparece primeiro e o autor é registrado automaticamente.</p></div>
        <div class="card a-red log-form">
          <div><label class="lbl" for="aTipo">Tipo</label><select class="ctl" id="aTipo">${TIPOS.map(t => `<option>${t}</option>`).join('')}</select></div>
          <div><span class="lbl">Autor</span><div style="padding:10px 0;font-weight:700;color:var(--title)">${esc(ME.name)}</div></div>
          <div class="full"><label class="lbl" for="aTxt">Apontamento</label><textarea class="ctl" id="aTxt" rows="3" maxlength="5000"></textarea></div>
          <div class="full"><button type="button" class="btn btn-primary" data-act="addLog">Registrar apontamento</button></div>
        </div>
        <div class="log">${c._apont === null ? '<div class="loading">Carregando apontamentos…</div>' : c._apont.length ? c._apont.map((a, i) => noteCard(a, i)).join('') : '<div class="empty">Nenhum apontamento ainda.</div>'}</div>`;
    }
    if (curTab === 'agenda') return '<div id="agendaBox" class="loading">Carregando agenda de valor…</div>';
    if (curTab === 'tempo') return '<div id="timeBox" class="loading">Carregando registros de tempo…</div>';
    return '';
  }

  async function loadAgenda(c) {
    let r;
    try { r = await api('/api/qa?id=' + encodeURIComponent(c.id)); } catch (e) { toast(e.message); return; }
    const box = $('#agendaBox'); if (!box || cur !== c || curTab !== 'agenda') return;
    box.className = '';
    const qa = r && r.data;
    if (!qa) { box.innerHTML = `<div class="empty">Nenhuma agenda de valor registrada para este cliente.<br><br><button type="button" class="btn btn-primary" data-act="qa">Iniciar agenda de valor</button></div>`; return; }
    const f = qa.fields || {}, rd = qa.radios || {}, g = Array.isArray(qa.gaps) ? qa.gaps : [];
    const tally = OPTS.map(o => [o, Object.values(rd).filter(v => v === o).length]);
    box.innerHTML = `<div class="sec-head"><h2 style="font-size:20px">Agenda de valor${f.data ? ' de ' + fmtLong(f.data) : ''}</h2>
        <p>${f.analista ? 'Conduzida por ' + esc(f.analista) + '. ' : ''}Última edição por ${esc(r.updated_by || '—')} em ${fmtTs(r.updated_at)}.</p></div>
      <div class="kpis">${tally.map(([o, n]) => `<div class="kpi"><div class="v">${n}</div><div class="l">${o}</div></div>`).join('')}<div class="kpi"><div class="v">${g.length}</div><div class="l">Gaps registrados</div></div></div>
      <h3 style="color:var(--title)">Perguntas abertas</h3>
      <div class="ans-list">${OPEN.map((o, i) => `<div class="ans"><b>${i + 1}. ${esc(o.q)}</b><span></span><span class="c" style="white-space:pre-wrap">${esc(f['open_' + i]) || 'Sem anotação.'}</span></div>`).join('')}</div>
      <h3 style="color:var(--title);margin-top:20px">Checklist</h3>
      <div class="ans-list">${CHECK.map((q, i) => { const v = rd['chk_' + i]; const cls = OPTS.includes(v) ? v : ''; return `<div class="ans"><b>${esc(q.t)}</b>${v ? `<span class="tagv ${cls}">${esc(v)}</span>` : '<span class="tagv">Sem resposta</span>'}${f['chkc_' + i] ? `<span class="c">${esc(f['chkc_' + i])}</span>` : ''}</div>`; }).join('')}</div>
      <h3 style="color:var(--title);margin-top:20px">Gaps</h3>
      ${g.length ? `<table class="tbl"><thead><tr><th>Gap</th><th>Origem</th><th>Responsável</th><th>Prazo</th><th>Status</th></tr></thead><tbody>${g.map(x => `<tr><td>${esc(x.gap)}</td><td>${esc(x.origem)}</td><td>${esc(x.resp)}</td><td>${fmtLong(x.prazo)}</td><td>${esc(x.status)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Nenhum gap registrado.</div>'}
      <p style="margin-top:18px"><button type="button" class="btn btn-primary" data-act="qa">Abrir no Perguntas e Respostas</button></p>`;
  }

  // eventos da ficha
  drawer.addEventListener('click', async e => {
    if (!cur) return;
    const t = e.target;
    const tab = t.closest('[data-dtab]') || t.closest('[data-dtab-go]');
    if (tab) {
      curTab = tab.dataset.dtab || tab.dataset.dtabGo;
      $$('.dr-tab', drawer).forEach(b => b.setAttribute('aria-selected', b.dataset.dtab === curTab));
      renderBody();
      const b = $(`[data-dtab="${curTab}"]`, drawer); if (b) b.focus();
      return;
    }
    const act = t.closest('[data-act]');
    if (act) {
      const a = act.dataset.act, c = cur;
      if (a === 'close') drawer.close();
      if (a === 'reload') {
        try { await flush(); const row = await api('/api/clients/' + encodeURIComponent(c.id)); const keepNotes = c._apont; Object.assign(c, fromRow(row)); c._apont = keepNotes; renderDrawer(); toast('Ficha atualizada.'); } catch (err) { toast(err.message); }
      }
      if (a === 'del') {
        if (!confirm(`Excluir o projeto ${c.nome}? Os apontamentos, a agenda de valor e os registros de tempo dele também serão excluídos, para todo o time. Para tirar o projeto do painel sem perder nada, use “Concluir projeto”.`)) return;
        try { pending.delete(c.id); await api('/api/clients/' + encodeURIComponent(c.id), { method: 'DELETE', body: {} }); removeLocal(c.id); toast('Projeto excluído.'); }
        catch (err) { toast(err.message); }
      }
      if (a === 'qa') {
        const id = c.id; drawer.close();
        showTab('perguntas'); $('#qaClient').value = id; await loadQa(id); window.scrollTo(0, 0);
      }
      if (a === 'conclude') openConclude(c);
      if (a === 'reopen') {
        if (!confirm(`Reabrir o projeto ${c.nome}? Ele volta para o painel, na coluna ${COL[c.col].n}.`)) return;
        c.concluido = false; touch(c, ['concluido']);
        autoNote(c, 'Projeto reaberto.');
        renderDrawer(); toast(`${c.nome} voltou para o painel.`);
      }
      if (a === 'timeStart') openTimeDialog('start', { client_id: c.id });
      if (a === 'timeManual') openTimeDialog('manual', { client_id: c.id });
      if (a === 'tEdit') { const en = (c._time || []).find(x => x.id === act.dataset.id); if (en) openTimeDialog('edit', en); }
      if (a === 'addTask') {
        const txt = $('#tNew').value.trim(); if (!txt) { $('#tNew').focus(); return; }
        c.tarefas.push({ id: 't' + Date.now().toString(36), txt, quem: $('#tWho').value.trim(), data: $('#tDate').value, balde: BALDES[0] });
        touch(c, ['tarefas']); renderBody(); refreshMeta(); $('#tNew').focus();
      }
      if (a === 'addLog') {
        const txt = $('#aTxt').value.trim(); if (!txt) { $('#aTxt').focus(); return; }
        act.disabled = true;
        try {
          const row = await api('/api/notes', { method: 'POST', body: { client_id: c.id, tipo: $('#aTipo').value, txt } });
          if (!Array.isArray(c._apont)) c._apont = [];
          c._apont.unshift(row); c._notes += 1;
          renderBody(); refreshMeta(); toast('Apontamento registrado.');
        } catch (err) { act.disabled = false; toast(err.message); }
      }
      return;
    }
    const fase = t.closest('[data-fase]');
    if (fase) { cur.fase = cur.fase === fase.dataset.fase ? '' : fase.dataset.fase; touch(cur, ['fase']); $('#drJourney').innerHTML = journeyHTML(cur.fase || 'none', true); return; }
    const task = t.closest('[data-task]');
    if (task) { cur.tarefas.push({ id: 't' + Date.now().toString(36), txt: task.dataset.task, quem: '', data: '', balde: BALDES[0] }); touch(cur, ['tarefas']); refreshMeta(); toast('Tarefa criada na aba Tarefas.'); return; }
    const trm = t.closest('[data-trm]');
    if (trm) { cur.tarefas.splice(+trm.dataset.trm, 1); touch(cur, ['tarefas']); renderBody(); refreshMeta(); return; }
    const lrm = t.closest('[data-lrm]');
    if (lrm) {
      if (!confirm('Excluir este apontamento para todo o time?')) return;
      try {
        await api('/api/notes?id=' + encodeURIComponent(lrm.dataset.lrm), { method: 'DELETE', body: {} });
        const i = cur._apont.findIndex(a => a.id === lrm.dataset.lrm);
        if (i >= 0) { if (!cur._apont[i].auto) cur._notes = Math.max(0, cur._notes - 1); cur._apont.splice(i, 1); }
        renderBody(); refreshMeta();
      } catch (err) { toast(err.message); }
    }
  });
  function onField(e) {
    if (!cur) return;
    const t = e.target, c = cur;
    if (t.dataset.f) {
      const f = t.dataset.f, before = c[f];
      c[f] = t.type === 'checkbox' ? t.checked : t.value;
      if (f === 'col') {
        if (!c.col) { c.col = before || 'iniciacao'; t.value = c.col; }
        if (c.col !== before) autoNote(c, `Status alterado de ${COL[before].n} para ${COL[c.col].n}.`);
      }
      if (f === 'nome') { const o = $(`#qaClient option[value="${CSS.escape(c.id)}"]`); if (o) o.textContent = c.nome; }
      touch(c, [f]);
      if (['col', 'churn', 'gl'].includes(f)) refreshMeta();
      if (f === 'gl' && $('#drMarcos')) $('#drMarcos').innerHTML = marcosForm(c);
      return;
    }
    if (t.dataset.marcoOn) { setMarco(c, t.dataset.marcoOn, t.checked); touch(c, ['marcos', 'check']); $('#drMarcos').innerHTML = marcosForm(c); refreshMeta(); return; }
    if (t.dataset.marcoData) {
      const k = t.dataset.marcoData;
      setMarco(c, k, !!t.value || !!(c.marcos[k] || {}).on, t.value); touch(c, ['marcos', 'check']);
      const box = t.closest('.marco'); box.classList.toggle('on', c.marcos[k].on);
      $(`[data-marco-on="${k}"]`, box).checked = c.marcos[k].on;
      $('.dot', box).className = 'dot ' + (c.marcos[k].on ? k : 'off');
      refreshMeta(); return;
    }
    if (t.dataset.crono != null) { const i = t.dataset.crono; c.crono[i] = Object.assign({}, c.crono[i], { [t.dataset.k]: t.value }); touch(c, ['crono']); return; }
    if (t.dataset.ck) {
      const mk = MARCOS.find(m => m.chk === t.dataset.ck);
      if (mk) { setMarco(c, mk.k, t.value === 'sim'); }
      c.check[t.dataset.ck] = t.value;
      touch(c, mk ? ['check', 'marcos'] : ['check']);
      refreshMeta();
      if ($('#chkCount')) $('#chkCount').textContent = chkProgress(c);
      const det = t.closest('details'); const p = det && det.querySelector('.prog');
      if (p) p.textContent = `${$$('.chk-item input:checked', det).length}/${$$('.chk-item', det).length}`;
      return;
    }
    if (t.dataset.ct) { c.ctext[t.dataset.ct] = t.value; touch(c, ['ctext']); return; }
    if (t.dataset.op) { const o = t.dataset.op; c.ops = c.ops.filter(x => x !== o); if (t.checked) c.ops.push(o); touch(c, ['ops']); return; }
    const tr = t.closest('[data-ti]');
    if (tr && t.dataset.tk) { c.tarefas[+tr.dataset.ti][t.dataset.tk] = t.value; touch(c, ['tarefas']); if (t.dataset.tk === 'balde') refreshMeta(); }
  }
  const isChoice = el => el.type === 'radio' || el.type === 'checkbox' || el.tagName === 'SELECT';
  drawer.addEventListener('input', e => { if (!isChoice(e.target)) onField(e); });
  drawer.addEventListener('change', e => { if (isChoice(e.target)) onField(e); });
  drawer.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.target.id === 'tNew' || e.target.id === 'tWho')) { e.preventDefault(); $('[data-act="addTask"]', drawer).click(); }
  });

  /* ================================================================ concluir projeto */
  const dlgCc = $('#dlgConclude');
  let ccClient = null;
  function openConclude(c) {
    ccClient = c;
    $('#cc-date').value = todayISO();
    $('#cc-obs').value = c.conclusaoObs || '';
    $('#cc-err').textContent = '';
    const warn = [];
    const o = openTasks(c); if (o) warn.push(`${o} tarefa(s) em aberto`);
    if (chkStatus(c).state !== 'done') warn.push(`${CHK_NAME.toLowerCase()} ${chkStatus(c).state === 'none' ? 'não iniciado' : 'incompleto (' + chkProgress(c) + '/' + CHK_TOTAL + ')'}`);
    $('#ccInfo').innerHTML = `<b>${esc(c.nome)}</b> sai do painel e passa para a aba Concluídos. A ficha, os apontamentos e o tempo registrado continuam guardados, e dá para reabrir depois.` +
      (warn.length ? `<br><span style="color:var(--orange);font-weight:700">Atenção: ${esc(warn.join(' e '))}.</span>` : '');
    dlgCc.showModal(); $('#cc-date').focus();
  }
  $('#ccForm').addEventListener('submit', e => {
    e.preventDefault();
    const c = ccClient; if (!c) return;
    const date = $('#cc-date').value;
    if (!date) { $('#cc-err').textContent = 'Informe a data de conclusão.'; $('#cc-date').focus(); return; }
    const obs = $('#cc-obs').value.trim();
    c.concluido = true; c.conclusao = date; c.conclusaoObs = obs;
    touch(c, ['concluido', 'conclusao', 'conclusaoObs']);
    autoNote(c, `Projeto concluído em ${fmtLong(date)}.` + (obs ? ` ${obs}` : ''));
    dlgCc.close();
    if (cur === c && drawer.open) renderDrawer();
    if (activeTab === 'clientes') renderBoard();
    toast(`${c.nome} foi para a aba Concluídos.`);
  });

  /* ================================================================ aba Concluídos */
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const cState = { closedGroups: new Set(), openRows: new Set() };
  let timeSummary = {};
  async function loadTimeSummary() {
    try {
      const rows = await api('/api/time?summary=1');
      timeSummary = Object.fromEntries(rows.map(r => [r.client_id, r.segundos]));
      if (activeTab === 'concluidos') renderConcluded();
    } catch (e) { /* o resumo de horas é opcional */ }
  }
  function cGroupOf(c, mode) {
    if (mode === 'mes') { const k = (c.conclusao || '').slice(0, 7); return [k || '0', k ? `${MESES[+k.slice(5, 7) - 1]} de ${k.slice(0, 4)}` : 'Sem data de conclusão']; }
    if (mode === 'ano') { const k = (c.conclusao || '').slice(0, 4); return [k || '0', k || 'Sem data de conclusão']; }
    if (mode === 'resp') { const r = (c.respValor || '').trim(); return [r ? '1' + r.toLowerCase() : '0', r || 'Sem responsável definido']; }
    return ['all', 'Todos os projetos concluídos'];
  }
  function cRowHTML(c) {
    const col = COL[c.col] || COLS[0], secs = timeSummary[c.id] || 0;
    const info = [['Status no painel', esc(col.n)], ['Go Live', c.gl ? fmtLong(c.gl) : '—'], ['Implantador / GP', esc(c.implantador) || '—'], ['Segmentação', esc(c.seg) || '—'],
      ['Produto(s)', esc(c.produto) || '—'], ['Tarefas em aberto', openTasks(c)], ['Apontamentos', c._notes], [CHK_NAME, chkLabel(c)]];
    return `<details class="crow" data-id="${esc(c.id)}"${cState.openRows.has(c.id) ? ' open' : ''}>
      <summary><span class="nm">${esc(c.nome) || 'Sem nome'}</span>
        <span>${c.conclusao ? 'Concluído em ' + fmtLong(c.conclusao) : '<span class="mut">Sem data</span>'}</span>
        <span class="hide-sm mut">${esc(c.respValor) || '—'}</span>
        <span class="hide-sm">${secs ? fmtDur(secs) + ' registradas' : '<span class="mut">Sem tempo registrado</span>'}</span>
        <span class="kicons" style="margin:0">${chkIcon(c)}</span></summary>
      <div class="crow-body">
        <div class="crow-info">${info.map(([l, v]) => `<div><span class="lbl">${l}</span>${v}</div>`).join('')}</div>
        ${c.conclusaoObs ? `<div><span class="lbl">Observação de encerramento</span><div class="crow-obs">${esc(c.conclusaoObs)}</div></div>` : ''}
        <div class="crow-actions">
          <button type="button" class="btn btn-sm btn-primary" data-copen="${esc(c.id)}">Abrir ficha</button>
          <button type="button" class="btn btn-sm" data-ctime="${esc(c.id)}">Ver tempo</button>
          <button type="button" class="btn btn-sm" data-creopen="${esc(c.id)}">Reabrir projeto</button>
        </div>
      </div></details>`;
  }
  function renderConcluded() {
    const q = ($('#cSearch').value || '').trim().toLowerCase();
    const mode = $('#cGroup').value;
    const all = concluded();
    const list = all.filter(c => !q || (c.nome || '').toLowerCase().includes(q) || (c.respValor || '').toLowerCase().includes(q))
      .sort((a, b) => (b.conclusao || '').localeCompare(a.conclusao || '') || (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    const groups = new Map();
    list.forEach(c => { const [k, label] = cGroupOf(c, mode); if (!groups.has(k)) groups.set(k, { label, items: [] }); groups.get(k).items.push(c); });
    const keys = Array.from(groups.keys()).sort((a, b) => mode === 'resp' ? a.localeCompare(b, 'pt-BR') : b.localeCompare(a));
    const month = todayISO().slice(0, 7), year = todayISO().slice(0, 4);
    const hours = all.reduce((s, c) => s + (timeSummary[c.id] || 0), 0);
    $('#cKpis').innerHTML = [[all.length, 'Projetos concluídos'], [all.filter(c => (c.conclusao || '').startsWith(month)).length, 'Concluídos neste mês'],
      [all.filter(c => (c.conclusao || '').startsWith(year)).length, 'Concluídos neste ano'], [hours ? fmtDur(hours) : '—', 'Tempo registrado nos concluídos']]
      .map(([v, l]) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
    $('#cSum').textContent = all.length ? 'Ao concluir, o projeto sai do painel e fica aqui com a ficha, os apontamentos e o tempo registrado. Clique em um projeto para ver os detalhes.' : '';
    $('#cList').innerHTML = !all.length ? '<div class="empty">Nenhum projeto concluído ainda. Abra a ficha de um projeto na aba Clientes e clique em “Concluir projeto”.</div>'
      : !list.length ? '<div class="empty">Nenhum projeto concluído encontrado na busca.</div>'
      : keys.map(k => { const g = groups.get(k); return `<details class="cgroup" data-g="${esc(k)}"${cState.closedGroups.has(k) ? '' : ' open'}>
          <summary>${esc(g.label)}<span class="n">${g.items.length} projeto(s)</span></summary>
          <div class="cgroup-body">${g.items.map(cRowHTML).join('')}</div></details>`; }).join('');
  }
  $('#cSearch').addEventListener('input', renderConcluded);
  $('#cGroup').addEventListener('change', () => { cState.closedGroups.clear(); renderConcluded(); });
  $('#cList').addEventListener('toggle', e => {
    const d = e.target;
    if (d.matches('.cgroup')) { if (d.open) cState.closedGroups.delete(d.dataset.g); else cState.closedGroups.add(d.dataset.g); }
    if (d.matches('.crow')) { if (d.open) cState.openRows.add(d.dataset.id); else cState.openRows.delete(d.dataset.id); }
  }, true);
  $('#cExpand').addEventListener('click', () => { cState.closedGroups.clear(); concluded().forEach(c => cState.openRows.add(c.id)); renderConcluded(); });
  $('#cCollapse').addEventListener('click', () => { cState.openRows.clear(); $$('#cList .cgroup').forEach(d => cState.closedGroups.add(d.dataset.g)); renderConcluded(); });
  $('#cList').addEventListener('click', e => {
    const o = e.target.closest('[data-copen]'); if (o) { openDrawer(o.dataset.copen); return; }
    const t = e.target.closest('[data-ctime]'); if (t) { openDrawer(t.dataset.ctime, 'tempo'); return; }
    const r = e.target.closest('[data-creopen]');
    if (r) {
      const c = byId(r.dataset.creopen); if (!c) return;
      if (!confirm(`Reabrir o projeto ${c.nome}? Ele volta para o painel, na coluna ${COL[c.col].n}.`)) return;
      c.concluido = false; touch(c, ['concluido']); autoNote(c, 'Projeto reaberto.');
      renderConcluded(); toast(`${c.nome} voltou para o painel.`);
    }
  });

  /* ================================================================ controle de tempo */
  const fmtDur = s => { const m = Math.round((s || 0) / 60), h = Math.floor(m / 60); return h ? `${h}h${pad(m % 60)}` : `${m}min`; };
  const clock = s => `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  const hoursNum = s => (s / 3600).toFixed(2).replace('.', ',');
  const hhmm = v => { const d = new Date(v); return isNaN(d) ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const localDay = v => { const d = new Date(v); return isNaN(d) ? '' : isoOf(d); };
  const toISO = (day, time) => new Date(`${day}T${time}`).toISOString();
  const canEditTime = en => en.user_id === ME.id || ME.role === 'admin';

  // cronômetro no topo (o servidor guarda; vale em qualquer aparelho)
  let running = null, timerTick = null;
  function runSecs() { return running ? running.segundos + Math.floor((Date.now() - running._at) / 1000) : 0; }
  function renderTimer() {
    const box = $('#timerBox');
    clearInterval(timerTick); timerTick = null;
    $('#btnTimer').hidden = !!running;
    box.hidden = !running;
    if (!running) return;
    $('#timerWhat').textContent = `${running.client_nome || 'Projeto'} · ${running.atividade}`;
    box.title = `Em andamento desde ${fmtTs(running.inicio)}: ${running.client_nome || ''}, ${running.atividade}${running.descricao ? ' (' + running.descricao + ')' : ''}`;
    const upd = () => { const s = runSecs(); $('#timerClock').textContent = clock(s); box.classList.toggle('long', s > 10 * 3600); };
    upd(); timerTick = setInterval(upd, 1000);
  }
  function setRunning(en) { running = en ? Object.assign({}, en, { _at: Date.now() }) : null; renderTimer(); }
  async function loadRunning() {
    try { const r = await api('/api/time?running=1'); const id = running && running.id; setRunning(r.running); if ((r.running && r.running.id) !== id) refreshTimeViews(); }
    catch (e) { /* tenta de novo na próxima sincronização */ }
  }
  $('#timerStop').addEventListener('click', async () => {
    try {
      const r = await api('/api/time', { method: 'POST', body: { action: 'stop' } });
      setRunning(null);
      if (r.entry) toast(`Atividade encerrada: ${fmtDur(r.entry.segundos)} em ${r.entry.client_nome || 'projeto'}.`);
      else if (r.discarded) toast('Cronômetro parado com menos de 1 minuto: nada foi registrado.');
      refreshTimeViews();
    } catch (e) { toast(e.message); }
  });
  $('#btnTimer').addEventListener('click', () => openTimeDialog('start', {}));
  $('#tStart').addEventListener('click', () => openTimeDialog('start', {}));
  $('#tManual').addEventListener('click', () => openTimeDialog('manual', { client_id: $('#tClient').value }));

  function refreshTimeViews() {
    if (cur && drawer.open && curTab === 'tempo') loadClientTime(cur);
    if (activeTab === 'tempo') loadReport();
    if (activeTab === 'concluidos') loadTimeSummary();
  }

  // janela: iniciar / lançar manualmente / editar
  const dlgTm = $('#dlgTime');
  let tmMode = 'start', tmEntry = null;
  function clientOptions(selected) {
    const byName = (a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR');
    const opt = c => `<option value="${esc(c.id)}"${c.id === selected ? ' selected' : ''}>${esc(c.nome || 'Sem nome')}</option>`;
    const done = concluded().sort(byName);
    return '<option value="">Selecione o projeto</option>' + active().sort(byName).map(opt).join('') +
      (done.length ? `<optgroup label="Concluídos">${done.map(opt).join('')}</optgroup>` : '');
  }
  $('#tm-atv').innerHTML = ATIVIDADES.map(a => `<option>${esc(a)}</option>`).join('');
  function openTimeDialog(mode, data) {
    tmMode = mode; tmEntry = mode === 'edit' ? data : null;
    $('#tm-client').innerHTML = clientOptions(data.client_id || '');
    $('#tm-atv').value = data.atividade || ATIVIDADES[0];
    $('#tm-desc').value = data.descricao || '';
    $('.tm-when', dlgTm).hidden = mode === 'start';
    if (mode === 'manual') {
      const now = new Date(), before = new Date(now.getTime() - 3600000);
      $('#tm-date').value = isoOf(before); $('#tm-ini').value = hhmm(before); $('#tm-fim').value = hhmm(now);
    } else if (mode === 'edit') {
      $('#tm-date').value = localDay(data.inicio); $('#tm-ini').value = hhmm(data.inicio); $('#tm-fim').value = data.fim ? hhmm(data.fim) : '';
    }
    $('#tmTitle').textContent = { start: 'Iniciar atividade', manual: 'Lançar tempo manualmente', edit: 'Editar registro de tempo' }[mode];
    $('#tm-save').textContent = { start: 'Iniciar cronômetro', manual: 'Lançar tempo', edit: 'Salvar' }[mode];
    $('#tm-del').hidden = mode !== 'edit';
    $('#tm-hint').textContent = mode === 'start'
      ? (running ? `A atividade em andamento (${running.client_nome || 'projeto'} · ${running.atividade}) será encerrada agora.` : 'O cronômetro aparece no topo da tela. Clique em “Parar” quando terminar.')
      : mode === 'edit' && !data.fim ? 'Atividade em andamento: deixe o fim vazio para o cronômetro continuar.'
      : 'Se o fim for menor que o início, o app entende que a atividade terminou no dia seguinte.';
    $('#tm-err').textContent = '';
    dlgTm.showModal();
    (data.client_id ? $('#tm-atv') : $('#tm-client')).focus();
  }
  $('#tmForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#tm-err'), btn = $('#tm-save');
    const body = { client_id: $('#tm-client').value, atividade: $('#tm-atv').value, descricao: $('#tm-desc').value.trim() };
    if (!body.client_id) { err.textContent = 'Escolha o projeto.'; $('#tm-client').focus(); return; }
    if (tmMode !== 'start') {
      const day = $('#tm-date').value, ini = $('#tm-ini').value, fim = $('#tm-fim').value;
      if (!day || !ini) { err.textContent = 'Informe a data e a hora de início.'; (day ? $('#tm-ini') : $('#tm-date')).focus(); return; }
      if (!fim && !(tmMode === 'edit' && !tmEntry.fim)) { err.textContent = 'Informe a hora de fim.'; $('#tm-fim').focus(); return; }
      body.inicio = toISO(day, ini);
      body.fim = fim ? toISO(fim < ini ? addDays(day, 1) : day, fim) : null;
    }
    err.textContent = ''; btn.disabled = true;
    try {
      if (tmMode === 'start') {
        const r = await api('/api/time', { method: 'POST', body: Object.assign({ action: 'start' }, body) });
        setRunning(r.entry);
        toast(r.stopped ? 'Atividade anterior encerrada. Cronômetro iniciado.' : 'Cronômetro iniciado.');
      } else if (tmMode === 'manual') {
        const r = await api('/api/time', { method: 'POST', body: Object.assign({ action: 'manual' }, body) });
        toast(`${fmtDur(r.entry.segundos)} lançados em ${r.entry.client_nome || 'projeto'}.`);
      } else {
        const r = await api('/api/time', { method: 'PATCH', body: Object.assign({ id: tmEntry.id }, body) });
        if (running && running.id === r.id) setRunning(r.fim ? null : r);
        toast('Registro atualizado.');
      }
      dlgTm.close();
      refreshTimeViews();
    } catch (e2) { err.textContent = e2.message; }
    finally { btn.disabled = false; }
  });
  $('#tm-del').addEventListener('click', async () => {
    if (!tmEntry || !confirm('Excluir este registro de tempo?')) return;
    try {
      await api('/api/time?id=' + encodeURIComponent(tmEntry.id), { method: 'DELETE', body: {} });
      if (running && running.id === tmEntry.id) setRunning(null);
      dlgTm.close(); toast('Registro excluído.'); refreshTimeViews();
    } catch (e) { $('#tm-err').textContent = e.message; }
  });

  // tabelas de resumo e de registros
  function sumBy(list, keyFn, labelFn) {
    const m = new Map();
    list.forEach(en => { const k = keyFn(en); const g = m.get(k) || { key: k, label: labelFn(en), secs: 0, n: 0 }; g.secs += en.segundos; g.n += 1; m.set(k, g); });
    return Array.from(m.values()).sort((a, b) => b.secs - a.secs);
  }
  function sumTable(rows, total, head, opts) {
    if (!rows.length) return '<div class="empty">Nenhum tempo registrado.</div>';
    const o = opts || {};
    return `<table class="tbl"><thead><tr><th>${head}</th><th class="num">Tempo</th><th class="num">%</th><th></th>${o.count ? '<th class="num">Registros</th>' : ''}</tr></thead><tbody>
      ${rows.map(r => { const pct = total ? r.secs / total * 100 : 0; return `<tr${o.click ? ` class="click" data-pick="${esc(r.key)}" title="Filtrar por este item"` : ''}>
        <td>${esc(r.label)}</td><td class="num"><b>${fmtDur(r.secs)}</b></td><td class="num">${pct.toFixed(0)}%</td>
        <td style="width:28%"><div class="t-bar"><i style="width:${pct.toFixed(1)}%"></i></div></td>${o.count ? `<td class="num">${r.n}</td>` : ''}</tr>`; }).join('')}
      </tbody><tfoot><tr><td>Total</td><td class="num">${fmtDur(total)}</td><td class="num">100%</td><td></td>${o.count ? `<td class="num">${rows.reduce((s, r) => s + r.n, 0)}</td>` : ''}</tr></tfoot></table>`;
  }
  function entriesTable(list, showClient) {
    if (!list.length) return '<div class="empty">Nenhum registro de tempo.</div>';
    const shown = list.slice(0, 500);
    return `<div class="us-list-wrap"><table class="tbl t-entries"><thead><tr><th>Data</th><th>Horário</th><th class="num">Duração</th>${showClient ? '<th>Projeto</th>' : ''}<th>Atividade</th><th>Descrição</th><th>Pessoa</th><th></th></tr></thead><tbody>
      ${shown.map(en => `<tr>
        <td>${fmtLong(localDay(en.inicio))}</td>
        <td>${hhmm(en.inicio)}–${en.fim ? hhmm(en.fim) : '<span class="run">agora</span>'}</td>
        <td class="num"><b>${fmtDur(en.segundos)}</b></td>
        ${showClient ? `<td>${esc(en.client_nome || '—')}</td>` : ''}
        <td>${esc(en.atividade)}</td><td>${esc(en.descricao) || '<span style="color:var(--muted)">—</span>'}</td><td>${esc(en.user_name)}</td>
        <td>${canEditTime(en) ? `<button type="button" class="btn btn-sm" data-act="tEdit" data-id="${esc(en.id)}">Editar</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>${list.length > shown.length ? `<p class="md-hint">Mostrando os ${shown.length} registros mais recentes de ${list.length}. Exporte a planilha para ver todos.</p>` : ''}`;
  }

  // aba Tempo da ficha
  async function loadClientTime(c) {
    let list;
    try { list = await api('/api/time?client=' + encodeURIComponent(c.id)); } catch (e) { toast(e.message); return; }
    const box = $('#timeBox'); if (!box || cur !== c || curTab !== 'tempo') return;
    c._time = list; box.className = '';
    const total = list.reduce((s, en) => s + en.segundos, 0);
    const mine = list.filter(en => en.user_id === ME.id).reduce((s, en) => s + en.segundos, 0);
    const people = new Set(list.map(en => en.user_id)).size;
    box.innerHTML = `<div class="sec-head"><h2 style="font-size:20px">Tempo dedicado ao projeto</h2><p>Todo o esforço registrado neste projeto, por atividade e por pessoa.</p></div>
      <p style="display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px"><button type="button" class="btn btn-primary" data-act="timeStart">Iniciar atividade neste projeto</button>
        <button type="button" class="btn" data-act="timeManual">Lançar tempo manualmente</button></p>
      <div class="kpis">${[[fmtDur(total), 'Tempo total'], [fmtDur(mine), 'Seu tempo'], [list.length, 'Registros'], [people, 'Pessoas']]
        .map(([v, l]) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('')}</div>
      <div class="t-grid" style="margin-bottom:20px">
        <section><h3 class="t-h3">Por atividade</h3>${sumTable(sumBy(list, en => en.atividade, en => en.atividade), total, 'Atividade', { count: true })}</section>
        <section><h3 class="t-h3">Por pessoa</h3>${sumTable(sumBy(list, en => en.user_id, en => en.user_name), total, 'Pessoa')}</section>
      </div>
      <h3 class="t-h3">Registros</h3>${entriesTable(list, false)}`;
  }

  // aba Tempo: relatório
  let report = [];
  function presetRange(p) {
    const t = new Date(), y = t.getFullYear(), m = t.getMonth(), today = isoOf(t);
    if (p === 'month') return [isoOf(new Date(y, m, 1)), today];
    if (p === 'lastmonth') return [isoOf(new Date(y, m - 1, 1)), isoOf(new Date(y, m, 0))];
    if (p === 'week') { const d = new Date(t); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return [isoOf(d), today]; }
    if (p === '30' || p === '90') return [addDays(today, -(+p - 1)), today];
    if (p === 'year') return [`${y}-01-01`, today];
    if (p === 'all') return ['', ''];
    return null;
  }
  function applyPreset() { const r = presetRange($('#tPeriod').value); if (r) { $('#tFrom').value = r[0]; $('#tTo').value = r[1]; } }
  $('#tPeriod').addEventListener('change', () => { applyPreset(); loadReport(); });
  ['#tFrom', '#tTo'].forEach(s => $(s).addEventListener('change', () => { $('#tPeriod').value = 'custom'; loadReport(); }));
  ['#tUser', '#tClient', '#tAtv'].forEach(s => $(s).addEventListener('change', renderReport));
  $('#tAtv').innerHTML = '<option value="">Todas</option>' + ATIVIDADES.map(a => `<option>${esc(a)}</option>`).join('');
  applyPreset();

  async function loadReport() {
    const from = $('#tFrom').value, to = $('#tTo').value;
    const qs = new URLSearchParams();
    if (from) qs.set('from', new Date(from + 'T00:00').toISOString());
    if (to) qs.set('to', new Date(addDays(to, 1) + 'T00:00').toISOString());
    try { report = await api('/api/time?' + qs.toString()); } catch (e) { toast(e.message); return; }
    renderReport();
  }
  function reportFiltered() {
    const u = $('#tUser').value, c = $('#tClient').value, a = $('#tAtv').value;
    return report.filter(en => (!u || en.user_id === u) && (!c || en.client_id === c) && (!a || en.atividade === a));
  }
  function renderReport() {
    // opções de pessoa e projeto conforme os registros do período
    const keepU = $('#tUser').value, keepC = $('#tClient').value;
    const users = new Map([[ME.id, ME.name]]); report.forEach(en => users.set(en.user_id, en.user_name));
    $('#tUser').innerHTML = '<option value="">Todas</option>' + Array.from(users).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
      .map(([id, n]) => `<option value="${esc(id)}">${esc(n)}${id === ME.id ? ' (você)' : ''}</option>`).join('');
    $('#tUser').value = users.has(keepU) ? keepU : '';
    $('#tClient').innerHTML = clientOptions(keepC).replace('Selecione o projeto', 'Todos');
    const list = reportFiltered();
    const total = list.reduce((s, en) => s + en.segundos, 0);
    const byClient = sumBy(list, en => en.client_id, en => en.client_nome || 'Projeto excluído');
    const days = new Set(list.map(en => localDay(en.inicio))).size;
    $('#tKpis').innerHTML = [[fmtDur(total), 'Tempo total no período'], [byClient.length, 'Projetos com tempo'], [list.length, 'Registros'],
      [days ? fmtDur(total / days) : '—', 'Média por dia trabalhado']].map(([v, l]) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
    $('#tByClient').innerHTML = sumTable(byClient, total, 'Projeto', { count: true, click: true });
    $('#tByAtv').innerHTML = sumTable(sumBy(list, en => en.atividade, en => en.atividade), total, 'Atividade');
    $('#tByUser').innerHTML = sumTable(sumBy(list, en => en.user_id, en => en.user_name), total, 'Pessoa');
    $('#tEntries').innerHTML = entriesTable(list, true);
  }
  $('#tByClient').addEventListener('click', e => {
    const tr = e.target.closest('[data-pick]'); if (!tr) return;
    $('#tClient').value = $('#tClient').value === tr.dataset.pick ? '' : tr.dataset.pick; renderReport();
  });
  $('#tEntries').addEventListener('click', e => {
    const b = e.target.closest('[data-act="tEdit"]'); if (!b) return;
    const en = report.find(x => x.id === b.dataset.id); if (en) openTimeDialog('edit', en);
  });
  $('#tCsv').addEventListener('click', () => {
    const list = reportFiltered();
    if (!list.length) { toast('Não há registros no período para exportar.'); return; }
    const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const head = ['Data', 'Início', 'Fim', 'Duração (horas)', 'Duração (h:min)', 'Projeto', 'Atividade', 'Descrição', 'Pessoa'];
    const rows = list.slice().reverse().map(en => [fmtLong(localDay(en.inicio)), hhmm(en.inicio), en.fim ? hhmm(en.fim) : 'em andamento', hoursNum(en.segundos),
      fmtDur(en.segundos), en.client_nome || '', en.atividade, en.descricao || '', en.user_name]);
    const csv = String.fromCharCode(0xFEFF) + [head].concat(rows).map(r => r.map(q).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `esforco-${$('#tFrom').value || 'inicio'}-a-${$('#tTo').value || todayISO()}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Planilha exportada.');
  });

  /* ================================================================ sincronização com o time */
  function mergeRemote(d) {
    const seen = new Set();
    d.clients.forEach(r => {
      seen.add(r.id);
      const c = byId(r.id);
      if (!c) { state.clients.push(fromRow(r)); return; }
      if (pending.has(r.id)) return; // alteração local ainda não enviada vence
      if (cur && cur.id === r.id) {
        if (r.version !== c._ver && r.updated_by !== ME.name) showRemoteNotice(r);
        return;
      }
      if (r.version !== c._ver || r.notes !== c._notes) Object.assign(c, fromRow(r));
    });
    state.clients = state.clients.filter(c => seen.has(c.id) || pending.has(c.id));
    if (d.boardUpdated) state.boardUpdated = d.boardUpdated;
  }
  async function poll(force) {
    if (!force && (document.hidden || dragId)) return;
    try {
      const d = await api('/api/clients');
      mergeRemote(d);
      if (activeTab === 'clientes' && !dragId) renderBoard();
      if (activeTab === 'concluidos' && !document.activeElement.closest('#cList')) renderConcluded();
      loadRunning();
      if (activeTab === 'perguntas' && document.activeElement !== $('#qaClient')) { const v = $('#qaClient').value; fillQaSelect(); $('#qaClient').value = v; }
      if (!pending.size && !qaDirty && syncEl.dataset.s === 'error') setSync('saved');
    } catch (e) { if (e.status === 0) setSync('error'); }
  }
  setInterval(poll, 15000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); flushQa(); } else poll(true); });
  window.addEventListener('beforeunload', e => { if (pending.size || qaDirty) { flush(); flushQa(); e.preventDefault(); e.returnValue = ''; } });

  async function reloadAll() {
    const d = await api('/api/clients');
    state.clients = d.clients.map(fromRow); state.boardUpdated = d.boardUpdated;
    fillQaSelect();
    if (activeTab === 'clientes') renderBoard();
  }

  /* ================================================================ início */
  (async function init() {
    setSync('loading');
    try {
      const me = await api('/api/account?op=me');
      Object.assign(ME, me); $('#whoName').textContent = me.name;
      loadRunning();
      $('#btnUsers').hidden = me.role !== 'admin';
      await reloadAll();
      fillQaSelect();
      showTab(location.hash.slice(1) || 'roteiro');
      await loadQa(qaKey);
      setSync('saved');
    } catch (e) {
      if (e.status !== 401) { setSync('error'); toast(e.message); }
    }
  })();
})();
