/* AVANTY_ACCESS_AUTH_V3 — same-origin server sessions, PKCE OAuth and TOTP MFA. */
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
  var loginControls = document.getElementById('auth-login-controls');
  var socialControls = document.getElementById('auth-social');
  var mfaForm = document.getElementById('auth-mfa-form');
  var mfaFactor = document.getElementById('auth-mfa-factor');
  var mfaCode = document.getElementById('auth-mfa-code');
  var sessionPanel = document.getElementById('auth-session');
  var cmsLink = document.getElementById('auth-cms-link');
  var profileLink = document.getElementById('auth-profile-link');
  var mfaSettings = document.getElementById('auth-mfa-settings');
  var mfaSettingsStatus = document.getElementById('mfa-settings-status');
  var mfaFactorsList = document.getElementById('mfa-factors-list');
  var mfaEnrollStart = document.getElementById('mfa-enroll-start');
  var mfaEnrollPanel = document.getElementById('mfa-enroll-panel');
  var mfaQrCode = document.getElementById('mfa-qr-code');
  var mfaSecret = document.getElementById('mfa-secret');
  var mfaEnrollForm = document.getElementById('mfa-enroll-form');
  var mfaEnrollCode = document.getElementById('mfa-enroll-code');
  var mfaRemoveForm = document.getElementById('mfa-remove-form');
  var mfaRemoveFactor = document.getElementById('mfa-remove-factor');
  var mfaRemoveCode = document.getElementById('mfa-remove-code');
  var pendingEnrollmentId = null;
  var recoveryPending = false;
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

  function setBusy(busy) {
    if (submit) submit.disabled = busy;
    if (mfaForm) {
      var mfaSubmit = document.getElementById('auth-mfa-submit');
      if (mfaSubmit) mfaSubmit.disabled = busy;
    }
    tabs.forEach(function (tab) {
      tab.disabled = busy || mode === 'new-password';
    });
    ['auth-google', 'auth-github', 'mfa-enroll-start'].forEach(function (id) {
      var button = document.getElementById(id);
      if (button) button.disabled = busy;
    });
  }

  function hideMfaSettings() {
    mfaSettings.hidden = true;
    mfaEnrollPanel.hidden = true;
    mfaRemoveForm.hidden = true;
    pendingEnrollmentId = null;
  }

  function renderUnauthenticated() {
    sessionPanel.hidden = true;
    mfaSettings.hidden = true;
    if (profileLink) profileLink.hidden = true;
    loginControls.hidden = false;
    mfaForm.hidden = true;
    form.hidden = false;
    recoveryPending = false;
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
    socialControls.hidden = newPassword;

    submit.textContent = newPassword
      ? 'Atualizar senha'
      : recover
        ? 'Enviar recuperação'
        : signup
          ? 'Criar identidade'
          : 'Entrar na AVANTY';
  }

  function renderFactors(factors) {
    mfaFactorsList.replaceChildren();
    var verified = (factors || []).filter(function (factor) {
      return factor.type === 'totp' && factor.status === 'verified';
    });

    (factors || []).forEach(function (factor) {
      var item = document.createElement('div');
      item.className = 'access-factor-item';
      var title = document.createElement('strong');
      title.textContent = factor.friendlyName || 'Aplicativo autenticador';
      var detail = document.createElement('span');
      detail.textContent = factor.type.toUpperCase() + ' · ' +
        (factor.status === 'verified' ? 'Ativo' : 'Aguardando confirmação');
      item.append(title, detail);
      mfaFactorsList.appendChild(item);
    });

    mfaRemoveForm.hidden = verified.length === 0;
    mfaRemoveFactor.replaceChildren();
    verified.forEach(function (factor) {
      var option = document.createElement('option');
      option.value = factor.id;
      option.textContent = factor.friendlyName || 'Aplicativo autenticador';
      mfaRemoveFactor.appendChild(option);
    });

    if (verified.length > 0) {
      mfaSettingsStatus.textContent = 'A autenticação em duas etapas está ativa para esta identidade.';
    } else {
      mfaSettingsStatus.textContent = 'Nenhum autenticador TOTP verificado está vinculado à conta.';
    }
  }

  function loadMfaFactors() {
    return api('mfa/factors', undefined, 'GET').then(function (payload) {
      renderFactors(payload.factors || []);
    }).catch(function () {
      mfaSettingsStatus.textContent = 'Não foi possível consultar os fatores de autenticação.';
    });
  }

  function renderUser(user) {
    if (!user) {
      renderUnauthenticated();
      return;
    }
    loginControls.hidden = true;
    mfaForm.hidden = true;
    sessionPanel.hidden = false;
    mfaSettings.hidden = false;
    document.getElementById('auth-user').textContent =
      (user.displayName || user.email || user.id) +
      (user.displayName && user.email ? ' · ' + user.email : '');
    document.getElementById('auth-role').textContent =
      'Perfil: ' + user.role + ' · permissões verificadas pelo servidor';
    if (profileLink) profileLink.hidden = false;
    if (cmsLink) cmsLink.hidden = user.role !== 'editor' && user.role !== 'admin';
    loadMfaFactors();
  }

  function showMfa(payload) {
    recoveryPending = Boolean(payload.passwordResetRequired);
    loginControls.hidden = true;
    sessionPanel.hidden = true;
    mfaSettings.hidden = true;
    mfaForm.hidden = false;
    mfaFactor.replaceChildren();

    (payload.factors || []).forEach(function (factor) {
      var option = document.createElement('option');
      option.value = factor.id;
      option.textContent = factor.friendlyName || 'Aplicativo autenticador';
      mfaFactor.appendChild(option);
    });

    document.getElementById('auth-mfa-description').textContent = recoveryPending
      ? 'Confirme o autenticador para concluir a recuperação da sua conta.'
      : 'Informe o código de seis dígitos do seu aplicativo autenticador.';
    mfaCode.value = '';
    setStatus('Sua senha foi validada. Conclua a segunda etapa para continuar.', 'info');
    mfaCode.focus();
  }

  function checkSession() {
    return api('session', undefined, 'GET').then(function (payload) {
      if (payload.mfaRequired) showMfa(payload);
      else if (payload.authenticated && payload.user) renderUser(payload.user);
      else renderUnauthenticated();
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

    if (!tokenHash) return Promise.resolve(false);

    if (['email', 'signup', 'recovery'].indexOf(verificationType) < 0) {
      cleanCallbackUrl();
      setStatus('Tipo de confirmação inválido. Solicite um novo link.', 'error');
      return Promise.resolve(true);
    }

    setBusy(true);
    setStatus('Validando o link de uso único…');
    return api('verify', { tokenHash: tokenHash, type: verificationType })
      .then(function (payload) {
        cleanCallbackUrl();
        if (payload.mfaRequired) {
          showMfa(payload);
        } else if (payload.passwordResetRequired || verificationType === 'recovery') {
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

  function processProviderCallback() {
    var params = new URLSearchParams(window.location.search);
    var outcome = params.get('oauth');
    if (!outcome) return Promise.resolve(false);

    cleanCallbackUrl();
    if (outcome === 'error' || outcome === 'invalid') {
      renderUnauthenticated();
      setStatus('Não foi possível concluir o acesso social. Verifique o provedor e tente novamente.', 'error');
      return Promise.resolve(true);
    }
    if (outcome === 'unavailable') {
      renderUnauthenticated();
      setStatus('A autenticação social ainda não está configurada neste ambiente.', 'warning');
      return Promise.resolve(true);
    }

    setStatus('Concluindo a autenticação social…');
    return checkSession().then(function (payload) {
      if (payload.mfaRequired) setStatus('Conclua a segunda etapa para acessar sua conta.', 'info');
      else if (payload.authenticated) setStatus('Identidade autenticada pelo provedor.', 'success');
      else setStatus('A sessão do provedor não pôde ser confirmada.', 'error');
      return true;
    }).catch(function () {
      renderUnauthenticated();
      setStatus('Não foi possível confirmar a sessão social.', 'error');
      return true;
    });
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
        } else if (payload.mfaRequired) {
          showMfa(payload);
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
        if (payload.mfaRequired) {
          showMfa(payload);
        } else {
          renderUser(payload.user);
          setStatus('Sessão autenticada. Os dados sensíveis permanecem no servidor.', 'success');
        }
      });
    }

    operation.catch(function (error) {
      setStatus(error.message || 'Não foi possível concluir a operação. Tente novamente.', 'error');
    }).finally(function () { setBusy(false); });
  });

  document.getElementById('auth-mfa-form').addEventListener('submit', function (event) {
    event.preventDefault();
    if (!mfaFactor.value) return;
    setBusy(true);
    api('mfa/verify', { factorId: mfaFactor.value, code: mfaCode.value.trim() })
      .then(function (payload) {
        mfaCode.value = '';
        if (payload.passwordResetRequired) {
          loginControls.hidden = false;
          showMode('new-password');
          setStatus('Segunda etapa confirmada. Defina sua nova senha.', 'success');
        } else {
          renderUser(payload.user);
          setStatus('Verificação concluída. Sua identidade está autenticada.', 'success');
        }
      })
      .catch(function (error) {
        setStatus(error.message || 'Código inválido. Gere outro código no autenticador e tente novamente.', 'error');
      })
      .finally(function () { setBusy(false); });
  });

  document.getElementById('auth-mfa-cancel').addEventListener('click', function () {
    setBusy(true);
    api('logout', {}).catch(function () {}).finally(function () {
      renderUnauthenticated();
      showMode('login');
      setStatus('Verificação cancelada. Entre novamente para iniciar outra sessão.', 'info');
      setBusy(false);
    });
  });

  ['google', 'github'].forEach(function (provider) {
    document.getElementById('auth-' + provider).addEventListener('click', function () {
      setBusy(true);
      setStatus('Redirecionando para autenticação segura…');
      window.location.assign(apiBase + 'oauth/start?provider=' + encodeURIComponent(provider));
    });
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
      setStatus('Sessão encerrada neste navegador. A revogação remota não foi confirmada.', 'warning');
    }).finally(function () { setBusy(false); });
  });

  mfaEnrollStart.addEventListener('click', function () {
    setBusy(true);
    mfaSettingsStatus.textContent = 'Preparando seu autenticador…';
    api('mfa/enroll', { friendlyName: 'AVANTY Authenticator' })
      .then(function (payload) {
        pendingEnrollmentId = payload.factor.id;
        mfaQrCode.src = payload.factor.qrCode;
        mfaSecret.textContent = payload.factor.secret;
        mfaEnrollPanel.hidden = false;
        mfaEnrollCode.value = '';
        mfaSettingsStatus.textContent = 'Escaneie o QR code e confirme com o código atual do aplicativo.';
        mfaEnrollCode.focus();
      })
      .catch(function (error) {
        mfaSettingsStatus.textContent = error.message || 'Não foi possível iniciar a configuração.';
      })
      .finally(function () { setBusy(false); });
  });

  mfaEnrollForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!pendingEnrollmentId) return;
    setBusy(true);
    api('mfa/enroll-verify', {
      factorId: pendingEnrollmentId,
      code: mfaEnrollCode.value.trim()
    }).then(function () {
      mfaEnrollPanel.hidden = true;
      mfaEnrollCode.value = '';
      mfaSecret.textContent = '';
      mfaQrCode.removeAttribute('src');
      pendingEnrollmentId = null;
      mfaSettingsStatus.textContent = 'Autenticador ativado e verificado.';
      return loadMfaFactors();
    }).catch(function (error) {
      mfaSettingsStatus.textContent = error.message || 'Código inválido. Confira o aplicativo e tente novamente.';
    }).finally(function () { setBusy(false); });
  });

  document.getElementById('mfa-enroll-cancel').addEventListener('click', function () {
    mfaEnrollPanel.hidden = true;
    mfaEnrollCode.value = '';
    mfaSecret.textContent = '';
    mfaQrCode.removeAttribute('src');
    pendingEnrollmentId = null;
    mfaSettingsStatus.textContent = 'Configuração não concluída. O fator continua inativo.';
  });

  mfaRemoveForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!mfaRemoveFactor.value) return;
    setBusy(true);
    api('mfa/remove', {
      factorId: mfaRemoveFactor.value,
      code: mfaRemoveCode.value.trim()
    }).then(function () {
      mfaRemoveCode.value = '';
      mfaSettingsStatus.textContent = 'Autenticador removido após verificação.';
      return loadMfaFactors();
    }).catch(function (error) {
      mfaSettingsStatus.textContent = error.message || 'Não foi possível remover o fator.';
    }).finally(function () { setBusy(false); });
  });

  document.getElementById('mfa-remove-cancel').addEventListener('click', function () {
    mfaRemoveCode.value = '';
    mfaRemoveForm.hidden = true;
  });

  showMode('login');
  processEmailCallback().then(function (handled) {
    if (handled) return undefined;
    return processProviderCallback().then(function (providerHandled) {
      if (!providerHandled) {
        return checkSession().catch(function () {
          renderUnauthenticated();
          setStatus('Autenticação indisponível. O administrador precisa configurar Supabase e o segredo de sessão na Vercel.', 'error');
        });
      }
      return undefined;
    });
  });
})();