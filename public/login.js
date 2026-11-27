(function () {
  'use strict';
  const form = document.getElementById('loginForm');
  const err = document.getElementById('err');
  const btn = document.getElementById('btnLogin');
  try { const last = localStorage.getItem('gv-last-name'); if (last) document.getElementById('name').value = last; } catch (e) { /* sem armazenamento */ }
  fetch('/api/me', { credentials: 'same-origin' }).then(r => { if (r.ok) location.replace('/'); }).catch(() => {});
  (document.getElementById('name').value ? document.getElementById('password') : document.getElementById('name')).focus();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.name.value.trim(), password = form.password.value;
    if (!name) { err.textContent = 'Informe seu nome.'; form.name.focus(); return; }
    if (!password) { err.textContent = 'Informe a senha do time.'; form.password.focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      const res = await fetch('/api/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-GV': '1' }, body: JSON.stringify({ name, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não foi possível entrar.');
      try { localStorage.setItem('gv-last-name', name); } catch (e2) { /* sem armazenamento */ }
      location.replace('/');
    } catch (e3) {
      err.textContent = e3.message === 'Failed to fetch' ? 'Sem conexão com o servidor.' : e3.message;
      btn.disabled = false; btn.textContent = 'Entrar';
      form.password.select();
    }
  });
})();
