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

  /* ---- holofote que acompanha o cursor nos cartões ---- */
  var cardSel = '.home-topic-card,.card,.home-pillar,.home-path-panel,.thinker-group,.concept-card,.path-card,.academy-course,.glossary-item,.av-lab-feature,.institution-principle';
  function armCards(scope) {
    Array.prototype.forEach.call((scope || d).querySelectorAll(cardSel), function (c) {
      if (c.__fn) return; c.__fn = 1;
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
      var s = el('i', 'fn-spot'); c.insertBefore(s, c.firstChild);
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }
  if (!reduce && window.matchMedia('(hover:hover)').matches) armCards();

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

  /* ---- salvaguardas: piso tipográfico e contraste mínimo ---- */
  function parse(s) { var m = s && s.match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(',').map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function lum(c) { var a = [c.r, c.g, c.b].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function solidBg(n) { // null quando há imagem/gradiente no caminho (resultado incerto)
    var layers = [];
    while (n && n.nodeType === 1) {
      var cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      var c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= .98) break; }
      n = n.parentElement;
    }
    var base = { r: 17, g: 13, b: 17 };
    for (var i = layers.length - 1; i >= 0; i--) { var l = layers[i]; base = { r: base.r * (1 - l.a) + l.r * l.a, g: base.g * (1 - l.a) + l.g * l.a, b: base.b * (1 - l.a) + l.b * l.a }; }
    return base;
  }
  function guard(scope) {
    var nodes = (scope || d.body).querySelectorAll('*');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i], tag = n.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'svg' || n.closest('svg')) continue;
      var own = ''; for (var k = 0; k < n.childNodes.length; k++) if (n.childNodes[k].nodeType === 3) own += n.childNodes[k].nodeValue;
      if (own.trim().length < 2) continue;
      var cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      var fs = parseFloat(cs.fontSize);
      if (fs < 11) n.style.setProperty('font-size', '11px', 'important');
      if (cs.webkitTextFillColor && cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)') continue; // texto em degradê
      var fg = parse(cs.color), bg = solidBg(n);
      if (!fg || !bg || n.closest('figure,.av-lightbox,.av-overlay')) continue;
      var cr = ratio(fg, bg);
      if (cr >= (fs >= 24 ? 3 : 4.5)) continue;
      var dark = lum(bg) < .22, target = dark ? { r: 226, g: 216, b: 202 } : { r: 28, g: 22, b: 26 }, t = .15, out = fg;
      for (; t <= 1; t += .1) { out = { r: fg.r + (target.r - fg.r) * t, g: fg.g + (target.g - fg.g) * t, b: fg.b + (target.b - fg.b) * t }; if (ratio(out, bg) >= 4.6) break; }
      n.style.setProperty('color', 'rgb(' + Math.round(out.r) + ',' + Math.round(out.g) + ',' + Math.round(out.b) + ')', 'important');
    }
  }
  var pend = null;
  function schedule(scope) { clearTimeout(pend); pend = setTimeout(function () { guard(); armCards(); }, 350); }
  if (d.readyState === 'complete') setTimeout(guard, 300); else window.addEventListener('load', function () { setTimeout(guard, 300); });
  if ('MutationObserver' in window) new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) if (m[i].addedNodes.length) { schedule(); return; }
  }).observe(d.querySelector('main') || d.body, { childList: true, subtree: true });
})();
