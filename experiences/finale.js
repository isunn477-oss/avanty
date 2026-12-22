/* AVANTY â€” FINALE: movimento, acabamento e salvaguardas de legibilidade */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('fn-js');

  function el(tag, cls) { var n = d.createElement(tag); n.className = cls; n.setAttribute('aria-hidden', 'true'); return n; }

  /* ---- camadas atmosfÃ©ricas ---- */
  var prog = el('div', 'fn-progress'), grain = el('div', 'fn-grain');
  d.body.appendChild(prog); d.body.appendChild(grain);

  /* ---- rolagem: progresso, cabeÃ§alho, paralaxe ---- */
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




  /* ---- tÃ­tulos duplicados (mesmo texto repetido num painel interno) ---- */
  function dedupeHeads() {
    var seen = {};
    Array.prototype.forEach.call(d.querySelectorAll('main h2'),¶»§q«^