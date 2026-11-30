(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const loginForm = $('loginForm'), setupForm = $('setupForm');
  const isMark = c => c.charCodeAt(0) >= 0x300 && c.charCodeAt(0) <= 0x36f; // acentos soltos depois do NFD
  const loginName = v => Array.from(v.normalize('NFD')).filter(c => !isMark(c)).join('').trim().toLowerCase();

  async function post(path, body) {
    let res;
    try {
      res = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-GV': '1' }, body: JSON.stringify(body) });
    } catch (e) { throw new Error('Sem conexão com o servidor.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Não foi possível entrar.');
    return data;
  }

  try { const last = localStorage.getItem('gv-last-user'); if (last) $('username').value = last; } catch (e) { /* sem armazenamento */ }
  fetch('/api/account?op=me', { credentials: 'same-origin' }).then(r => { if (r.ok) location.replace('/'); }).catch(() => {});
  ($('username').value ? $('password') : $('username')).focus();

  // Sem nenhum usuário cadastrado, mostra o formulário de primeiro acesso.
  fetch('/api/account?op=setup', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(d => {
    if (d && d.needed) { loginForm.hidden = true; setupForm.hidden = false; $('s-team').focus(); }
  }).catch(() => {});

  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('err'), btn = $('btnLogin');
    const username = loginName(loginForm.username.value), password = loginForm.password.value;
    if (!username) { err.textContent = 'Informe seu usuário.'; loginForm.username.focus(); return; }
    if (!password) { err.textContent = 'Informe sua senha.'; loginForm.password.focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      await post('/api/account?op=login', { username, password });
      try { localStorage.setItem('gv-last-user', username); } catch (e2) { /* sem armazenamento */ }
      location.replace('/');
    } catch (e3) {
      err.textContent = e3.message;
      btn.disabled = false; btn.textContent = 'Entrar';
      loginForm.password.select();
    }
  });

  setupForm.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('s-err'), btn = $('btnSetup'), f = setupForm;
    const body = { teamPassword: f.teamPassword.value, name: $('s-name').value.trim(), username: loginName(f.username.value), password: f.password.value };
    if (!body.teamPassword) { err.textContent = 'Informe a senha do time.'; f.teamPassword.focus(); return; }
    if (!body.name) { err.textContent = 'Informe seu nome.'; $('s-name').focus(); return; }
    if (!body.username) { err.textContent = 'Escolha um usuário.'; f.username.focus(); return; }
    if (body.password.length < 8) { err.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; f.password.focus(); return; }
    if (body.password !== f.password2.value) { err.textContent = 'As senhas não são iguais.'; f.password2.focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Criando…';
    try {
      await post('/api/account?op=setup', body);
      try { localStorage.setItem('gv-last-user', body.username); } catch (e2) { /* sem armazenamento */ }
      location.replace('/');
    } catch (e3) {
      err.textContent = e3.message;
      btn.disabled = false; btn.textContent = 'Criar administrador e entrar';
      if (/primeiro acesso já foi feito/.test(e3.message)) { setupForm.hidden = true; loginForm.hidden = false; $('err').textContent = e3.message; }
    }
  });
})();
