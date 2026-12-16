(() => {
  'use strict';
  const main = document.querySelector('main');
  const hero = document.querySelector('.home-hero');
  if (!main || !hero || hero.dataset.avantyEdition === 'intellectual-house') return;
  document.documentElement.classList.add('av-home-editorial');
  hero.dataset.avantyEdition = 'intellectual-house';

  const setText = (selector, value, root = document) => {
    const node = root.querySelector(selector);
    if (node) node.textContent = value;
    return node;
  };
  const setHTML = (selector, value, root = document) => {
    const node = root.querySelector(selector);
    if (node) node.innerHTML = value;
    return node;
  };

  // 01 — Hero: preserve the official shell, remove the synthetic placeholder.
  hero.querySelector('.av-home-monument')?.remove();
  hero.querySelector('.home-archive-visual')?.remove();
  hero.querySelector('.av-home-edition')?.remove();
  hero.classList.remove('av-home-monumental');
  const title = hero.querySelector('#home-title');
  if (title) {
    title.innerHTML = '<span>As ideias moldam o mundo.</span><em>Compreendê-las é compreender a civilização.</em>';
    title.setAttribute('aria-label', 'As ideias moldam o mundo. Compreendê-las é compreender a civilização.');
  }
  setText('.home-kicker', 'POLÍTICA · FILOSOFIA · ECONOMIA · HISTÓRIA · RELAÇÕES INTERNACIONAIS', hero);
  setText('.home-lead',
    'A AVANTY é uma plataforma editorial independente dedicada a investigar ideias, instituições e disputas que organizam a vida coletiva.',
    hero);

  const actions = hero.querySelector('.home-hero-actions');
  if (actions) {
    actions.innerHTML = '<a class="home-primary-link" href="#explorar">EXPLORAR A AVANTY <span aria-hidden="true">↗</span></a><a class="home-secondary-link" href="/sobre/">CONHECER A INSTITUIÇÃO <span aria-hidden="true">↗</span></a>';
  }

  const shell = hero.querySelector('.home-hero-shell');
  if (shell && !shell.querySelector('.av-home-artwork')) {
    const artwork = document.createElement('figure');
    artwork.className = 'av-home-artwork';
    artwork.setAttribute('aria-labelledby', 'av-home-artwork-caption');
    artwork.innerHTML =
      '<div class="av-home-artwork-index"><span>ARQUIVO VISUAL · 01</span><span>RENASCIMENTO ITALIANO</span></div>' +
      '<div class="av-home-artwork-frame">' +
        '<img src="https://upload.wikimedia.org/wikipedia/commons/thumb/4/84/Raphael_School_of_Athens.jpg/1920px-Raphael_School_of_Athens.jpg" ' +
        'srcset="https://upload.wikimedia.org/wikipedia/commons/thumb/4/84/Raphael_School_of_Athens.jpg/960px-Raphael_School_of_Athens.jpg 960w, https://upload.wikimedia.org/wikipedia/commons/thumb/4/84/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg 1280w, https://upload.wikimedia.org/wikipedia/commons/thumb/4/84/Raphael_School_of_Athens.jpg/1920px-Raphael_School_of_Athens.jpg 1920w" ' +
        'sizes="(max-width: 900px) 94vw, 47vw" ' +
        'alt="Afresco A Escola de Atenas, de Rafael, com filósofos da Antiguidade reunidos em uma arquitetura monumental." ' +
        'width="1920" height="1253" loading="eager" fetchpriority="high" decoding="async">' +
        '<span class="av-home-artwork-seal" aria-hidden="true">AV<small>01</small></span>' +
      '</div>' +
      '<figcaption id="av-home-artwork-caption">' +
        '<strong>Rafael · A Escola de Atenas</strong>' +
        '<span>1509–1511 · Afresco · Vaticano · <a href="https://commons.wikimedia.org/wiki/File:Raphael_School_of_Athens.jpg" target="_blank" rel="noopener noreferrer">Domínio público e registro da obra ↗</a></span>' +
      '</figcaption>' +
      '<div class="av-home-artwork-foot"><span>PLATÃO · ARISTÓTELES · A TRADIÇÃO DO PENSAMENTO</span><i></i><span>01 / 07</span></div>';
    shell.append(artwork);
    artwork.querySelector('img')?.addEventListener('error', () => artwork.classList.add('is-image-unavailable'), { once: true });
  }

  const bottomline = hero.querySelector('.home-hero-bottomline');
  if (bottomline) {
    const spans = bottomline.querySelectorAll('span');
    if (spans[0]) spans[0].textContent = 'CLÁSSICA EM ESSÊNCIA · CONTEMPORÂNEA EM EXPRESSÃO';
    if (spans[1]) spans[1].textContent = '07 CAMPOS DE CONHECIMENTO';
  }

  // 02 — Manifesto: promote the existing four editorial principles.
  const manifesto = main.querySelector('.home-trust-ribbon');
  if (manifesto) {
    manifesto.id = 'manifesto';
    manifesto.classList.add('av-home-manifesto');
    if (!manifesto.querySelector('.av-home-manifesto-heading')) {
      const heading = document.createElement('div');
      heading.className = 'av-home-manifesto-heading';
      heading.innerHTML =
        '<div><span class="home-eyebrow">01 / MANIFESTO · THE INTELLECTUAL HOUSE</span>' +
        '<h2>Compreender exige <em>contexto, pluralidade e método.</em></h2></div>' +
        '<p>As ideias não existem isoladas. Seu sentido se revela no tempo, nas instituições, nos conflitos e nas fontes que as sustentam. A AVANTY aproxima perspectivas para investigar essa complexidade sem reduzi-la a respostas fáceis.</p>';
      manifesto.prepend(heading);
    }
  }

  // 03 — The seven-field atlas remains interactive.
  const explorer = main.querySelector('.home-explorer');
  if (explorer) {
    setText('.home-eyebrow', '02 / EXPOSIÇÃO PERMANENTE · 07 CAMPOS', explorer);
    setHTML('#home-explorer-title', 'Sete campos.<br><em>Uma mesma realidade.</em>', explorer);
    setText('.home-section-heading > p',
      'Política, economia, filosofia e história se atravessam. Escolha um campo para revelar perguntas, conceitos e caminhos de leitura.',
      explorer);
    setText('.av-atlas-heading .av-eyebrow', 'CARTOGRAFIA DAS IDEIAS · EXPOSIÇÃO INTERATIVA', explorer);
    setHTML('.av-atlas-heading h3', 'Um mapa para <em>ler o mundo.</em>', explorer);
  }

  // 04 — The existing Rio visual archive becomes the featured dossier.
  const dossier = main.querySelector('.av-archive-section');
  if (dossier) {
    dossier.classList.add('av-home-dossier');
    setText('.av-archive-head .eyebrow', '03 / DOSSIÊ VISUAL · TERRITÓRIO E ECONOMIA', dossier);
    setText('.av-archive-head h2', 'A cidade como documento.', dossier);
  }

  // 05 — Existing source pillars become the Library/acervo section.
  const library = main.querySelector('.home-pillars');
  if (library) {
    library.classList.add('av-home-library');
    setText('.section-head .eyebrow', '04 / BIBLIOTECA E ACERVO', library);
    setHTML('.section-head h2', 'Uma biblioteca para pensar<br><em>por relações.</em>', library);
    setText('.section-head > p',
      'Explore campos de estudo, autores, correntes, conceitos e documentos. Acompanhe diferentes interpretações até suas referências.',
      library);
  }

  // 06 — Academy and Laboratory stay as two accessible paths.
  const pathways = main.querySelector('.home-pathways');
  if (pathways) {
    pathways.classList.add('av-home-pathways');
    setText('.home-pathways-heading .home-eyebrow', '05 / FORMAÇÃO E INVESTIGAÇÃO', pathways);
    setHTML('.home-pathways-heading h2', 'Estude ideias.<br><em>Investigue o mundo.</em>', pathways);
    setText('.home-pathways-heading > p',
      'Percursos de formação e instrumentos de análise para aprofundar repertório, comparar tradições e investigar relações.',
      pathways);

    const tablist = pathways.querySelector('.home-path-tabs');
    const panelLibrary = pathways.querySelector('#home-panel-library');
    const tabLibrary = pathways.querySelector('[data-home-path="library"]');

    if (library && panelLibrary) {
      const tags = panelLibrary.querySelector('.home-panel-tags');
      if (tags && !library.querySelector('.av-home-library-taxonomy')) {
        const taxonomy = document.createElement('div');
        taxonomy.className = 'av-home-library-taxonomy';
        taxonomy.innerHTML = '<span>NO ACERVO</span>';
        taxonomy.append(tags.cloneNode(true));
        library.querySelector('.section-head')?.append(taxonomy);
      }
    }
    tabLibrary?.remove();
    panelLibrary?.remove();

    if (tablist) {
      const originalTabs = [...tablist.querySelectorAll('[data-home-path]')];
      const academyTab = originalTabs.find(tab => tab.dataset.homePath === 'academy');
      const labTab = originalTabs.find(tab => tab.dataset.homePath === 'lab');
      const tabs = [academyTab, labTab].filter(Boolean).map(tab => tab.cloneNode(true));
      tablist.replaceChildren(...tabs);

      const activate = activeTab => {
        tabs.forEach(tab => {
          const active = tab === activeTab;
          tab.setAttribute('aria-selected', String(active));
          tab.tabIndex = active ? 0 : -1;
          const panelId = tab.getAttribute('aria-controls');
          const panel = panelId ? pathways.querySelector('#' + panelId) : null;
          if (panel) {
            panel.hidden = !active;
            if (!tab.id) tab.id = 'home-tab-' + tab.dataset.homePath;
            panel.setAttribute('aria-labelledby', tab.id);
          }
        });
      };

      tabs.forEach((tab, index) => {
        const number = tab.querySelector('span');
        if (number) number.textContent = String(index + 1).padStart(2, '0');
        tab.addEventListener('click', () => activate(tab));
        tab.addEventListener('keydown', event => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const current = tabs.indexOf(tab);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
            (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          tabs[next].focus();
          activate(tabs[next]);
        });
      });
      if (tabs[0]) activate(tabs[0]);
    }
  }

  // 07 — Keep the original closing invitation and its links.
  const closing = main.querySelector('.home-final-cta');
  if (closing) {
    closing.classList.add('av-home-closing');
    setText('.home-eyebrow', '06 / CONTINUIDADE INSTITUCIONAL', closing);
    setHTML('.home-final-inner h2', 'A próxima pergunta<br><em>pode ser sua.</em>', closing);
  }

  // Reorder existing sections into the requested editorial narrative.
  [hero, manifesto, explorer, dossier, library, pathways, closing]
    .filter(Boolean)
    .forEach(section => main.append(section));

  const revealTargets = [
    manifesto?.querySelector('.av-home-manifesto-heading'),
    explorer?.querySelector('.home-section-heading'),
    explorer?.querySelector('.av-home-atlas'),
    dossier?.querySelector('.av-archive-head'),
    dossier?.querySelector('.av-archive-grid'),
    library?.querySelector('.section-head'),
    library?.querySelector('.grid'),
    pathways?.querySelector('.home-path-layout'),
    closing?.querySelector('.home-final-inner')
  ].filter(Boolean);

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
    revealTargets.forEach(target => {
      target.classList.add('av-home-reveal');
      observer.observe(target);
    });
  }
})();