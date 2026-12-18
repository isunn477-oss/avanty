/* AVANTY — editorial art direction: authentic works, restrained composition, no synthetic hero panels. */
(function () {
  'use strict';

  var root = document.documentElement;
  var page = root.getAttribute('data-av-page') || '';

  var works = {
    library: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/6/61/Biblioth%C3%A8que_Sainte-Genevi%C3%A8ve_1859.jpg',
      alt: 'Gravura histórica do interior da Biblioteca Sainte-Geneviève, em Paris.',
      caption: 'Bibliothèque Sainte-Geneviève · 1859',
      source: 'https://commons.wikimedia.org/wiki/File:Biblioth%C3%A8que_Sainte-Genevi%C3%A8ve_1859.jpg',
      sourceLabel: 'Ver obra',
      fit: 'cover'
    },
    academy: {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Rembrandt_-_The_Anatomy_Lesson_of_Dr_Nicolaes_Tulp.jpg/1280px-Rembrandt_-_The_Anatomy_Lesson_of_Dr_Nicolaes_Tulp.jpg',
      alt: 'Rembrandt retrata o médico Nicolaes Tulp ensinando anatomia a um grupo de estudantes.',
      caption: 'Rembrandt · A Lição de Anatomia do Dr. Tulp · 1632',
      source: 'https://commons.wikimedia.org/wiki/File:Rembrandt_-_The_Anatomy_Lesson_of_Dr._Nicolaes_Tulp.jpg',
      sourceLabel: 'Ver obra',
      fit: 'cover'
    },
    lab: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Minard.png',
      alt: 'Mapa figurativo de Charles Minard que relaciona deslocamento, efetivos militares e temperatura na campanha da Rússia.',
      caption: 'Charles Minard · Campanha da Rússia · 1869',
      source: 'https://commons.wikimedia.org/wiki/File:Minard.png',
      sourceLabel: 'Ver documento',
      fit: 'wide'
    },
    institution: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace-of-Westminster.png',
      alt: 'Gravura histórica do Palácio de Westminster publicada na Encyclopaedia Britannica.',
      caption: 'Palácio de Westminster · Encyclopaedia Britannica · 1911',
      source: 'https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace_of_Westminster.png',
      sourceLabel: 'Ver gravura',
      fit: 'cover'
    },
    currents: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Eug%C3%A8ne_Delacroix_-_Liberty_Leading_the_People_%2828th_July_1830%29_-_WGA6177.jpg',
      alt: 'A Liberdade Guiando o Povo, pintura de Eugène Delacroix, de 1830.',
      caption: 'Eugène Delacroix · A Liberdade Guiando o Povo · 1830',
      source: 'https://commons.wikimedia.org/wiki/File:Eug%C3%A8ne_Delacroix_-_Liberty_Leading_the_People_(28th_July_1830)_-_WGA6177.jpg',
      sourceLabel: 'Ver obra',
      fit: 'cover'
    },
    economy: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/d/de/Wealth_of_Nations_title.jpg',
      alt: 'Página de rosto da edição de 1776 de A Riqueza das Nações, de Adam Smith.',
      caption: 'Adam Smith · A Riqueza das Nações · 1776',
      source: 'https://commons.wikimedia.org/wiki/File:Wealth_of_Nations_title.jpg',
      sourceLabel: 'Ver documento',
      fit: 'contain'
    },
    state: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace-of-Westminster.png',
      alt: 'Gravura do Palácio de Westminster, símbolo histórico do parlamento britânico.',
      caption: 'Palácio de Westminster · 1911',
      source: 'https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace_of_Westminster.png',
      sourceLabel: 'Ver gravura',
      fit: 'cover'
    },
    thinkers: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/d/db/Plato_bust.png',
      alt: 'Busto clássico de Platão.',
      caption: 'Platão · retrato escultórico',
      source: 'https://commons.wikimedia.org/wiki/File:Plato_bust.png',
      sourceLabel: 'Ver imagem',
      fit: 'contain'
    },
    'course-thought': {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg',
      alt: 'A Escola de Atenas, afresco de Rafael que reúne filósofos e estudiosos da Antiguidade.',
      caption: 'Rafael · A Escola de Atenas · 1509–1511',
      source: 'https://commons.wikimedia.org/wiki/File:Raphael_School_of_Athens.jpg',
      sourceLabel: 'Ver obra',
      fit: 'cover'
    },
    'course-world': {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg/1280px-Map_of_the_world_as_known_to_the_ancients.jpg',
      alt: 'Mapa histórico do mundo conhecido na Antiguidade.',
      caption: 'Cartografia histórica · o mundo antigo',
      source: 'https://commons.wikimedia.org/wiki/File:Map_of_the_world_as_known_to_the_ancients.jpg',
      sourceLabel: 'Ver mapa',
      fit: 'contain'
    },
    'course-power': {
      src: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace-of-Westminster.png',
      alt: 'Gravura histórica do Palácio de Westminster.',
      caption: 'Palácio de Westminster · 1911',
      source: 'https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace_of_Westminster.png',
      sourceLabel: 'Ver gravura',
      fit: 'cover'
    },
    publication: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Eug%C3%A8ne_Delacroix_-_Liberty_Leading_the_People_%2828th_July_1830%29_-_WGA6177.jpg',
      alt: 'A Liberdade Guiando o Povo, de Eugène Delacroix.',
      caption: 'Eugène Delacroix · 1830',
      source: 'https://commons.wikimedia.org/wiki/File:Eug%C3%A8ne_Delacroix_-_Liberty_Leading_the_People_(28th_July_1830)_-_WGA6177.jpg',
      sourceLabel: 'Ver obra',
      fit: 'cover'
    },
    method: {
      src: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Minard.png',
      alt: 'Visualização estatística histórica de Charles Minard, que integra percurso, dimensão e temperatura.',
      caption: 'Charles Minard · cartografia estatística · 1869',
      source: 'https://commons.wikimedia.org/wiki/File:Minard.png',
      sourceLabel: 'Ver documento',
      fit: 'wide'
    },
    'material-thought': {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg',
      alt: 'A Escola de Atenas, afresco de Rafael.',
      caption: 'Rafael · A Escola de Atenas · 1509–1511',
      source: 'https://commons.wikimedia.org/wiki/File:Raphael_School_of_Athens.jpg',
      sourceLabel: 'Ver obra',
      fit: 'cover'
    },
    'material-world': {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg/1280px-Map_of_the_world_as_known_to_the_ancients.jpg',
      alt: 'Mapa histórico do mundo conhecido na Antiguidade.',
      caption: 'Cartografia histórica · o mundo antigo',
      source: 'https://commons.wikimedia.org/wiki/File:Map_of_the_world_as_known_to_the_ancients.jpg',
      sourceLabel: 'Ver mapa',
      fit: 'contain'
    },
    'material-power': {
      src: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace-of-Westminster.png',
      alt: 'Gravura histórica do Palácio de Westminster.',
      caption: 'Palácio de Westminster · 1911',
      source: 'https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace-of-Westminster.png',
      sourceLabel: 'Ver gravura',
      fit: 'cover'
    }
  };

  var work = works[page];
  if (!work || page === 'home' || root.getAttribute('data-av-editorial-art') === '1') return;

  var main = document.querySelector('main');
  var h1 = main && main.querySelector('h1');
  if (!h1) return;

  var hero = h1.closest('.lab-hero,.academy-hero,.institution-hero,.currents-hero,.course-hero,.page-head,.av-library-head');
  if (!hero) hero = h1.closest('section') || h1.parentElement;
  if (!hero) return;

  var contentRoot = h1.closest('.lab-wrap') || h1.closest('.academy-wrap') ||
    h1.closest('.course-wrap') || h1.closest('.wrap') || hero;
  if (!contentRoot || !hero.contains(contentRoot)) contentRoot = hero;

  function directChild(container, node) {
    var current = node;
    while (current && current.parentElement && current.parentElement !== container) current = current.parentElement;
    return current && current.parentElement === container ? current : null;
  }

  // Remove the generated analysis dashboard and any unrelated hero media.
  var markerPattern = /ESTA[CÇ][AÃ]O\s+DE\s+AN[AÁ]LISE|DASHBOARD|PAINEL\s+DE\s+AN[AÁ]LISE|VISUALIZA[CÇ][AÃ]O\s+SINT[EÉ]TICA/i;
  var markerNodes = Array.prototype.slice.call(hero.querySelectorAll('*'));
  markerNodes.forEach(function (node) {
    if (node.children.length || !markerPattern.test(node.textContent || '')) return;
    var top = directChild(contentRoot, node);
    if (top && top !== contentRoot && !top.contains(h1)) top.remove();
  });

  // Remove repeated section labels; the page title already tells the visitor where they are.
  Array.prototype.slice.call(hero.querySelectorAll(
    '.eyebrow,.breadcrumbs,.lab-meta,.academy-kicker,.academy-overline,.av-eyebrow'
  )).forEach(function (node) { node.remove(); });
  var repeatedLabel = /^(?:AVANTY\\s*[\\/·—-]|0?\\d{1,2}\\s*[\\/·—-])\\s*(?:LABORAT[ÓO]RIO|PESQUISA|INVESTIGA[CÇ][AÃ]O|INSTRUMENTOS DE INVESTIGA[CÇ][AÃ]O|ACERVO|FORMA[CÇ][AÃ]O|INSTITUI[CÇ][AÃ]O|MÉTODO|FONTES|CRÉDITOS)(?:\\b|\\s|$)/i;
  Array.prototype.slice.call(hero.querySelectorAll('p,span,small,div,strong'))
    .forEach(function (node) {
      if (node === h1 || node.contains(h1) || node.children.length > 1) return;
      var text = (node.textContent || '').replace(/\\s+/g, ' ').trim();
      if (text && text.length < 100 && repeatedLabel.test(text)) node.remove();
    });

  // Strip any remaining generated image/diagram block from the hero.
  Array.prototype.slice.call(contentRoot.children).forEach(function (node) {
    if (node.contains(h1)) return;
    if (node.matches('img,svg,canvas') || node.querySelector('img,svg,canvas')) node.remove();
  });
  Array.prototype.slice.call(hero.querySelectorAll('img,svg,canvas')).forEach(function (media) {
    if (contentRoot.contains(media)) return;
    var top = directChild(hero, media);
    if (top && !top.contains(h1)) top.remove();
  });

  var copy = document.createElement('div');
  copy.className = 'av-editorial-hero-copy';
  var nodes = Array.prototype.slice.call(contentRoot.childNodes);
  nodes.forEach(function (node) {
    if (node.nodeType === 1 && node.classList && node.classList.contains('av-editorial-hero-art')) return;
    copy.appendChild(node);
  });

  var figure = document.createElement('figure');
  figure.className = 'av-editorial-hero-art';
  figure.setAttribute('data-fit', work.fit);

  var image = document.createElement('img');
  image.src = work.src;
  image.alt = work.alt;
  image.loading = 'eager';
  image.decoding = 'async';
  image.fetchPriority = 'high';

  var caption = document.createElement('figcaption');
  var label = document.createElement('span');
  label.textContent = work.caption;

  var source = document.createElement('a');
  source.href = work.source;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = work.sourceLabel;
  source.setAttribute('aria-label', work.sourceLabel + ': ' + work.caption);

  caption.appendChild(label);
  caption.appendChild(source);
  figure.appendChild(image);
  figure.appendChild(caption);

  image.addEventListener('error', function () {
    figure.classList.add('is-image-unavailable');
  }, { once: true });

  contentRoot.innerHTML = '';
  contentRoot.appendChild(copy);
  contentRoot.appendChild(figure);

  hero.classList.add('av-editorial-hero');
  contentRoot.classList.add('av-editorial-hero-shell');
  root.setAttribute('data-av-editorial-art', '1');
})();
