/* AVANTY_ACCESS_AUTH_V2 — browser talks only to same-origin server endpoints. */
(function () {
  'use strict';

  var form = document.getElementById('avanty-auth-form');
  if (!form) return;

  var apiBase = '/api/v1/auth/';
  var mode = 'login';
  var status = document.getElementById('auth-status');
  var submit = document.getElementById('auth-submit');
  var nameInput = document.getElementById('auth-name');
  var passwordInput = document.getElementById('auth-password');
  var emailInput = document.getElementById('auth-email');
  var emailLabel = document.getElementById('auth-email-label');
  var newPasswordInput = document.getElementById('auth-new-password');
  var sessionPanel = document.getElementById('auth-session');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-auth-mode]'));

  function setStatus(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind || 'info';
  }

  function api(path, body, method) {
    var options = {
      method: method || 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    return fetch(apiBase + path, options).then(function (response) {
      if (response.status === 204) return {};
      return response.json().catch(function () { return {}; }).then(function (payload) {
        if (!response.ok) {
          var message = payload && (payload.detail || payload.title);
          throw new Error(message || 'A solicitação não pôde ser concluída.');
        }
        return payload;
      });
    });
  }

  function renderUnauthenticated() {
    sessionPanel.hidden = true;
    form.hidden = false;
  }

  function renderUser(user) {
    if (!user) {
      renderUnauthenticated();
      return;
    }
    form.hidden = true;
    sessionPanel.hidden = false;
    document.getElementById('auth-user').textContent =
      (user.displayName || user.email || user.id) +
      (user.displayName && user.email ? ' · ' + user.email : '');
    document.getElementById('auth-role').textContent =
      'Perfil: ' + user.role + ' · permissões verificadas pelo servidor';
  }

  function showMode(next) {
    mode = next;
    var signup = next === 'signup';
    var recover = next === 'recover';
    var newPassword = next === 'new-password';

    nameInput.hidden = !signup;
    nameInput.required = signup;
    passwordInput.hidden = recover || newPassword;
    passwordInput.required = !recover && !newPassword;
    passwordInput.autocomplete = signup ? 'new-password' : 'current-password';
    newPasswordInput.hidden = !newPassword;
    newPasswordInput.required = newPassword;
    emailInput.hidden = newPassword;
    emailInput.required = !newPassword;
    emailLabel.hidden = newPassword;

    tabs.forEach(function (tab) {
      tab.disabled = newPassword;
      tab.setAttribute('aria-selected', String(tab.dataset.authMode === next));
    });

    submit.textContent = newPassword
      ? 'Atualizar senha'
      : recover
        ? 'Enviar recuperação'
        : signup
          ? 'Criar identidade'
          : 'Entrar na AVANTY';
  }

  function setBusy(busy) {
    submit.disabled = busy;
    tabs.forEach(function (tab) { tab.disabled = busy || mode === 'new-password'; });
  }

  function checkSession() {
    return api('session', undefined, 'GET').then(function (payload) {
      if (payload.authenticated && payload.user) {
        renderUser(payload.user);
      } else {
        renderUnauthenticated();
      }
      return payload;
    });
  }

  function cleanCallbackUrl() {
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  function processEmailCallback() {
    var params = new URLSearchParams(window.location.search);
    var tokenHash = params.get('token_hash');
    var verificationType = params.get('type');

    if (!tokenHash) {
      var authError = params.get('error_description') || params.get('error');
      if (authError) {
        cleanCallbackUrl();
        setStatus('O link de confirmação expirou ou não é válido. Solicite um novo e-mail.', 'error');
      }
      return Promise.resolve(false);
    }

    if (['email', 'signup', 'recovery'].indexOf(verificationType) < 0) {
      cleanCallbackUrl();
      setStatus('Tipo de confirmação inválido. Solicite um novo link.', 'error');
      return Promise.resolve(true);
    }

    setStatus('Validando o link de uso único…');
    setBusy(true);
    return api('verify', { tokenHash: tokenHash, type: verificationType })
      .then(function (payload) {
        cleanCallbackUrl();
        if (verificationType === 'recovery') {
          renderUnauthenticated();
          showMode('new-password');
          setStatus('Identidade confirmada. Defina uma nova senha para concluir a recuperação.', 'success');
        } else {
          renderUser(payload.user);
          setStatus('E-mail confirmado. Sua identidade AVANTY está ativa.', 'success');
        }
        return true;
      })
      .catch(function () {
        cleanCallbackUrl();
        renderUnauthenticated();
        setStatus('Não foi possível confirmar este link. Ele pode ter expirado ou já ter sido utilizado.', 'error');
        return true;
      })
      .finally(function () { setBusy(false); });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      renderUnauthenticated();
      showMode(tab.dataset.authMode);
      setStatus(
        mode === 'login'
          ? 'Entre com a identidade cadastrada na AVANTY.'
          : mode === 'signup'
            ? 'Crie uma identidade para organizar seus estudos.'
            : 'Enviaremos instruções caso exista uma conta para este endereço.',
        'info'
      );
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var email = form.elements.email.value.trim();
    var password = passwordInput.value;
    var operation;

    setBusy(true);
    setStatus('Validando solicitação no servidor…');

    if (mode === 'recover') {
      operation = api('recover', { email: email }).then(function () {
        setStatus('Se a conta existir, enviaremos um link de recuperação para o endereço informado.', 'success');
      });
    } else if (mode === 'signup') {
      operation = api('signup', {
        email: email,
        password: password,
        displayName: nameInput.value.trim()
      }).then(function (payload) {
        if (payload.authenticated && payload.user) {
          renderUser(payload.user);
          setStatus('Identidade criada e autenticada.', 'success');
        } else {
          setStatus('Cadastro recebido. Confirme seu endereço pelo e-mail para ativar a identidade.', 'success');
          form.reset();
          showMode('login');
        }
      });
    } else if (mode === 'new-password') {
      operation = api('password', { password: newPasswordInput.value }).then(function (payload) {
        renderUser(payload.user);
        newPasswordInput.value = '';
        setStatus('Senha atualizada com sucesso.', 'success');
      });
    } else {
      operation = api('login', { email: email, password: password }).then(function (payload) {
        renderUser(payload.user);
        setStatus('Sessão autenticada. Os dados sensíveis permanecem no servidor.', 'success');
      });
    }

    operation.catch(function (error) {
      setStatus(error.message || 'Não foi possível concluir a operação. Tente novamente.', 'error');
    }).finally(function () { setBusy(false); });
  });

  document.getElementById('auth-signout').addEventListener('click', function () {
    setBusy(true);
    api('logout', {}).then(function () {
      renderUnauthenticated();
      showMode('login');
      setStatus('Sessão encerrada.', 'success');
    }).catch(function () {
      renderUnauthenticated();
      showMode('login');
      setStatus('Sessão encerrada neste navegador. A revogação remota será repetida na próxima tentativa.', 'warning');
    }).finally(function () { setBusy(false); });
  });

  showMode('login');
  processEmailCallback().then(function (handled) {
    if (!handled) {
      return checkSession().catch(function () {
        renderUnauthenticated();
        setStatus('Autenticação indisponível. O administrador precisa configurar Supabase e o segredo de sessão na Vercel.', 'error');
      });
    }
    return undefined;
  });
})();
