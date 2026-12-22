/* AVANTY_NAV_PREFETCH_V1 — warm primary routes on navigation intent without hijacking links. */
(function () {
  'use strict';

  var doc = document;
  var prefetched = Object.create(null);
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

  function isDataSaver() {
    return !!(connection && (connection.saveData || connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g'));
  }

  function findPrimaryLink(target) {
    if (!target || typeof target.closest !== 'function') return null;
    return target.closest('nav.nav a.avanty-tab-link');
  }

  function warmRoute(anchor) {
    if (!anchor || isDataSaver()) return;

    var raw = anchor.getAttribute('href');
    if (!raw || raw.charAt(0) === '#') return;

    var url;
    try {
      url = new URL(raw, window.location.href);
    } catch (error) {
      return;
    }

    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

    var key = url.pathname + url.search;
    if (prefetched[key]) return;
    prefetched[key] = true;

    var hint = doc.createElement('link');
    hint.rel = 'prefetch';
    hint.as = 'document';
    hint.href = url.href;
    hint.referrerPolicy = 'strict-origin-when-cross-origin';
    hint.setAttribute('fetchpriority', 'low');
    doc.head.appendChild(hint);

    // Warm the actual HTML response into the browser HTTP cache. Native links
    // remain untouched; this only runs after navigation intent and degrades
    // silently when the browser/network declines the speculative request.
    if (typeof window.fetch === 'function') {
      window.fetch(url.href, {
        method: 'GET',
        mode: 'same-origin',
        credentials: 'same-origin',
        cache: 'force-cache',
        headers: { Accept: 'text/html' }
      }).then(function (response) {
        if (response && response.ok && typeof response.text === 'function') return response.text();
        return null;
      }).catch(function () {});
    }
  }

  doc.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch') return;
    var anchor = findPrimaryLink(event.target);
    if (!anchor) return;
    if (event.relatedTarget && anchor.contains(event.relatedTarget)) return;
    warmRoute(anchor);
  }, { passive: true });

  doc.addEventListener('focusin', function (event) {
    warmRoute(findPrimaryLink(event.target));
  }, { passive: true });

  doc.addEventListener('pointerdown', function (event) {
    warmRoute(findPrimaryLink(event.target));
  }, { passive: true });
})();
