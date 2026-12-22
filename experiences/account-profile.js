(function () {
  'use strict';
  var form = document.getElementById('account-profile-form');
  if (!form) return;
  var nameInput = document.getElementById('account-profile-name');
  var avatarInput = document.getElementById('account-profile-avatar');
  var status = document.getElementById('account-profile-status');
  var submit = document.getElementById('account-profile-submit');

  function setStatus(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind || 'info';
  }

  function api(method, body) {
    var options = {
      method: method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    return fetch('/api/v1/profile', options).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (payload) {
        if (!response.ok) {
          var message = payload && (payload.detail || payload.title);
          throw new Error(message || 'A solicitação não pôde ser concluída.');
        }
        return payload;
      });
    });
  }

  function renderProfile(profile) {
    nameInput.value = profile.displayName || '';
    avatarInput.value = profile.avatarUrl || '';
    form.hidden = false;
  }

  submit.disabled = true;
  setStatus('Verificando a sessão e carregando seu perfil…');
  api('GET').then(function (payload) {
    renderProfile(payload.data);
    setStatus('Perfil carregado. As alterações serão salvas na sua conta.', 'success');
  }).catch(function (error) {
    setStatus(error.message === 'Session required'
      ? 'Entre na AVANTY para consultar e editar seu perfil.'
      : error.message, 'error');
  }).finally(function () {
    submit.disabled = false;
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    submit.disabled = true;
    setStatus('Salvando as alterações do perfil…');
    api('PATCH', {
      displayName: nameInput.value.trim(),
      avatarUrl: avatarInput.value.trim() || null
    }).then(function (payload) {
      renderProfile(payload.data);
      setStatus('Perfil atualizado com sucesso.', 'success');
    }).catch(function (error) {
      setStatus(error.message || 'Não foi possível salvar o perfil.', 'error');
    }).finally(function () {
      submit.disabled = false;
    });
  });
})();