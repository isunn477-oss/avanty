/* AVANTY — FINALE: movimento, acabamento e salvaguardas de legibilidade */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('fn-js');

  function el(tag, cls) { var n = d.createElement(tag); n.className = cls; n.setAttribute('aria-hidden', 'true'); return n; }

  /* ---- camadas atmosféricas ---- */
  var prog = el('div', 'fn-progress'), grain = el('div', 'fn-grain');
  d.body.appendChild(prog); d.body.appendChild(grain);

  /* ---- rolagem: progresso, cabeçalho, paralaxe ---- */
  var header = d.querySelector('.header'), art = d.querySelector('.av-home-artwork'), ticking = false;
  function onScroll() {
    var y = window.scrollY || root.scrollTop, h = root.scrollHeight - window.innerHeight;
    prog.style.setProperty('--fn-p', h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
    if (header) header.classList.toggle('fn-scrolled', y > 24);
    if (art && !reduce && y < window.innerHeight * 1.4) art.style.setProperty('--fn-py', (-Math.min(y * 0.05, 36)).toFixed(1) + 'px');
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---- revelação editorial de títulos e figuras ---- */
  var targets = d.querySelectorAll('main h2, main figure, .home-pillar, .academy-course, .path-card, .concept-card');
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fn-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  Array.prototype.forEach.call(targets, function (t, i) {
    if (t.closest('.av-home-reveal') || t.classList.contains('av-home-reveal') || t.closest('.av-lightbox,.av-overlay') || t.closest('.home-hero')) return;
    var r = t.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.9 && r.bottom > 0) return; // já visível: não esconder
    t.classList.add('fn-r'); t.style.setProperty('--fn-d', ((i % 4) * 0.07).toFixed(2) + 's');
    if (io) io.observe(t); else t.classList.add('fn-in');
  });
  setTimeout(function () { Array.prototype.forEach.call(d.querySelectorAll('.fn-r:not(.fn-in)'), function (n) { var r = n.getBoundingClientRect(); if (r.top < window.innerHeight) n.classList.add('fn-in'); }); }, 2600);

  /* AVANTY_CURSOR_SPOTLIGHT_DISABLED: sem foco luminoso seguindo o ponteiro. */

  /* ---- botões primários com leve magnetismo ---- */
  if (!reduce && window.matchMedia('(hover:hover)').matches) {
    Array.prototype.forEach.call(d.querySelectorAll('.home-primary-link,.academy-primary-cta,.button-gold'), function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.transform = 'translate(' + (x * 7).toFixed(1) + 'px,' + (y * 5 - 2).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* AVANTY_THEME_NO_INLINE_COLOR_LOCK:
     A rotina mantém apenas o piso tipográfico. Cores ficam sob controle do tema CSS,
     evitando estilos inline persistentes ao alternar entre claro e escuro. */
  function guard(scope) {
    var nodes = (scope || d.body).querySelectorAll('*');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i], tag = n.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'svg' || n.closest('svg')) continue;
      var own = '';
      for (var k = 0; k < n.childNodes.length; k++) {
        if (n.childNodes[k].nodeType === 3) own += n.childNodes[k].nodeValue;
      }
      if (own.trim().length < 2) continue;
      var cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (parseFloat(cs.fontSize) < 11) n.style.setProperty('font-size', '11px');
    }
  }
  var pend = null;
  function schedule(scope) { clearTimeout(pend); pend = setTimeout(function () { guard(); }, 350); }
  if (d.readyState === 'complete') setTimeout(guard, 300); else window.addEventListener('load', function () { setTimeout(guard, 300); });
  if ('MutationObserver' in window) new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) if (m[i].addedNodes.length) { schedule(); return; }
  }).observe(d.querySelector('main') || d.body, { childList: true, subtree: true });
})();
