/* AVANTY_ACCESS_AUTH_V1 — real provider-backed auth; never simulate credentials or roles. */
(function () {
  'use strict';
  var config = window.AVANTY_AUTH_CONFIG || {};
  var form = document.getElementById('avanty-auth-form');
  if (!form) return;
  var mode = 'login';
  var status = document.getElementById('auth-status');
  var submit = document.getElementById('auth-submit');
  var nameInput = document.getElementById('auth-name');
  var passwordInput = document.getElementById('auth-password');
  var sessionPanel = document.getElementById('auth-session');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-auth-mode]'));
  var sessionKey = 'avanty.auth.session.v1';

  function setStatus(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind || 'info';
  }
  function configured() {
    return /^https:\/\/[a-z0-9.-]+$/i.test(config.supabaseUrl || '') && !!config.anonKey;
  }
  function authUrl(path) { return config.supabaseUrl.replace(/\/$/, '') + '/auth/v1/' + path; }
  function headers(token) {
    var result = { 'Content-Type': 'application/json', 'apikey': config.anonKey };
    if (token) result.Authorization = 'Bearer ' + token;
    return result;
  }
  function showMode(next) {
    mode = next;
    var signup = next === 'signup';
    var recover = next === 'recover';
    nameInput.hidden = !signup;
    nameInput.required = signup;
    passwordInput.hidden = recover;
    passwordInput.required = !recover;
    passwordInput.autocomplete = signup ? 'new-password' : 'current-password';
    tabs.forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.authMode === next)); });
    submit.textContent = recover ? 'Enviar recuperação' : signup ? 'Criar identidade' : 'Entrar na AVANTY';
    setStatus(configured() ? 'Credenciais são validadas pelo provedor de autenticação.' : 'Portal preparado. Para ativar autenticação real, configure Supabase URL e chave anon pública no ambiente de build da Vercel.', configured() ? 'info' : 'error');
  }
  function renderSession(session) {
    var user = session && session.user;
    if (!user) { sessionPanel.hidden = true; form.hidden = false; return; }
    form.hidden = true;
    sessionPanel.hidden = false;
    document.getElementById('auth-user').textContent = user.email || user.id;
    document.getElementById('auth-role').textContent = 'Perfil: leitor · Permissões atribuídas pelo banco';
    loadProfile(session);
  }
  function loadProfile(session) {
    if (!configured() || !session.access_token) return;
    fetch(config.supabaseUrl.replace(/\/$/, '') + '/rest/v1/profiles?id=eq.' + encodeURIComponent(session.user.id) + '&select=display_name,role', {
      headers: { apikey: config.anonKey, Authorization: 'Bearer ' + session.access_token }
    }).then(function (response) { return response.ok ? response.json() : []; })
      .then(function (rows) {
        if (!rows || !rows[0]) return;
        var name = rows[0].display_name;
        var role = rows[0].role;
        document.getElementById('auth-user').textContent = name ? name + ' · ' + (session.user.email || '') : (session.user.email || session.user.id);
        document.getElementById('auth-role').textContent = 'Perfil: ' + (['reader','member','editor','admin'].indexOf(role) >= 0 ? role : 'leitor') + ' · definido no banco';
      }).catch(function () {});
  }
  function readSession() {
    try { var value = sessionStorage.getItem(sessionKey); return value ? JSON.parse(value) : null; }
    catch (error) { return null; }
  }
  function saveSession(session) {
    try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); }
    catch (error) { setStatus('Não foi possível manter a sessão neste navegador.', 'error'); }
  }
  function request(path, body) {
    return fetch(authUrl(path), { method: 'POST', headers: headers(), body: JSON.stringify(body) })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (payload) {
          if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || 'A solicitação foi recusada pelo provedor.');
          return payload;
        });
      });
  }
  tabs.forEach(function (tab) { tab.addEventListener('click', function () { showMode(tab.dataset.authMode); }); });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!configured()) { setStatus('Autenticação indisponível até configurar o projeto Supabase e as variáveis públicas de build. Nenhuma sessão fictícia foi criada.', 'error'); return; }
    var email = form.elements.email.value.trim();
    var password = form.elements.password.value;
    submit.disabled = true;
    setStatus('Conectando ao provedor de identidade…');
    var operation;
    if (mode === 'recover') {
      operation = request('recover', { email: email, redirect_to: window.location.origin + '/acesso/' });
    } else if (mode === 'signup') {
      operation = request('signup', { email: email, password: password, data: { display_name: nameInput.value.trim() }, gotrue_meta_security: {} });
    } else {
      operation = request('token?grant_type=password', { email: email, password: password });
    }
    operation.then(function (payload) {
      if (mode === 'recover') { setStatus('Se o e-mail existir, o provedor enviará instruções de recuperação.', 'success'); return; }
      if (mode === 'signup' && !payload.access_token) { setStatus('Cadastro enviado. Confirme o e-mail para ativar a identidade.', 'success'); return; }
      saveSession(payload);
      renderSession(payload);
      setStatus('Sessão autenticada pelo provedor.', 'success');
    }).catch(function (error) { setStatus(error.message || 'Falha de autenticação. Revise os dados e tente novamente.', 'error'); })
      .finally(function () { submit.disabled = false; });
  });
  document.getElementById('auth-signout').addEventListener('click', function () {
    var session = readSession();
    if (configured() && session && session.access_token) {
      fetch(authUrl('logout'), { method: 'POST', headers: headers(session.access_token) }).catch(function () {});
    }
    sessionStorage.removeItem(sessionKey);
    renderSession(null);
    showMode('login');
    setStatus('Sessão encerrada neste navegador.', 'success');
  });
  if (readSession()) renderSession(readSession());
  showMode('login');
})();