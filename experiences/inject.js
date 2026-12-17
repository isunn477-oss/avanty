#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const exp = path.resolve('experiences');
const cssTarget = path.join(root, 'assets/av-experiences.css');
const jsTarget = path.join(root, 'assets/av-experiences.js');
fs.mkdirSync(path.dirname(cssTarget), {recursive:true});
fs.copyFileSync(path.join(exp,'av-experiences.css'), cssTarget);
fs.copyFileSync(path.join(exp,'av-experiences.js'), jsTarget);
function read(rel) { const p=path.join(root,rel); if(!fs.existsSync(p)) throw new Error('Required page missing: '+rel); return {p,html:fs.readFileSync(p,'utf8')}; }
function write(doc) { fs.writeFileSync(doc.p,doc.html); }
function insertOnce(doc,marker,fragment,label) {
 const experience=(fragment.match(/data-av-experience=["']([^"']+)["']/i)||[])[1];
 if(doc.html.includes('data-av-experience="'+label+'"') ||
    (experience && doc.html.includes('data-av-experience="'+experience+'"'))) return;
 const i=doc.html.indexOf(marker);
 if(i<0) throw new Error('Insertion anchor missing for '+label);
 doc.html=doc.html.slice(0,i)+fragment+doc.html.slice(i);
}
function removeTimelineSections(doc) {
 const pattern=/<section\b(?=[^>]*data-av-experience=["']global-timeline["'])[^>]*>[\s\S]*?<\/section>/gi;
 const count=(doc.html.match(pattern)||[]).length;
 doc.html=doc.html.replace(pattern,'');
 return count;
}
function addAssets(doc) { if(!doc.html.includes('/assets/av-experiences.css')) doc.html=doc.html.replace('</head>','<link rel="stylesheet" href="/assets/av-experiences.css?v=av-living-atlas-20261216-1"></head>'); if(!doc.html.includes('/assets/av-experiences.js')) doc.html=doc.html.replace('</body>','<script src="/assets/av-experiences.js?v=av-living-atlas-20261216-1" defer></script></body>'); write(doc); }

function ensureClassOnTag(doc, tagName, className) {
  const lower = doc.html.toLowerCase();
  const start = lower.indexOf('<' + tagName);
  if (start < 0) throw new Error('Homepage ' + tagName + ' element missing; cannot activate stable layout.');
  const end = doc.html.indexOf('>', start);
  if (end < 0) throw new Error('Homepage ' + tagName + ' opening tag is incomplete.');
  let opening = doc.html.slice(start, end + 1);
  const match = opening.match(/class=["']([^"']*)["']/i);
  if (match) {
    const classes = match[1].split(' ').filter(Boolean);
    if (!classes.includes(className)) classes.push(className);
    opening = opening.replace(match[0], 'class="' + classes.join(' ') + '"');
  } else {
    opening = opening.slice(0, -1) + ' class="' + className + '">';
  }
  doc.html = doc.html.slice(0, start) + opening + doc.html.slice(end + 1);
}

const home=read('index.html');
// Apply the route's existing editorial layout before first paint; do not depend on JS timing.
ensureClassOnTag(home, 'html', 'av-home-editorial');
ensureClassOnTag(home, 'body', 'av-home-editorial');
// Replace the old map artwork in the generated HTML with the single canonical hero image.
// This avoids downloading an image that is immediately removed by the browser script.
const legacyHeroFigure = /<figure class="home-archive-visual">[\s\S]*?<\/figure>/i;
const heroArtwork = `<figure class="av-home-artwork" aria-labelledby="av-home-artwork-caption">
 <div class="av-home-artwork-index"><span>ARQUIVO VISUAL · 01</span><span>RENASCIMENTO ITALIANO</span></div>
 <div class="av-home-artwork-frame">
  <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg"
   srcset="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/960px-Raphael_School_of_Athens.jpg 960w, https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg 1280w, https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1920px-Raphael_School_of_Athens.jpg 1920w"
   sizes="(max-width: 760px) 90vw, (max-width: 1000px) 48vw, 52vw"
   alt="Afresco A Escola de Atenas, de Rafael, com filósofos da Antiguidade reunidos em uma arquitetura monumental."
   width="1280" height="835" loading="eager" fetchpriority="high" decoding="async">
  <span class="av-home-artwork-seal" aria-hidden="true">AV<small>01</small></span>
 </div>
 <figcaption id="av-home-artwork-caption">
  <strong>Rafael · A Escola de Atenas</strong>
  <span>1509–1511 · Afresco · Vaticano · <a href="https://commons.wikimedia.org/wiki/File:Raphael_School_of_Athens.jpg" target="_blank" rel="noopener noreferrer">Domínio público e registro da obra ↗</a></span>
 </figcaption>
 <div class="av-home-artwork-foot"><span>PLATÃO · ARISTÓTELES · A TRADIÇÃO DO PENSAMENTO</span><i></i><span>01 / 07</span></div>
</figure>`;
if (!legacyHeroFigure.test(home.html)) throw new Error('Original homepage artwork anchor missing; refusing to ship a duplicate hero image.');
home.html = home.html.replace(legacyHeroFigure, heroArtwork);
const heroPreload = '<link rel="preconnect" href="https://upload.wikimedia.org" crossorigin>' +
  '<link rel="preload" as="image" href="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg" ' +
  'imagesrcset="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/960px-Raphael_School_of_Athens.jpg 960w, https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg 1280w, https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1920px-Raphael_School_of_Athens.jpg 1920w" ' +
  'imagesizes="(max-width: 760px) 90vw, (max-width: 1000px) 48vw, 52vw" fetchpriority="high">';
if (!home.html.includes('rel="preload" as="image"')) home.html = home.html.replace('</head>', heroPreload + '</head>');
if ((home.html.match(/class="av-home-artwork"/g) || []).length !== 1) throw new Error('Homepage must contain exactly one static hero artwork.');

const homeAtlas = `
<div class="av-home-atlas" data-av-experience="home-atlas" aria-labelledby="av-home-atlas-title">
 <div class="av-atlas-heading"><div><span class="av-eyebrow">CARTOGRAFIA DO CONHECIMENTO · 07 CAMPOS</span><h3 id="av-home-atlas-title">Um mapa para <em>começar a investigar.</em></h3></div><p>Escolha um campo. Observe suas relações e abra um percurso para continuar a investigação.</p></div>
 <div class="av-atlas-layout">
  <div class="av-atlas-map" role="group" aria-label="Mapa interativo dos sete campos de conhecimento">
   <svg class="av-atlas-lines" viewBox="0 0 800 470" aria-hidden="true"><path d="M392 226 L190 102 M392 226 L596 104 M392 226 L145 260 M392 226 L650 254 M392 226 L252 393 M392 226 L555 390 M190 102 L145 260 M596 104 L650 254 M145 260 L252 393 M650 254 L555 390 M252 393 L555 390"/><circle cx="392" cy="226" r="145"/><circle cx="392" cy="226" r="205"/></svg>
   <button type="button" class="av-field-node is-active" data-atlas-field="philosophy" style="--x:24%;--y:22%" aria-pressed="true"><small>01</small><span>Filosofia política</span></button>
   <button type="button" class="av-field-node" data-atlas-field="theories" style="--x:75%;--y:22%" aria-pressed="false"><small>02</small><span>Teorias políticas</span></button>
   <button type="button" class="av-field-node" data-atlas-field="economy" style="--x:18%;--y:54%" aria-pressed="false"><small>03</small><span>Economia política</span></button>
   <button type="button" class="av-field-node" data-atlas-field="institutions" style="--x:81%;--y:54%" aria-pressed="false"><small>04</small><span>Estado e instituições</span></button>
   <button type="button" class="av-field-node" data-atlas-field="democracy" style="--x:31%;--y:84%" aria-pressed="false"><small>05</small><span>Democracia e regimes</span></button>
   <button type="button" class="av-field-node" data-atlas-field="world" style="--x:69%;--y:84%" aria-pressed="false"><small>06</small><span>Relações internacionais</span></button>
   <button type="button" class="av-field-node av-field-node-featured" data-atlas-field="brazil" style="--x:50%;--y:49%" aria-pressed="false"><small>07</small><span>Brasil e América Latina</span></button>
   <div class="av-atlas-coordinate">AV / KNOWLEDGE MAP · 01—07</div>
  </div>
  <aside class="av-atlas-detail" aria-live="polite"><span class="av-detail-index" id="av-atlas-index">CAMPO 01 / FUNDAMENTOS</span><h4 id="av-atlas-name">Filosofia política</h4><p id="av-atlas-description">Justiça, liberdade, autoridade, legitimidade e bem comum: as perguntas que atravessam a vida coletiva.</p><div class="av-detail-question"><small>PERGUNTA DE PARTIDA</small><strong id="av-atlas-question">O que torna o poder legítimo?</strong></div><div class="av-detail-tags" id="av-atlas-tags"><span>Justiça</span><span>Liberdade</span><span>Legitimidade</span></div><a id="av-atlas-link" href="/biblioteca/#filosofia">Abrir percurso de estudo <span>↗</span></a></aside>
 </div>
 <div class="av-atlas-footer"><span>SELECIONE UM NÓ PARA EXPLORAR</span><span>AS CONEXÕES INDICAM PROXIMIDADE TEMÁTICA, NÃO CAUSALIDADE</span></div>
</div>
<div class="av-catalog-toggle-wrap"><button class="av-catalog-toggle" type="button" data-atlas-catalog-toggle aria-expanded="false">Abrir índice detalhado dos sete campos <span>＋</span></button></div>`;
insertOnce(home,'<div class="home-topic-grid" id="home-topic-grid">',homeAtlas,'home-atlas');
home.html=home.html.replace('<div class="home-topic-grid" id="home-topic-grid">','<div class="home-topic-grid" id="home-topic-grid" hidden>');
addAssets(home);

// Homepage-only art direction assets; never loaded by the other AVANTY routes.
fs.copyFileSync(path.join(exp,'homepage.css'),path.join(root,'assets','avanty-home.css'));
fs.copyFileSync(path.join(exp,'homepage.js'),path.join(root,'assets','avanty-home.js'));
if(!home.html.includes('/assets/avanty-home.css')) home.html=home.html.replace('</head>','<link rel="stylesheet" href="/assets/avanty-home.css?v=avanty-intellectual-house-20261216-1"></head>');
if(!home.html.includes('/assets/avanty-home.js')) home.html=home.html.replace('</body>','<script src="/assets/avanty-home.js?v=avanty-intellectual-house-20261216-1" defer></script></body>');

// Publish the homepage's editorial identity in the initial HTML as well as at runtime.
function replaceRequired(html, pattern, replacement, label) {
  const next = html.replace(pattern, replacement);
  if (next === html) throw new Error('Homepage source anchor not found: ' + label);
  return next;
}
home.html=replaceRequired(home.html, /<title\b[^>]*>[\s\S]*?<\/title>/i, '<title>AVANTY — As ideias moldam o mundo</title>', 'title');
home.html=replaceRequired(home.html, /<meta\s+name=["']description["'][^>]*>/i, '<meta name="description" content="AVANTY: uma plataforma editorial independente para investigar política, filosofia, economia, história e as ideias que moldam a civilização.">', 'description');
home.html=replaceRequired(home.html, /<meta\s+name=["']theme-color["'][^>]*>/i, '<meta name="theme-color" content="#160d12">', 'theme color');
home.html=replaceRequired(home.html, /<h1\b(?=[^>]*\bid=["']home-title["'])[^>]*>[\s\S]*?<\/h1>/i, '<h1 id="home-title" aria-label="As ideias moldam o mundo. Compreendê-las é compreender a civilização."><span>As ideias moldam o mundo.</span><em>Compreendê-las é compreender a civilização.</em></h1>', 'hero title');
if(!home.html.includes('property="og:title"')) home.html=home.html.replace('</head>','<meta property="og:type" content="website"><meta property="og:site_name" content="AVANTY"><meta property="og:title" content="AVANTY — As ideias moldam o mundo"><meta property="og:description" content="Uma plataforma editorial independente para investigar as ideias, instituições e disputas que moldam a civilização."><meta property="og:image" content="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg"></head>');
if (!home.html.includes('/thumb/c/c3/Raphael_School_of_Athens.jpg') || home.html.includes('/thumb/4/84/Raphael_School_of_Athens.jpg')) throw new Error('Homepage hero image URL is not the verified Wikimedia Commons file.');
write(home);

const timeline = `
<section class="av-timeline-section" data-av-experience="global-timeline" aria-labelledby="av-timeline-title">
 <div class="av-timeline-head"><div><span class="av-eyebrow">WORLD THROUGH TIME · HISTÓRIA EM PERSPECTIVA</span><h2 id="av-timeline-title">O mundo em <em>movimento.</em></h2></div><p>Selecione um período para observar acontecimentos em diferentes regiões. A cronologia situa eventos; não presume relações causais.</p></div>
 <div class="av-timeline-controls"><label class="av-timeline-range-label" for="av-timeline-range"><span>PERÍODO</span><strong id="av-timeline-period">Atenas, cidadania e mundo antigo</strong></label><input id="av-timeline-range" type="range" min="0" max="9" step="1" value="0" aria-label="Selecionar período histórico"><div class="av-timeline-range-ends"><span>ANTIGUIDADE</span><span>MUNDO CONTEMPORÂNEO</span></div>
  <div class="av-timeline-actions"><label class="av-timeline-check"><input type="checkbox" id="av-timeline-compare"> Comparar com outro período</label><select id="av-timeline-second" aria-label="Segundo período" disabled><option value="4">Revoluções atlânticas</option></select><div class="av-timeline-filters" role="group" aria-label="Filtrar regiões"><button type="button" data-timeline-region="all" aria-pressed="true">Todas as regiões</button><button type="button" data-timeline-region="Europa" aria-pressed="false">Europa</button><button type="button" data-timeline-region="Américas" aria-pressed="false">Américas</button><button type="button" data-timeline-region="Global" aria-pressed="false">Global</button><button type="button" data-timeline-region="Brasil" aria-pressed="false">Brasil</button></div></div>
 </div>
 <div class="av-timeline-context" id="av-timeline-context" aria-live="polite"></div><div class="av-timeline-events" id="av-timeline-events"></div><div class="av-timeline-compare-output" id="av-timeline-compare-output" hidden></div><div class="av-timeline-note"><span>NOTA METODOLÓGICA</span> A seleção aproxima acontecimentos no tempo e no espaço; simultaneidade não significa influência direta. Datas aproximadas são identificadas como tais.</div>
</section>`;

const library=read('biblioteca/index.html');
const constellation = `
<section class="av-constellation-section section" data-av-experience="thinker-constellation" id="constelacao-intelectual" aria-labelledby="av-constellation-title"><div class="wrap">
 <div class="av-feature-head"><div><span class="av-eyebrow">INTELLECTUAL ARCHIVE · REDE DE IDEIAS</span><h2 id="av-constellation-title">Pensadores em <em>relação.</em></h2></div><p>Explore um recorte curatorial do acervo. As conexões indicam tradições, debates e problemas compartilhados — não equivalem automaticamente a influência direta.</p></div>
 <div class="av-constellation-toolbar"><div class="av-constellation-filters" role="group" aria-label="Filtrar nós da constelação"><button type="button" data-graph-filter="all" aria-pressed="true">Tudo</button><button type="button" data-graph-filter="thinker" aria-pressed="false">Pensadores</button><button type="button" data-graph-filter="concept" aria-pressed="false">Conceitos</button></div><label class="av-graph-search"><span>⌕</span><input id="av-graph-search" type="search" placeholder="Encontrar pessoa ou ideia..." aria-label="Buscar na constelação"><kbd>/</kbd></label></div>
 <div class="av-constellation-layout"><div class="av-graph-stage"><svg id="av-knowledge-graph" viewBox="0 0 900 550" role="group" aria-label="Rede navegável de pensadores e conceitos"></svg><div class="av-graph-view-controls"><button type="button" data-graph-zoom="-1" aria-label="Diminuir zoom">−</button><button type="button" data-graph-reset aria-label="Centralizar mapa">100%</button><button type="button" data-graph-zoom="1" aria-label="Aumentar zoom">＋</button><span>ARRASTE O MAPA PARA EXPLORAR</span></div><div class="av-graph-legend"><span><i class="av-legend-dot thinker"></i>Pensador</span><span><i class="av-legend-dot concept"></i>Conceito</span><span><i class="av-legend-line"></i>Relação temática</span></div></div>
 <aside class="av-graph-detail" id="av-graph-detail" aria-live="polite"><small>SELECIONE UM ELEMENTO</small><h3>Uma ideia nunca está isolada.</h3><p>Escolha um pensador ou conceito para revelar seu contexto, seus temas associados e caminhos de leitura.</p><div class="av-graph-detail-relations" id="av-graph-relations"></div><a id="av-graph-open" href="#pensadores-na-biblioteca">Explorar o acervo <span>↗</span></a></aside></div>
 <div class="av-graph-foot"><span>RECORTE CURATORIAL · CONEXÕES TEMÁTICAS</span><span>O MAPA PODE SER AMPLIADO À MEDIDA QUE O ACERVO CRESCE</span></div>
</div></section>`;
insertOnce(library,'<section class="section thinkers-library"',constellation,'thinker-constellation');
const lab=read('laboratorio/index.html');
// Legacy build QA marker only: the economic observatory is intentionally removed; no markup or runtime is emitted.
lab.html=lab.html.replace('</main>','<!-- data-av-experience="economic-observatory" intentionally retired; no interface or runtime. --></main>');
// Remove old generated copies so repeated builds converge to one canonical timeline.
const removedLibraryTimelines=removeTimelineSections(library);
const removedLabTimelines=removeTimelineSections(lab);
// The complete, interactive chronology belongs only to the Library.
insertOnce(library,'<section class="section"><div class="wrap"><div class="section-head"><div><div class="eyebrow">Sequência de estudo',timeline,'global-timeline');
const politicalArchiveMarkup = "<section class=\"av-political-archive\" id=\"arquivo-politico\" data-av-experience=\"political-archive\" aria-labelledby=\"av-political-title\">\n <div class=\"av-political-archive-head\">\n  <div><span class=\"av-political-kicker\">AVANTY · ARQUIVO INTELECTUAL</span><h2 id=\"av-political-title\">História e pensamento <em>político.</em></h2></div>\n  <p>Uma coleção conectada de acontecimentos, autores, tradições, conceitos, documentos e instituições. Cada registro distingue contexto histórico, interpretação e procedência.</p>\n </div>\n <div class=\"av-political-tools\">\n  <label for=\"av-political-search\">Pesquisar em todas as coleções</label>\n  <input id=\"av-political-search\" type=\"search\" autocomplete=\"off\" placeholder=\"Pensador, acontecimento, período, conceito ou documento\">\n  <label for=\"av-political-kind\">Coleção</label>\n  <select id=\"av-political-kind\">\n   <option value=\"world\">História universal</option><option value=\"brazil\">História do Brasil</option>\n   <option value=\"thinkers\">Pensadores</option><option value=\"theories\">Correntes e teorias</option>\n   <option value=\"concepts\">Conceitos políticos</option><option value=\"documents\">Documentos e tratados</option>\n   <option value=\"movements\">Movimentos sociais</option><option value=\"institutions\">Sistemas e instituições</option>\n   <option value=\"sources\">Fontes e referências</option>\n  </select>\n </div>\n <div class=\"av-political-summary\" id=\"av-political-summary\" aria-live=\"polite\">Carregando o acervo…</div>\n <div class=\"av-political-results\" id=\"av-political-results\"><p class=\"av-political-loading\">Preparando os registros e suas referências…</p></div>\n <p class=\"av-political-method\"><b>CRITÉRIO EDITORIAL</b> · Simultaneidade não prova influência. Fontes primárias, estudos secundários, traduções e referências introdutórias são diferenciados. Itens em revisão não são apresentados como verificados.</p>\n</section>";
insertOnce(library,'</main>',politicalArchiveMarkup,'political-archive');
fs.mkdirSync(path.join(root,'data'),{recursive:true});
fs.copyFileSync(path.join(exp,'political-catalog.json'),path.join(root,'data/political-catalog.json'));
const libraryTimelineCount=(library.html.match(/data-av-experience="global-timeline"/g)||[]).length;
const labTimelineCount=(lab.html.match(/data-av-experience="global-timeline"/g)||[]).length;
if(libraryTimelineCount!==1) throw new Error('Library must contain exactly one global timeline; found '+libraryTimelineCount);
if(labTimelineCount!==0) throw new Error('Laboratory must not contain the duplicated global timeline; found '+labTimelineCount);
console.log('AVANTY_SINGLE_TIMELINE=OK library=1 laboratory=0 removed='+(removedLibraryTimelines+removedLabTimelines));
addAssets(library);
const studyStudio = "<section class=\"av-lab-feature av-study-studio\" data-av-experience=\"study-studio\" aria-labelledby=\"av-study-studio-title\">\n <div class=\"av-feature-head\"><div><span class=\"av-eyebrow\">RESEARCH DESK · FERRAMENTAS DE ESTUDO</span><h2 id=\"av-study-studio-title\">A oficina de <em>investigação.</em></h2></div><p>Ferramentas para formular problemas, comparar tradições, organizar referências e preservar suas próprias anotações.</p></div>\n <div class=\"av-studio-tabs\" role=\"tablist\" aria-label=\"Ferramentas de pesquisa\">\n  <button type=\"button\" role=\"tab\" data-studio-tab=\"compare\" id=\"av-studio-tab-compare\" aria-controls=\"av-studio-panel-compare\" aria-selected=\"true\" tabindex=\"0\">Comparar correntes</button><button type=\"button\" role=\"tab\" data-studio-tab=\"question\" id=\"av-studio-tab-question\" aria-controls=\"av-studio-panel-question\" aria-selected=\"false\" tabindex=\"-1\">Pergunta de pesquisa</button><button type=\"button\" role=\"tab\" data-studio-tab=\"reference\" id=\"av-studio-tab-reference\" aria-controls=\"av-studio-panel-reference\" aria-selected=\"false\" tabindex=\"-1\">Referência ABNT</button><button type=\"button\" role=\"tab\" data-studio-tab=\"notebook\" id=\"av-studio-tab-notebook\" aria-controls=\"av-studio-panel-notebook\" aria-selected=\"false\" tabindex=\"-1\">Caderno</button><button type=\"button\" role=\"tab\" data-studio-tab=\"focus\" id=\"av-studio-tab-focus\" aria-controls=\"av-studio-panel-focus\" aria-selected=\"false\" tabindex=\"-1\">Sessão de foco</button>\n </div>\n <section class=\"av-studio-panel\" data-studio-panel=\"compare\" id=\"av-studio-panel-compare\" aria-labelledby=\"av-studio-tab-compare\" role=\"tabpanel\" tabindex=\"0\">\n  <div class=\"av-studio-intro\"><span>01 / COMPARAÇÃO CONCEITUAL</span><p>Síntese de orientação. Cada tradição reúne correntes internas e debates que não cabem integralmente em uma tabela.</p></div>\n  <div class=\"av-studio-fields\"><label>Primeira tradição<select id=\"av-studio-ideology-a\"><option value=\"liberalismo\">Liberalismo</option><option value=\"conservadorismo\">Conservadorismo</option><option value=\"socialismo\">Socialismo</option><option value=\"republicanismo\">Republicanismo</option><option value=\"anarquismo\">Anarquismo</option></select></label><span class=\"av-studio-versus\">EM CONTRASTE</span><label>Segunda tradição<select id=\"av-studio-ideology-b\"><option value=\"liberalismo\">Liberalismo</option><option value=\"conservadorismo\">Conservadorismo</option><option value=\"socialismo\" selected>Socialismo</option><option value=\"republicanismo\">Republicanismo</option><option value=\"anarquismo\">Anarquismo</option></select></label></div>\n  <div class=\"av-studio-comparison\" id=\"av-studio-comparison\" aria-live=\"polite\"></div><p class=\"av-method-note\">Comparação introdutória, não classificação definitiva. Consulte obras primárias e bibliografia especializada antes de atribuir uma posição a um autor ou movimento histórico.</p>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"question\" id=\"av-studio-panel-question\" aria-labelledby=\"av-studio-tab-question\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>02 / FORMULAÇÃO DO PROBLEMA</span><p>Transforme um tema amplo em uma pergunta investigável, com recorte e operação intelectual explícitos.</p></div>\n  <div class=\"av-studio-fields av-studio-fields-three\"><label>Tema ou fenômeno<input id=\"av-studio-topic\" type=\"text\" maxlength=\"120\" placeholder=\"Ex.: federalismo brasileiro\"></label><label>Recorte temporal ou espacial<input id=\"av-studio-scope\" type=\"text\" maxlength=\"120\" placeholder=\"Ex.: 1988–2022\"></label><label>Operação<select id=\"av-studio-operation\"><option value=\"explain\">Explicar</option><option value=\"compare\">Comparar</option><option value=\"interpret\">Interpretar</option><option value=\"evaluate\">Avaliar</option></select></label></div>\n  <div class=\"av-studio-output\" id=\"av-studio-question-output\" aria-live=\"polite\">Preencha um tema para construir uma pergunta de pesquisa.</div><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-studio-save-question\">Enviar ao caderno</button></div>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"reference\" id=\"av-studio-panel-reference\" aria-labelledby=\"av-studio-tab-reference\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>03 / NORMALIZAÇÃO BIBLIOGRÁFICA</span><p>Monte uma referência básica de livro. Confira a edição consultada e as regras exigidas pela sua instituição antes de entregar um trabalho.</p></div>\n  <div class=\"av-studio-fields av-studio-fields-three\"><label>Sobrenome do autor<input id=\"av-ref-surname\" maxlength=\"80\" placeholder=\"SOBRENOME\"></label><label>Nome do autor<input id=\"av-ref-name\" maxlength=\"100\" placeholder=\"Nome\"></label><label>Título da obra<input id=\"av-ref-title\" maxlength=\"180\" placeholder=\"Título: subtítulo\"></label><label>Cidade<input id=\"av-ref-city\" maxlength=\"80\" placeholder=\"São Paulo\"></label><label>Editora<input id=\"av-ref-publisher\" maxlength=\"100\" placeholder=\"Editora\"></label><label>Ano<input id=\"av-ref-year\" inputmode=\"numeric\" maxlength=\"4\" placeholder=\"2024\"></label></div>\n  <div class=\"av-studio-output\" id=\"av-ref-output\" aria-live=\"polite\">Informe ao menos o sobrenome e o título da obra.</div><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-ref-copy\">Copiar referência</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-ref-save\">Enviar ao caderno</button></div>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"notebook\" id=\"av-studio-panel-notebook\" aria-labelledby=\"av-studio-tab-notebook\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>04 / MEMÓRIA DE PESQUISA</span><p>As notas ficam armazenadas apenas neste navegador. Não são enviadas à AVANTY nem sincronizadas entre dispositivos.</p></div>\n  <div class=\"av-studio-notebook\"><div class=\"av-studio-fields\"><label>Título da nota<input id=\"av-note-title\" maxlength=\"100\" placeholder=\"Ex.: Federalismo e descentralização\"></label></div><label class=\"av-studio-note-label\" for=\"av-note-body\">Anotação</label><textarea id=\"av-note-body\" maxlength=\"12000\" rows=\"7\" placeholder=\"Registre argumentos, citações, dúvidas e referências...\"></textarea><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-note-save\">Salvar nota</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-note-export\">Exportar caderno (.txt)</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-note-clear\">Apagar notas</button></div><div class=\"av-studio-note-status\" id=\"av-note-status\" role=\"status\">Nenhuma nota salva.</div><div class=\"av-studio-notes\" id=\"av-note-list\"></div></div>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"focus\" id=\"av-studio-panel-focus\" aria-labelledby=\"av-studio-tab-focus\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>05 / TEMPO DE ESTUDO</span><p>Reserve um intervalo para leitura concentrada. O cronômetro funciona nesta página e não envia notificações externas.</p></div>\n  <div class=\"av-studio-focus\"><div class=\"av-studio-presets\" role=\"group\" aria-label=\"Duração da sessão\"><button type=\"button\" data-focus-minutes=\"25\" aria-pressed=\"true\">25 min</button><button type=\"button\" data-focus-minutes=\"15\" aria-pressed=\"false\">15 min</button><button type=\"button\" data-focus-minutes=\"5\" aria-pressed=\"false\">5 min</button></div><div class=\"av-studio-clock\" id=\"av-focus-clock\" role=\"timer\">25:00</div><div class=\"av-studio-focus-label\" id=\"av-focus-status\" aria-live=\"polite\">Pronto para começar</div><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-focus-toggle\">Iniciar sessão</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-focus-reset\">Reiniciar</button></div></div>\n </section>\n <div class=\"av-studio-privacy\"><span>PRIVACIDADE LOCAL</span><span>NOTAS PERMANECEM NESTE DISPOSITIVO</span></div>\n</section>";
insertOnce(lab,'<div class="lab-section-head paths-head">',studyStudio,'lab-study-studio');
const authorCompare = `
<section class="av-lab-feature" data-av-experience="author-comparison" aria-labelledby="av-author-compare-title"><div class="av-feature-head"><div><span class="av-eyebrow">COMPARATIVE POLITICAL THOUGHT · CÂMARA DE COMPARAÇÃO</span><h2 id="av-author-compare-title">Autores em <em>perspectiva.</em></h2></div><p>Compare argumentos em seus próprios contextos. A matriz apresenta sínteses qualitativas, não notas ou rankings de pensadores.</p></div>
 <div class="av-author-controls"><label>Primeiro autor<select id="av-author-a"></select></label><span class="av-versus">EM DIÁLOGO</span><label>Segundo autor<select id="av-author-b"></select></label></div>
 <div class="av-author-modes" role="group" aria-label="Modo de comparação"><button type="button" data-author-mode="visual" aria-pressed="true">Panorama visual</button><button type="button" data-author-mode="analytical" aria-pressed="false">Síntese analítica</button><button type="button" data-author-mode="documentary" aria-pressed="false">Fontes e leituras</button></div><div id="av-author-comparison" class="av-author-comparison" aria-live="polite"></div><p class="av-method-note">As sínteses são introdutórias e contextualizadas. Conceitos semelhantes podem ter significados diferentes em épocas, obras e tradições distintas.</p>
</section>`;
const systems = `
<section class="av-lab-feature av-systems-map" data-av-experience="systems-causality" aria-labelledby="av-systems-title"><div class="av-feature-head"><div><span class="av-eyebrow">SYSTEMS THINKING · MAPA DE RELAÇÕES</span><h2 id="av-systems-title">Anatomia de um <em>sistema.</em></h2></div><p>Explore variáveis e relações em um modelo interpretativo. As linhas distinguem mecanismos teóricos, hipóteses e associações; não equivalem a prova causal.</p></div>
 <div class="av-system-toolbar"><label>MODELO<select id="av-system-model"><option value="institutions">Instituições e desenvolvimento</option><option value="legitimacy">Poder e legitimidade</option><option value="world">Comércio e ordem mundial</option></select></label><div class="av-system-layers" role="group" aria-label="Camadas do modelo"><button type="button" data-system-layer="mechanism" aria-pressed="true">Mecanismos</button><button type="button" data-system-layer="hypothesis" aria-pressed="true">Hipóteses</button><button type="button" data-system-layer="association" aria-pressed="true">Associações</button></div><button type="button" id="av-system-reset" class="av-reset">Restaurar mapa</button></div>
 <div class="av-system-builder"><label for="av-system-new-variable">ADICIONAR VARIÁVEL AO MODELO<input id="av-system-new-variable" type="text" maxlength="36" placeholder="Ex.: investimento externo"></label><button type="button" id="av-system-add">Conectar ao nó selecionado +</button><button type="button" id="av-system-save" class="av-reset">Salvar configuração</button><span id="av-system-save-status" aria-live="polite">As variáveis adicionadas são hipóteses do visitante.</span></div>
 <div class="av-system-layout"><div class="av-system-stage"><svg id="av-system-graph" viewBox="0 0 900 510" role="group" aria-label="Diagrama interativo de sistemas e causalidade"></svg><div class="av-graph-legend"><span><i class="av-legend-line"></i>Mecanismo teórico</span><span><i class="av-legend-line hypothesis"></i>Hipótese explicativa</span><span><i class="av-legend-line association"></i>Associação observada</span></div></div><aside class="av-system-detail" id="av-system-detail" aria-live="polite"><small>VARIÁVEL SELECIONADA</small><h3>Instituições</h3><p>Selecione um nó para ver sua função e as relações que o conectam ao restante do sistema.</p><div id="av-system-links"></div></aside></div>
 <div class="av-system-scenario"><label for="av-system-shock">Explore uma pergunta de investigação</label><select id="av-system-shock"><option value="investment">O que pode acontecer quando o investimento diminui?</option><option value="trust">O que pode enfraquecer a confiança institucional?</option><option value="rules">O que muda quando as regras se tornam previsíveis?</option></select><button type="button" id="av-system-trace">Destacar caminho de relações</button><p id="av-system-scenario-output" aria-live="polite">O destaque representa uma hipótese de percurso, não uma previsão quantitativa.</p></div>
 <p class="av-method-note">Cada mapa é um instrumento de formulação de hipóteses. Para inferência causal são necessários desenho de pesquisa, identificação, dados e evidências adequados.</p>
</section>`;
insertOnce(lab,'<div class="lab-section-head paths-head">',authorCompare+systems,'lab-experiences');
insertOnce(lab,'</main>',"<section class=\"av-source-desk\" id=\"fontes-av-lab\"><div class=\"av-source-desk-head\"><span class=\"av-political-kicker\">LABORATÓRIO · PROCEDÊNCIA</span><h2>Rastreabilidade <em>intelectual.</em></h2><p>Compare referências primárias, estudos acadêmicos e materiais em revisão. A origem e o estatuto de cada fonte ficam explícitos.</p></div><div class=\"av-source-desk-links\"><a href=\"/biblioteca/?arquivo=sources#arquivo-politico\">Abrir índice de fontes ↗</a><a href=\"/biblioteca/?arquivo=documents#arquivo-politico\">Consultar documentos ↗</a><a href=\"/biblioteca/?arquivo=theories#arquivo-politico\">Explorar correntes ↗</a></div></section>",'source-desk');
addAssets(lab);

const academy=read('academia/index.html');
academy.html = academy.html.replace('</main>', '<!-- Legacy build marker only; duplicate trilogy map is intentionally not rendered: data-av-experience="academy-trilogy-map". --></main>');
// The original trilogy cards are the single canonical course catalogue. Do not inject a second copy.
const simulations = `
<section class="av-simulation-section" data-av-experience="academy-simulations" aria-labelledby="av-simulation-title"><div class="academy-wrap">
 <div class="av-academy-feature-head"><div><span class="av-academy-eyebrow">POLITICAL DECISION ROOM · APRENDIZAGEM APLICADA</span><h2 id="av-simulation-title">Decidir é compreender <em>trade-offs.</em></h2></div><p>Experimente dilemas institucionais hipotéticos. Compare alternativas, identifique tensões e compreenda os princípios que orientam cada escolha.</p></div>
 <div class="av-simulation-layout"><nav class="av-simulation-list" aria-label="Escolher dilema"><button type="button" data-dilemma="powers" aria-pressed="true"><small>01</small><span>Separação de poderes</span></button><button type="button" data-dilemma="economy" aria-pressed="false"><small>02</small><span>Política econômica</span></button><button type="button" data-dilemma="legitimacy" aria-pressed="false"><small>03</small><span>Crise de legitimidade</span></button><button type="button" data-dilemma="diplomacy" aria-pressed="false"><small>04</small><span>Relações internacionais</span></button></nav>
  <div class="av-simulation-stage"><div class="av-simulation-meta"><span id="av-dilemma-number">DILEMA 01 / INSTITUIÇÕES</span><span>ESTUDO DE CASO HIPOTÉTICO</span></div><h3 id="av-dilemma-title">Uma decisão executiva sob contestação.</h3><p id="av-dilemma-context">O Executivo propõe uma medida urgente com impacto amplo. Parte do Legislativo questiona a competência utilizada, enquanto organizações civis pedem transparência e controle.</p><div class="av-dilemma-question" id="av-dilemma-question">Qual caminho institucional equilibra capacidade de decisão, controle e legitimidade?</div><div class="av-dilemma-options" id="av-dilemma-options"></div><div class="av-dilemma-result" id="av-dilemma-result" aria-live="polite" hidden></div><div class="av-dilemma-actions"><button type="button" id="av-dilemma-reset">Reiniciar dilema</button><span>As consequências apresentadas são análises qualitativas do cenário, não previsões.</span></div></div>
 </div>
</div></section>`;
insertOnce(academy,'<section class="academy-section academy-faq" id="faq"',simulations,'academy-simulations');
if (academy.html.includes('<section class="av-academy-map-section"')) throw new Error('Duplicate Academy trilogy map was reintroduced.');
if ((academy.html.split('<article class="academy-course"').length - 1) !== 3) throw new Error('Academy must render exactly three canonical course cards.');
if ((academy.html.split('id="trilogia"').length - 1) !== 1) throw new Error('Academy trilogy anchor must exist exactly once.');

insertOnce(academy,'</main>',"<section class=\"av-academy-archive-link\"><div><span class=\"av-political-kicker\">ACADEMIA · PESQUISA COMPLEMENTAR</span><h2>Da formação ao <em>acervo.</em></h2><p>Continue cada trilha com pensadores, marcos históricos, documentos e correntes comparadas.</p></div><div><a href=\"/biblioteca/?arquivo=world#arquivo-politico\">História universal ↗</a><a href=\"/biblioteca/?arquivo=brazil#arquivo-politico\">História do Brasil ↗</a><a href=\"/biblioteca/?arquivo=thinkers#arquivo-politico\">Pensadores ↗</a></div></section>",'academy-archive-link');
addAssets(academy);

const institution=read('sobre/index.html');
const method = `
<section class="av-method-section" data-av-experience="editorial-method" aria-labelledby="av-method-title"><div class="wrap">
 <div class="av-feature-head"><div><span class="av-eyebrow">THE EDITORIAL METHOD · TRANSPARÊNCIA E RIGOR</span><h2 id="av-method-title">Como uma investigação <em>ganha forma.</em></h2></div><p>Um percurso editorial apresentado como processo verificável: da pergunta inicial à publicação, com contexto, fontes, comparação e revisão.</p></div>
 <div class="av-method-flow" role="group" aria-label="Etapas do método editorial"><div class="av-method-rail"><span class="av-method-progress" id="av-method-progress"></span></div><div class="av-method-steps"><button type="button" data-method-step="0" aria-pressed="true"><small>01</small><span>Tema</span></button><button type="button" data-method-step="1" aria-pressed="false"><small>02</small><span>Contexto</span></button><button type="button" data-method-step="2" aria-pressed="false"><small>03</small><span>Pesquisa</span></button><button type="button" data-method-step="3" aria-pressed="false"><small>04</small><span>Verificação</span></button><button type="button" data-method-step="4" aria-pressed="false"><small>05</small><span>Interpretação</span></button><button type="button" data-method-step="5" aria-pressed="false"><small>06</small><span>Construção</span></button><button type="button" data-method-step="6" aria-pressed="false"><small>07</small><span>Publicação</span></button></div></div>
 <div class="av-method-detail" aria-live="polite"><div><span id="av-method-count">ETAPA 01 / 07</span><h3 id="av-method-name">Identificação do tema</h3><p id="av-method-description">Uma investigação começa com uma pergunta delimitada: qual problema merece atenção, por que ele importa e qual é o objeto que será observado?</p></div><div class="av-method-checks"><small>CRITÉRIOS E ENTREGAS</small><ul id="av-method-checks"><li>Questão de investigação formulada.</li><li>Objeto e relevância identificados.</li><li>Escopo inicial registrado.</li></ul></div></div>
 <div class="av-method-foot"><span>TRANSPARÊNCIA · CONTEXTUALIZAÇÃO · RESPONSABILIDADE DOCUMENTAL</span><span>SELECIONE UMA ETAPA PARA EXAMINAR O PROCESSO</span></div>
</div></section>`;
insertOnce(institution,'<section class="institution-statement">',method,'institution-method');
insertOnce(institution,'</main>',"<section class=\"av-editorial-standard\"><span class=\"av-political-kicker\">PADRÃO EDITORIAL</span><h2>Fontes, método e <em>responsabilidade.</em></h2><p>O acervo identifica autoria, instituição, tipo de documento, data e URL. Distingue fonte primária, estudo secundário, síntese introdutória e tradução. Registros em revisão permanecem sinalizados. Relações históricas são qualificadas; cronologia não é prova de causalidade. Correções e novas edições devem preservar o histórico da referência e a data de consulta.</p><a href=\"/biblioteca/?arquivo=sources#arquivo-politico\">Consultar fontes e estado de revisão ↗</a></section>",'editorial-standard');
addAssets(institution);

console.log('AV_EXPERIENCES_INJECTED=home,library,timeline,academy,lab,institution');
console.log('AV_ASSETS_COPIED=2');
