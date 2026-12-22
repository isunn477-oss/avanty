(function () {
  'use strict';

  var form = document.getElementById('account-profile-form');
  if (!form) return;

  var nameInput = document.getElementById('account-profile-name');
  var avatarInput = document.getElementById('account-profile-avatar');
  var avatarFileInput = document.getElementById('account-profile-avatar-file');
  var avatarPreview = document.getElementById('account-profile-avatar-preview');
  var avatarRemove = document.getElementById('account-profile-avatar-remove');
  var storedAvatarReference = null;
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

  function renderAvatarPreview(url) {
    if (!avatarPreview) return;
    if (typeof url !== 'string' || !url) {
      avatarPreview.removeAttribute('src');
      avatarPreview.hidden = true;
      return;
    }
    avatarPreview.onload = function () { avatarPreview.hidden = false; };
    avatarPreview.onerror = function () {
      avatarPreview.removeAttribute('src');
      avatarPreview.hidden = true;
    };
    avatarPreview.src = url;
  }

  function renderProfile(profile) {
    nameInput.value = profile.displayName || '';
    var avatar = typeof profile.avatarUrl === 'string' ? profile.avatarUrl : '';
    storedAvatarReference = avatar.indexOf('storage://') === 0 ? avatar : null;
    if (avatar.indexOf('storage://') === 0) {
      avatarInput.value = '';
      var path = avatar.slice('storage://'.length);
      request('/api/v1/uploads?path=' + encodeURIComponent(path), 'GET')
        .then(function (payload) { renderAvatarPreview(payload.url); })
        .catch(function () { renderAvatarPreview(''); });
    } else {
      avatarInput.value = avatar;
      renderAvatarPreview(avatar);
    }
    if (avatarFileInput) avatarFileInput.value = '';
    if (avatarRemove) avatarRemove.hidden = !avatar;
    form.hidden = false;
  }

  function hasValidImageSignature(file, bytes) {
    if (file.type === 'image/jpeg') {
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (file.type === 'image/png') {
      return bytes.length >= 8 &&
        bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
        bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    }
    if (file.type === 'image/webp') {
      return bytes.length >= 12 &&
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    }
    return false;
  }

  function uploadAvatar(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024) {
      setStatus('Escolha uma imagem JPEG, PNG ou WebP de até 5 MB.', 'error');
      avatarFileInput.value = '';
      return;
    }

    submit.disabled = true;
    avatarFileInput.disabled = true;
    setStatus('Verificando o arquivo e preparando o envio privado…');

    file.slice(0, 12).arrayBuffer().then(function (buffer) {
      if (!hasValidImageSignature(file, new Uint8Array(buffer))) {
        throw new Error('O conteúdo do arquivo não corresponde a uma imagem JPEG, PNG ou WebP válida.');
      }
      return request('/api/v1/uploads', 'POST', {
        fileName: file.name,
        contentType: file.type,
        size: file.size
      });
    }).then(function (intent) {
      if (!intent || typeof intent.url !== 'string' || typeof intent.token !== 'string' ||
          typeof intent.path !== 'string') {
        throw new Error('O serviço de armazenamento não retornou uma autorização válida.');
      }
      var target = new URL(intent.url);
      if (target.protocol !== 'https:') {
        throw new Error('O endereço seguro de armazenamento é inválido.');
      }
      target.searchParams.set('token', intent.token);
      return fetch(target.toString(), {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file
      }).then(function (response) {
        if (!response.ok) throw new Error('O armazenamento recusou o arquivo. Tente novamente.');
        return request('/api/v1/profile', 'PATCH', {
          avatarUrl: 'storage://' + intent.path
        });
      });
    }).then(function (payload) {
      renderProfile(payload.data);
      setStatus('Imagem de perfil enviada e salva em armazenamento privado.', 'success');
    }).catch(function (error) {
      setStatus(error.message || 'Não foi possível enviar a imagem. Tente novamente.', 'error');
      avatarFileInput.value = '';
    }).finally(function () {
      submit.disabled = false;
      avatarFileInput.disabled = false;
    });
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

  if (avatarFileInput) {
    avatarFileInput.addEventListener('change', function () {
      if (avatarFileInput.files && avatarFileInput.files[0]) {
        uploadAvatar(avatarFileInput.files[0]);
      }
    });
  }

  if (avatarRemove) {
    avatarRemove.addEventListener('click', function () {
      avatarRemove.disabled = true;
      submit.disabled = true;
      request('/api/v1/profile', 'PATCH', { avatarUrl: null }).then(function (payload) {
        renderProfile(payload.data);
        setStatus('Imagem de perfil removida.', 'success');
      }).catch(function () {
        setStatus('Não foi possível remover a imagem de perfil.', 'error');
      }).finally(function () {
        avatarRemove.disabled = false;
        submit.disabled = false;
      });
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    submit.disabled = true;
    setStatus('Salvando as alterações do perfil…');

    api('PATCH', {
      displayName: nameInput.value.trim(),
      avatarUrl: avatarInput.value.trim() || storedAvatarReference || null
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
