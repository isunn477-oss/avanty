(function () {
  'use strict';

  var form = document.getElementById('account-profile-form');
  if (!form) return;

  var nameInput = document.getElementById('account-profile-name');
  var avatarInput = document.getElementById('account-profile-avatar');
  var status = document.getElementById('account-profile-status');
  var submit = document.getElementById('account-profile-submit');
  var notificationList = document.getElementById('account-notification-list');
  var notificationStatus = document.getElementById('account-notification-status');
  var notificationUnread = document.getElementById('account-notification-unread');
  var notificationMore = document.getElementById('account-notification-more');
  var notificationRetry = document.getElementById('account-notification-retry');

  var notificationItems = [];
  var notificationOffset = 0;
  var notificationLimit = 10;
  var notificationUnreadCount = 0;
  var notificationHasMore = false;
  var notificationBusy = false;

  function setStatus(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind || 'info';
  }

  function setNotificationStatus(message, kind) {
    notificationStatus.textContent = message;
    notificationStatus.dataset.kind = kind || 'info';
  }

  function request(path, method, body) {
    var options = {
      method: method || 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    };

    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    return fetch(path, options).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (payload) {
        if (!response.ok) {
          var error = new Error(
            payload && (payload.detail || payload.title) ||
            'A solicitação não pôde ser concluída.'
          );
          error.status = response.status;
          throw error;
        }
        return payload;
      });
    });
  }

  function api(method, body) {
    return request('/api/v1/profile', method, body);
  }

  function renderProfile(profile) {
    nameInput.value = profile.displayName || '';
    avatarInput.value = profile.avatarUrl || '';
    form.hidden = false;
  }

  function safeInternalHref(value) {
    if (typeof value !== 'string' || value.length > 500) return null;
    if (value.charAt(0) !== '/' || value.slice(0, 2) === '//') return null;
    if (/[\\\\\u0000-\u001f\u007f]/.test(value)) return null;

    try {
      var parsed = new URL(value, window.location.origin);
      return parsed.origin === window.location.origin ? parsed.pathname + parsed.search + parsed.hash : null;
    } catch (error) {
      return null;
    }
  }

  function formatDate(value) {
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  }

  function createNotificationItem(item) {
    var listItem = document.createElement('li');
    listItem.className = 'account-notification';
    if (!item.readAt) listItem.classList.add('account-notification--unread');

    var content = document.createElement('div');
    content.className = 'account-notification-content';

    var title = document.createElement('h3');
    title.className = 'account-notification-title';
    var href = safeInternalHref(item.href);

    if (href) {
      var link = document.createElement('a');
      link.href = href;
      link.textContent = item.title || 'Notificação';
      title.appendChild(link);
    } else {
      title.textContent = item.title || 'Notificação';
    }

    var body = document.createElement('p');
    body.className = 'account-notification-body';
    body.textContent = item.body || '';

    var date = document.createElement('time');
    date.className = 'account-notification-date';
    date.dateTime = item.createdAt || '';
    date.textContent = formatDate(item.createdAt) || 'Data indisponível';

    content.appendChild(title);
    if (item.body) content.appendChild(body);
    content.appendChild(date);
    listItem.appendChild(content);

    if (!item.readAt) {
      var action = document.createElement('button');
      action.className = 'account-notification-read';
      action.type = 'button';
      action.textContent = 'Marcar como lida';
      action.setAttribute('aria-label', 'Marcar como lida: ' + (item.title || 'notificação'));
      action.addEventListener('click', function () {
        markNotificationRead(item.id, action);
      });
      listItem.appendChild(action);
    } else {
      var readLabel = document.createElement('span');
      readLabel.className = 'account-notification-read-label';
      readLabel.textContent = 'Lida';
      listItem.appendChild(readLabel);
    }

    return listItem;
  }

  function renderNotifications() {
    notificationList.replaceChildren();

    notificationItems.forEach(function (item) {
      notificationList.appendChild(createNotificationItem(item));
    });

    notificationUnread.textContent = notificationUnreadCount === 1
      ? '1 não lida'
      : notificationUnreadCount + ' não lidas';

    notificationList.hidden = notificationItems.length === 0;
    notificationMore.hidden = !notificationHasMore || notificationBusy;
  }

  function loadNotifications(append) {
    if (notificationBusy) return Promise.resolve();
    notificationBusy = true;
    notificationMore.disabled = true;
    notificationRetry.hidden = true;
    setNotificationStatus(
      append ? 'Carregando mais notificações…' : 'Carregando suas notificações…'
    );

    var nextOffset = append ? notificationOffset : 0;
    var url = '/api/v1/notifications?limit=' + notificationLimit + '&offset=' + nextOffset;

    return request(url, 'GET').then(function (payload) {
      var incoming = Array.isArray(payload.data) ? payload.data : [];
      notificationItems = append ? notificationItems.concat(incoming) : incoming;
      notificationOffset = nextOffset + incoming.length;
      notificationUnreadCount = Number.isSafeInteger(payload.unreadCount)
        ? Math.max(0, payload.unreadCount)
        : 0;
      notificationHasMore = incoming.length === notificationLimit;
      renderNotifications();

      if (notificationItems.length === 0) {
        setNotificationStatus('Nenhuma notificação por enquanto.', 'empty');
      } else {
        setNotificationStatus('Suas atualizações recentes.', 'success');
      }
    }).catch(function (error) {
      if (error.status === 401) {
        setNotificationStatus('Entre na AVANTY para consultar suas notificações.', 'error');
      } else {
        setNotificationStatus(
          'Não foi possível carregar as notificações. Verifique sua conexão e tente novamente.',
          'error'
        );
        notificationRetry.hidden = false;
      }
      if (append) notificationMore.hidden = false;
    }).finally(function () {
      notificationBusy = false;
      notificationMore.disabled = false;
      if (notificationHasMore) notificationMore.hidden = false;
    });
  }

  function markNotificationRead(id, button) {
    if (notificationBusy || !id) return;
    notificationBusy = true;
    button.disabled = true;
    setNotificationStatus('Atualizando notificação…');

    request('/api/v1/notifications', 'PATCH', { ids: [id], read: true })
      .then(function (payload) {
        if (!payload.updated) {
          notificationBusy = false;
          return loadNotifications(false);
        }

        var now = new Date().toISOString();
        notificationItems = notificationItems.map(function (item) {
          if (item.id !== id) return item;
          return Object.assign({}, item, { readAt: now });
        });
        notificationUnreadCount = Math.max(0, notificationUnreadCount - 1);
        renderNotifications();
        setNotificationStatus('Notificação marcada como lida.', 'success');
      })
      .catch(function (error) {
        setNotificationStatus(
          error.status === 401
            ? 'Sua sessão expirou. Entre novamente para atualizar as notificações.'
            : 'Não foi possível atualizar a notificação. Tente novamente.',
          'error'
        );
        button.disabled = false;
      })
      .finally(function () {
        notificationBusy = false;
      });
  }

  submit.disabled = true;
  setStatus('Verificando a sessão e carregando seu perfil…');

  api('GET').then(function (payload) {
    renderProfile(payload.data);
    setStatus('Perfil carregado. As alterações serão salvas na sua conta.', 'success');
    return loadNotifications(false);
  }).catch(function (error) {
    setStatus(
      error.status === 401 || error.message === 'Session required'
        ? 'Entre na AVANTY para consultar e editar seu perfil.'
        : 'Não foi possível carregar seu perfil. Tente novamente.',
      'error'
    );
    setNotificationStatus(
      error.status === 401
        ? 'Entre na AVANTY para consultar suas notificações.'
        : 'Não foi possível validar sua conta. Tente novamente.',
      'error'
    );
  }).finally(function () {
    submit.disabled = false;
  });

  notificationMore.addEventListener('click', function () {
    loadNotifications(true);
  });

  notificationRetry.addEventListener('click', function () {
    loadNotifications(false);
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
      setStatus(
        error.status === 401
          ? 'Sua sessão expirou. Entre novamente para salvar as alterações.'
          : 'Não foi possível salvar o perfil. Confira os dados e tente novamente.',
        'error'
      );
    }).finally(function () {
      submit.disabled = false;
    });
  });
})();
