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




  /* ---- títulos duplicados (mesmo texto repetido num painel interno) ---- */
  function dedupeHeads() {
    var seen = {};
    Array.prototype.forEach.call(d.querySelectorAll('main h2'), function (h) {
      var t = h.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
      if (!t) return;
      if (seen[t]) h.classList.add('fn-dup'); else seen[t] = 1;
    });
    // h3 que repete literalmente o h2 imediatamente anterior (painel interno)
    var prev = null;
    Array.prototype.forEach.call(d.querySelectorAll('main h2, main h3'), function (h) {
      var t = h.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
      if (h.tagName === 'H2') { prev = t; return; }
      if (prev && t === prev) h.classList.add('fn-dup');
    });
  }
  dedupeHeads();

  /* ---- blocos contextuais que repetiam o cabeçalho (título + segunda imagem logo após o hero) ---- */
  function dropContextBanners() {
    Array.prototype.forEach.call(d.querySelectorAll('main aside.av-contextual'), function (n) { n.remove(); });
  }
  dropContextBanners();
  /* ---- índice lateral de seções (scrollspy) ---- */
  (function () {
    var hs = Array.prototype.filter.call(d.querySelectorAll('main h2'), function (h) { return h.textContent.trim().length > 2 && h.getBoundingClientRect().width > 0; });
    if (hs.length < 4) return;
    var nav = d.createElement('nav'); nav.className = 'fn-rail'; nav.setAttribute('aria-label', 'Seções desta página');
    var links = [], used = {};
    hs.forEach(function (h, i) {
      var id = h.id || h.closest('section[id]') && h.closest('section[id]').id;
      if (!id) { id = 'secao-' + (i + 1); while (used[id] || d.getElementById(id)) id += '-x'; h.id = id; }
      used[id] = 1;
      var a = d.createElement('a'); a.href = '#' + id; a.innerHTML = '<span></span><i></i>'; a.firstChild.textContent = h.textContent.replace(/\s+/g, ' ').trim();
      a.setAttribute('aria-label', a.firstChild.textContent); nav.appendChild(a); links.push([h, a]);
    });
    d.body.appendChild(nav); nav.classList.add('show');
    var ticking2 = false;
    function spy() {
      var mid = window.innerHeight * 0.38, cur = 0;
      links.forEach(function (p, i) { if (p[0].getBoundingClientRect().top < mid) cur = i; });
      links.forEach(function (p, i) { p[1].classList.toggle('on', i === cur); });
      ticking2 = false;
    }
    window.addEventListener('scroll', function () { if (!ticking2) { ticking2 = true; requestAnimationFrame(spy); } }, { passive: true });
    window.addEventListener('resize', spy); spy();
  })();

  /* ---- fólios, cabeçalho corrente e vínculo com o índice lateral ---- */
  (function () {
    var secs = Array.prototype.filter.call(d.querySelectorAll('main > section'), function (s) {
      return !/hero|closing|final/.test(s.className) && s.querySelector('h2') && s.getBoundingClientRect().height > 240;
    });
    secs.forEach(function (s, i) {
      if (s.querySelector(':scope > .fn-folio')) return;
      var f = d.createElement('span'); f.className = 'fn-folio'; f.setAttribute('aria-hidden', 'true');
      f.textContent = (i + 1 < 10 ? '0' : '') + (i + 1); s.insertBefore(f, s.firstChild);
    });
    var names = { '': 'Home', biblioteca: 'Estudos', acervo: 'Estudos', laboratorio: 'Laboratório', academia: 'University', sobre: 'Instituição', metodo: 'Instituição', creditos: 'Instituição', pensadores: 'Estudos', academy: 'University' };
    var seg = (location.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
    var page = names[seg] || (d.title.split(/[|·—-]/)[0] || 'AVANTY').replace(/\s+/g, ' ').trim();
    var rh = d.createElement('div'); rh.className = 'fn-runhead'; rh.setAttribute('aria-hidden', 'true');
    d.body.appendChild(rh);
    var hs = Array.prototype.filter.call(d.querySelectorAll('main h2:not(.fn-dup)'), function (h) { return h.getBoundingClientRect().width > 0; });
    if (!hs.length) return;
    var t2 = false;
    function upd() {
      var mid = window.innerHeight * 0.38, cur = hs[0];
      hs.forEach(function (h) { if (h.getBoundingClientRect().top < mid) cur = h; });
      rh.innerHTML = '<b>AVANTY</b> · ' + page.toUpperCase() + ' — ';
      rh.appendChild(d.createTextNode(cur.textContent.replace(/\s+/g, ' ').trim().toUpperCase()));
      rh.classList.add('show'); t2 = false;
    }
    window.addEventListener('scroll', function () { if (!t2) { t2 = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  })();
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
     O reparo de contraste é aplicado por elemento (data-fn-tc) e SEMPRE limpo e
     recalculado a cada troca de tema claro/escuro, então nunca fica preso a um tema. */
  function parse(s) { var m = s && s.match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(',').map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function lum(c) { var a = [c.r, c.g, c.b].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function gradAvg(bi) { // camada mais baixa do background-image: média dos tons (sem url)
    var layers = [], depth = 0, cur = '';
    for (var i = 0; i < bi.length; i++) { var ch = bi[i]; if (ch === '(') depth++; else if (ch === ')') depth--; if (ch === ',' && depth === 0) { layers.push(cur); cur = ''; } else cur += ch; }
    layers.push(cur);
    var base = layers[layers.length - 1], re = /rgba?\([^)]+\)/g, m, n = 0, r = 0, g = 0, b = 0;
    while ((m = re.exec(base))) { var c = parse(m[0]); if (c && c.a > .15) { r += c.r; g += c.g; b += c.b; n++; } }
    return n ? { r: r / n, g: g / n, b: b / n, a: 1 } : null;
  }
  function solidBg(n) {
    var layers = [];
    while (n && n.nodeType === 1) {
      var cs = getComputedStyle(n), bi = cs.backgroundImage;
      if (bi && bi !== 'none' && !/\b[0-3]px\b|^0%/.test(cs.backgroundSize)) { if (/url\(/.test(bi)) return null; var ga = gradAvg(bi); if (ga) { layers.push(ga); break; } }
      var c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= .98) break; }
      n = n.parentElement;
    }
    var light = root.getAttribute('data-av-theme') === 'light', base = light ? { r: 244, g: 238, b: 228 } : { r: 17, g: 13, b: 17 };
    for (var i = layers.length - 1; i >= 0; i--) { var l = layers[i]; base = { r: base.r * (1 - l.a) + l.r * l.a, g: base.g * (1 - l.a) + l.g * l.a, b: base.b * (1 - l.a) + l.b * l.a }; }
    return base;
  }
  function clearFixes() {
    Array.prototype.forEach.call(d.querySelectorAll('[data-fn-tc]'), function (n) { n.removeAttribute('data-fn-tc'); n.style.removeProperty('color'); });
  }
  /* AVANTY_SUBTREE_COLOR_GUARD_V2 — process inserted content locally, not the entire document. */
  function guard(scope, structural) {
    if (!scope || structural === true) {
      dropContextBanners();
      dedupeHeads();
    }
    var nodes;
    if (scope && scope.nodeType === 1) {
      nodes = [scope];
      Array.prototype.push.apply(nodes, scope.querySelectorAll('*'));
    } else {
      nodes = Array.prototype.slice.call((scope || d.body).querySelectorAll('*'));
    }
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
      var fs = parseFloat(cs.fontSize);
      if (fs < 11) n.style.setProperty('font-size', '11px', 'important');
      if (cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || n.closest('figure,.av-lightbox,.av-overlay')) continue;
      var fg = parse(cs.color), bg = solidBg(n);
      if (!fg || !bg) continue;
      if (ratio(fg, bg) >= (fs >= 24 ? 3 : 4.5)) continue;
      var dark = lum(bg) < .3, target = dark ? { r: 232, g: 222, b: 208 } : { r: 30, g: 22, b: 27 }, out = fg;
      for (var t = .15; t <= 1.001; t += .1) {
        out = { r: fg.r + (target.r - fg.r) * t, g: fg.g + (target.g - fg.g) * t, b: fg.b + (target.b - fg.b) * t };
        if (ratio(out, bg) >= 4.6) break;
      }
      n.setAttribute('data-fn-tc', '1');
      n.style.setProperty('color', 'rgb(' + Math.round(out.r) + ',' + Math.round(out.g) + ',' + Math.round(out.b) + ')', 'important');
    }
  }

  var pend = null, pendingNodes = [];
  function queueSubtree(node) {
    if (!node || node.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(node.tagName)) return;
    if (node.closest && node.closest('.fn-progress,.fn-grain,.fn-rail,.fn-runhead')) return;
    for (var i = 0; i < pendingNodes.length; i++) {
      if (pendingNodes[i] === node || pendingNodes[i].contains(node)) return;
    }
    pendingNodes = pendingNodes.filter(function (existing) { return !node.contains(existing); });
    pendingNodes.push(node);
    clearTimeout(pend);
    pend = setTimeout(function () {
      var batch = pendingNodes.slice();
      pendingNodes = [];
      batch.forEach(function (subtree) {
        if (d.documentElement.contains(subtree)) guard(subtree, false);
      });
    }, 180);
  }

  if (d.readyState === 'complete') setTimeout(function () { guard(); }, 300);
  else window.addEventListener('load', function () { setTimeout(function () { guard(); }, 300); });

  if ('MutationObserver' in window) {
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        Array.prototype.forEach.call(mutations[i].addedNodes, queueSubtree);
      }
    }).observe(d.querySelector('main') || d.body, { childList: true, subtree: true });

    new MutationObserver(function () {
      clearFixes();
      setTimeout(function () { guard(); }, 120);
    }).observe(root, { attributes: true, attributeFilter: ['data-av-theme'] });
  }
})();
