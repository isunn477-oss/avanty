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
function addAssets(doc) {
 if(!doc.html.includes('/assets/av-experiences.css'))doc.html=doc.html.replace('</head>','<link rel="stylesheet" href="/assets/av-experiences.css?v=avanty-visual-atlas-20261218-1"></head>');
 if(!doc.html.includes('/assets/av-experiences.js'))doc.html=doc.html.replace('</body>','<script src="/assets/av-experiences.js?v=avanty-visual-atlas-20261218-1" defer></script></body>');
 doc.html=doc.html.replaceAll('av-living-atlas-20261216-1','avanty-visual-atlas-20261218-1');
 write(doc);
}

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
  <aside class="av-atlas-detail" aria-live="polite"><span class="av-detail-index" id="av-atlas-index">CAMPO 01 / FUNDAMENTOS</span><h4 id="av-atlas-name">Filosofia política</h4><figure class="av-atlas-artwork" id="av-atlas-artwork"><div class="av-atlas-artwork-frame"><img id="av-atlas-artwork-image" src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg" alt="A Escola de Atenas, de Rafael." loading="eager" decoding="async"><span>OBRA / REFERÊNCIA VISUAL</span></div><figcaption><strong id="av-atlas-artwork-title">Rafael · A Escola de Atenas</strong><small id="av-atlas-artwork-credit">1509–1511 · Domínio público</small><a id="av-atlas-artwork-source" href="https://commons.wikimedia.org/wiki/File:Raphael_School_of_Athens.jpg" target="_blank" rel="noopener noreferrer">VER OBRA E CRÉDITO ↗</a></figcaption></figure><p id="av-atlas-description">Justiça, liberdade, autoridade, legitimidade e bem comum: as perguntas que atravessam a vida coletiva.</p><div class="av-detail-question"><small>PERGUNTA DE PARTIDA</small><strong id="av-atlas-question">O que torna o poder legítimo?</strong></div><div class="av-detail-tags" id="av-atlas-tags"><span>Justiça</span><span>Liberdade</span><span>Legitimidade</span></div><a id="av-atlas-link" href="/biblioteca/#filosofia">Abrir percurso de estudo <span>↗</span></a></aside>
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
if(!home.html.includes('/assets/avanty-home.css'))home.html=home.html.replace('</head>','<link rel="stylesheet" href="/assets/avanty-home.css?v=avanty-intellectual-house-20261216-1"></head>');
if(!home.html.includes('/assets/avanty-home.js'))home.html=home.html.replace('</body>','<script src="/assets/avanty-home.js?v=avanty-reading-map-20261218-1" defer></script></body>');
home.html=home.html.replaceAll('avanty-intellectual-house-20261216-1','avanty-reading-map-20261218-1');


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
 <div class="av-constellation-toolbar">
  <div class="av-constellation-filters" role="group" aria-label="Filtrar elementos do mapa"><button type="button" data-graph-filter="all" aria-pressed="true">Tudo</button><button type="button" data-graph-filter="thinker" aria-pressed="false">Pensadores</button><button type="button" data-graph-filter="concept" aria-pressed="false">Conceitos</button></div>
  <label class="av-graph-search"><span>⌕</span><input id="av-graph-search" type="search" placeholder="Encontrar pessoa ou ideia..." aria-label="Buscar na constelação"><kbd>/</kbd></label>
 </div>
 <div class="av-graph-relation-filters" role="group" aria-label="Filtrar natureza das relações">
  <button type="button" data-graph-relation="all" aria-pressed="true">Todas as conexões</button><button type="button" data-graph-relation="documented" aria-pressed="false">Vínculos documentados</button><button type="button" data-graph-relation="dialogue" aria-pressed="false">Debates e críticas</button><button type="button" data-graph-relation="tradition" aria-pressed="false">Tradições</button><button type="button" data-graph-relation="comparison" aria-pressed="false">Comparações</button><button type="button" data-graph-relation="concept" aria-pressed="false">Ligações conceituais</button>
 </div>
 <div class="av-constellation-layout">
  <div class="av-graph-stage">
   <svg id="av-knowledge-graph" viewBox="0 0 1200 760" role="group" aria-label="Mapa de relações intelectuais com retratos, conceitos e conexões justificadas"></svg>
   <div class="av-graph-view-controls"><button type="button" data-graph-zoom="-1" aria-label="Diminuir zoom">−</button><button type="button" data-graph-reset aria-label="Centralizar mapa">100%</button><button type="button" data-graph-zoom="1" aria-label="Aumentar zoom">＋</button><span>ARRASTE PARA EXPLORAR · SELECIONE UM NÓ PARA VER AS FONTES</span></div>
   <div class="av-graph-legend"><span><i class="av-legend-dot thinker"></i>Pensador · retrato de acervo</span><span><i class="av-legend-dot concept"></i>Conceito</span><span><i class="av-legend-line av-edge-documented"></i>Contato ou leitura documentada</span><span><i class="av-legend-line av-edge-dialogue"></i>Debate / tradição</span><span><i class="av-legend-line av-edge-comparison"></i>Comparação temática</span><span><i class="av-legend-line av-edge-concept"></i>Ligação conceitual</span></div>
  </div>
  <aside class="av-graph-detail" id="av-graph-detail" aria-live="polite"><small>MAPA DE RELAÇÕES · SELECIONE UM REGISTRO</small><h3>Uma ideia nunca está isolada.</h3><p>Os vínculos são classificados e acompanhados de justificativa e referência. Comparação temática não significa influência histórica.</p><div class="av-graph-detail-relations" id="av-graph-relations"></div><a id="av-graph-open" href="#pensadores-na-biblioteca">Continuar na Biblioteca ↗</a></aside>
 </div>
 <div class="av-graph-foot"><span>RECORTE CURATORIAL · CONEXÕES TEMÁTICAS</span><span>O MAPA PODE SER AMPLIADO À MEDIDA QUE O ACERVO CRESCE</span></div>
</div></section>`;
insertOnce(library,'<section class="section thinkers-library"',constellation,'thinker-constellation');
const lab=read('laboratorio/index.html');
const legacyCompareHeading='<div class="lab-section-head"><div><div class="eyebrow">01 / Comparação conceitual</div>';
if(!lab.html.includes(legacyCompareHeading))throw new Error('Legacy comparison heading changed; audit before modifying its compatibility layer.');
lab.html=lab.html.replace(legacyCompareHeading,legacyCompareHeading.replace('class="lab-section-head"','class="lab-section-head lab-legacy-compare-head"').replace('01 / Comparação conceitual','COMPARADOR ANTERIOR · MANTIDO PARA COMPATIBILIDADE'));
if(!lab.html.includes('<div class="compare-panel">'))throw new Error('Legacy comparison panel missing.');
lab.html=lab.html.replace('<div class="compare-panel">','<div class="compare-panel lab-legacy-compare-panel">');
lab.html=lab.html.replace('05 / Instrumentos de investigação','CENTRO DE INVESTIGAÇÃO');
lab.html=lab.html.replace('06 / Método e investigação','MÉTODO VISUAL · ANÁLISE DE EVIDÊNCIAS');
lab.html=lab.html.replaceAll('thumbnail?width=360','thumbnail&width=360');
lab.html=lab.html.replace('Seu caderno de <em>estudo.</em>','Sua fila de <em>leituras.</em>');
lab.html=lab.html.replace('Guarde referências e notas neste dispositivo. Seu caderno permanece privado e não é enviado a um servidor.','Reúna livros, artigos, documentos e aulas para consultar depois. Suas anotações de pesquisa ficam em um único caderno, na Oficina de Investigação.');
lab.html=lab.html.replace('<h3>Biblioteca pessoal</h3><p>Adicione leituras à sua lista e registre perguntas para retomar depois.</p>','<h3>Leituras guardadas</h3><p>Uma fila de materiais para consultar. Hipóteses e notas de pesquisa ficam na aba Caderno da Oficina.</p>');
lab.html=lab.html.replace('Exportar caderno','Exportar leituras');
lab.html=lab.html.replace('Limpar caderno','Limpar lista');
lab.html=lab.html.replace('<div class="note-area">','<div class="note-area lab-legacy-note-area" aria-hidden="true">');
lab.html=lab.html.replace('02 / Percursos guiados','04 / TRILHAS DE ESTUDO');
lab.html=lab.html.replace('03 / Vocabulário essencial','05 / GLOSSÁRIO CONCEITUAL');
lab.html=lab.html.replace('04 / Organização pessoal','06 / ORGANIZAÇÃO PESSOAL');
lab.html=lab.html.replace('05 / Fontes de referência','07 / FONTES EXTERNAS DE PESQUISA');
lab.html=lab.html.replace('LABORATÓRIO · PROCEDÊNCIA</span><h2>Rastreabilidade <em>intelectual.</em></h2><p>Compare referências primárias, estudos acadêmicos e materiais em revisão. A origem e o estatuto de cada fonte ficam explícitos.','08 / ACERVO DOCUMENTAL AVANTY</span><h2>Rastreabilidade <em>intelectual.</em></h2><p>Este índice reúne os registros mantidos no próprio acervo AVANTY. Consulte autoria, tipo documental, contexto e estado de revisão. Ele se diferencia das fontes externas de pesquisa apresentadas acima.');
lab.html=lab.html.replace('<!-- data-av-experience="economic-observatory" intentionally retired; no interface or runtime. -->','<!-- Observatório econômico legado retirado; perfil de países ativo na Oficina. -->');
// The retired Economic Observatory emits no DOM marker or runtime; country indicators remain in the Research Desk.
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
const studyStudio = "<section class=\"av-lab-feature av-study-studio\" data-av-experience=\"study-studio\" aria-labelledby=\"av-study-studio-title\">\n <div class=\"av-feature-head\"><div><span class=\"av-eyebrow\">RESEARCH DESK · FERRAMENTAS DE ESTUDO</span><h2 id=\"av-study-studio-title\">A oficina de <em>investigação.</em></h2></div><p>Ferramentas para formular problemas, comparar tradições, organizar referências e preservar suas próprias anotações.</p></div>\n <div class=\"av-studio-tabs\" role=\"tablist\" aria-label=\"Ferramentas de pesquisa\">\n  <button type=\"button\" role=\"tab\" data-studio-tab=\"compare\" id=\"av-studio-tab-compare\" aria-controls=\"av-studio-panel-compare\" aria-selected=\"true\" tabindex=\"0\">Comparar correntes</button><button type=\"button\" role=\"tab\" data-studio-tab=\"question\" id=\"av-studio-tab-question\" aria-controls=\"av-studio-panel-question\" aria-selected=\"false\" tabindex=\"-1\">Pergunta de pesquisa</button><button type=\"button\" role=\"tab\" data-studio-tab=\"reference\" id=\"av-studio-tab-reference\" aria-controls=\"av-studio-panel-reference\" aria-selected=\"false\" tabindex=\"-1\">Referência ABNT</button><button type=\"button\" role=\"tab\" data-studio-tab=\"notebook\" id=\"av-studio-tab-notebook\" aria-controls=\"av-studio-panel-notebook\" aria-selected=\"false\" tabindex=\"-1\">Caderno</button><button type=\"button\" role=\"tab\" data-studio-tab=\"focus\" id=\"av-studio-tab-focus\" aria-controls=\"av-studio-panel-focus\" aria-selected=\"false\" tabindex=\"-1\">Sessão de foco</button>\n </div>\n <section class=\"av-studio-panel\" data-studio-panel=\"compare\" id=\"av-studio-panel-compare\" aria-labelledby=\"av-studio-tab-compare\" role=\"tabpanel\" tabindex=\"0\">\n  <div class=\"av-studio-intro\"><span>01 / COMPARAÇÃO CONCEITUAL</span><p>Síntese de orientação. Cada tradição reúne correntes internas e debates que não cabem integralmente em uma tabela.</p></div>\n  <div class=\"av-studio-fields\"><label>Primeira tradição<select id=\"av-studio-ideology-a\"><option value=\"liberalismo\">Liberalismo</option><option value=\"conservadorismo\">Conservadorismo</option><option value=\"socialismo\">Socialismo</option><option value=\"republicanismo\">Republicanismo</option><option value=\"anarquismo\">Anarquismo</option><option value=\"social_democracia\">Social-democracia</option><option value=\"marxismo\">Marxismo</option><option value=\"feminismos\">Feminismos</option><option value=\"ecologia_politica\">Ecologia política</option><option value=\"democracia_crista\">Democracia-cristã</option></select></label><span class=\"av-studio-versus\">EM CONTRASTE</span><label>Segunda tradição<select id=\"av-studio-ideology-b\"><option value=\"liberalismo\">Liberalismo</option><option value=\"conservadorismo\">Conservadorismo</option><option value=\"socialismo\" selected>Socialismo</option><option value=\"republicanismo\">Republicanismo</option><option value=\"anarquismo\">Anarquismo</option></select></label></div>\n  <div class=\"av-studio-comparison\" id=\"av-studio-comparison\" aria-live=\"polite\"></div><p class=\"av-method-note\">Comparação introdutória, não classificação definitiva. Consulte obras primárias e bibliografia especializada antes de atribuir uma posição a um autor ou movimento histórico.</p>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"question\" id=\"av-studio-panel-question\" aria-labelledby=\"av-studio-tab-question\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>02 / FORMULAÇÃO DO PROBLEMA</span><p>Transforme um tema amplo em uma pergunta investigável, com recorte e operação intelectual explícitos.</p></div>\n  <div class=\"av-studio-fields av-studio-fields-three\">\n   <label>Tema ou fenômeno<input id=\"av-studio-topic\" type=\"text\" maxlength=\"120\" placeholder=\"Ex.: federalismo brasileiro\"></label>\n   <label>Recorte temporal ou espacial<input id=\"av-studio-scope\" type=\"text\" maxlength=\"120\" placeholder=\"Ex.: 1988–2022\"></label>\n   <label>Operação intelectual<select id=\"av-studio-operation\"><option value=\"describe\">Descrever</option><option value=\"explain\" selected>Explicar</option><option value=\"compare\">Comparar</option><option value=\"interpret\">Interpretar</option><option value=\"evaluate\">Avaliar</option><option value=\"trace\">Rastrear mecanismos</option></select></label>\n   <label>Unidade de análise<select id=\"av-studio-unit\"><option>Indivíduo ou grupo</option><option>Instituição ou organização</option><option>Estado ou país</option><option>Política pública</option><option>Evento ou processo histórico</option><option>Sistema internacional</option><option>Ideia, discurso ou documento</option></select></label>\n   <label>Estratégia de pesquisa<select id=\"av-studio-design\"><option>Estudo de caso</option><option>Estudo comparado</option><option>Pesquisa histórico-institucional</option><option>Análise documental ou discursiva</option><option>Análise quantitativa de séries</option><option>Métodos mistos</option><option>Revisão bibliográfica crítica</option></select></label>\n   <label>Evidência prioritária<select id=\"av-studio-evidence-type\"><option>Documentos e fontes primárias</option><option>Estatísticas e bases oficiais</option><option>Entrevistas e depoimentos</option><option>Discursos, imprensa e arquivos</option><option>Literatura acadêmica</option><option>Conjunto de fontes trianguladas</option></select></label>\n  </div>\n  <p class=\"av-method-note\">As escolhas delimitam um desenho inicial; não substituem a justificativa do método, a operacionalização dos conceitos nem a avaliação da qualidade das fontes.</p>\n  <div class=\"av-studio-output\" id=\"av-studio-question-output\" aria-live=\"polite\">Preencha um tema para construir uma pergunta de pesquisa.</div><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-studio-save-question\">Enviar ao caderno</button></div>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"reference\" id=\"av-studio-panel-reference\" aria-labelledby=\"av-studio-tab-reference\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>03 / NORMALIZAÇÃO BIBLIOGRÁFICA</span><p>Monte referências para livros, capítulos, artigos, trabalhos acadêmicos, páginas online e relatórios. Os campos seguem a estrutura geral da ABNT NBR 6023:2025; confira o documento original e as exigências da sua instituição.</p></div>\n  <div class=\"av-studio-fields av-studio-fields-three\">\n   <label>Tipo de documento<select id=\"av-ref-type\"><option value=\"book\">Livro</option><option value=\"chapter\">Capítulo de livro</option><option value=\"article\">Artigo de periódico</option><option value=\"thesis\">Tese, dissertação ou TCC</option><option value=\"online\">Página ou documento online</option><option value=\"report\">Relatório institucional</option></select></label>\n   <label data-ref-field=\"book chapter article thesis online\">Sobrenome do autor<input id=\"av-ref-surname\" maxlength=\"100\" placeholder=\"SOBRENOME\"></label>\n   <label data-ref-field=\"book chapter article thesis online\">Nome do autor<input id=\"av-ref-name\" maxlength=\"120\" placeholder=\"Nome\"></label>\n   <label data-ref-field=\"book chapter article thesis online report\">Título do documento<input id=\"av-ref-title\" maxlength=\"220\" placeholder=\"Título: subtítulo\"></label>\n   <label data-ref-field=\"book\">Edição<input id=\"av-ref-edition\" maxlength=\"20\" placeholder=\"2.\"></label>\n   <label data-ref-field=\"chapter\">Organizador(a) ou editor(a)<input id=\"av-ref-editor\" maxlength=\"160\" placeholder=\"Nome e sobrenome\"></label>\n   <label data-ref-field=\"chapter article online\">Obra, periódico ou site<input id=\"av-ref-container\" maxlength=\"220\" placeholder=\"Título da publicação\"></label>\n   <label data-ref-field=\"book chapter article thesis report\">Cidade de publicação<input id=\"av-ref-city\" maxlength=\"100\" placeholder=\"Cidade\"></label>\n   <label data-ref-field=\"book chapter report\">Editora ou instituição editora<input id=\"av-ref-publisher\" maxlength=\"160\" placeholder=\"Editora\"></label>\n   <label data-ref-field=\"book chapter article thesis online report\">Ano de publicação/defesa<input id=\"av-ref-year\" inputmode=\"numeric\" maxlength=\"4\" placeholder=\"2025\"></label>\n   <label data-ref-field=\"article\">Volume<input id=\"av-ref-volume\" maxlength=\"30\" placeholder=\"12\"></label>\n   <label data-ref-field=\"article\">Número ou fascículo<input id=\"av-ref-number\" maxlength=\"30\" placeholder=\"3\"></label>\n   <label data-ref-field=\"chapter article\">Páginas inicial-final<input id=\"av-ref-pages\" maxlength=\"30\" placeholder=\"15-38\"></label>\n   <label data-ref-field=\"article\">Data ou período<input id=\"av-ref-period\" maxlength=\"60\" placeholder=\"jan./mar. 2025\"></label>\n   <label data-ref-field=\"thesis\">Tipo, grau e área<input id=\"av-ref-degree\" maxlength=\"180\" placeholder=\"Dissertação (Mestrado em Ciência Política)\"></label>\n   <label data-ref-field=\"thesis report online\">Instituição responsável<input id=\"av-ref-institution\" maxlength=\"180\" placeholder=\"Universidade ou órgão\"></label>\n   <label data-ref-field=\"article online\">DOI (quando houver)<input id=\"av-ref-doi\" maxlength=\"160\" placeholder=\"10.xxxx/xxxxx\"></label>\n   <label data-ref-field=\"online\">Endereço eletrônico<input id=\"av-ref-url\" type=\"url\" maxlength=\"500\" placeholder=\"https://...\"></label>\n   <label data-ref-field=\"online\">Data de acesso<input id=\"av-ref-accessdate\" maxlength=\"40\" placeholder=\"17 dez. 2026\"></label>\n  </div>\n  <div class=\"av-studio-output\" id=\"av-ref-output\" aria-live=\"polite\">Informe ao menos o sobrenome e o título da obra.</div><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-ref-copy\">Copiar referência</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-ref-save\">Enviar ao caderno</button></div>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"notebook\" id=\"av-studio-panel-notebook\" aria-labelledby=\"av-studio-tab-notebook\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>04 / MEMÓRIA DE PESQUISA</span><p>As notas ficam armazenadas apenas neste navegador. Não são enviadas à AVANTY nem sincronizadas entre dispositivos.</p></div>\n  <div class=\"av-studio-notebook\"><div class=\"av-studio-fields\"><label>Título da nota<input id=\"av-note-title\" maxlength=\"100\" placeholder=\"Ex.: Federalismo e descentralização\"></label></div><label class=\"av-studio-note-label\" for=\"av-note-body\">Anotação</label><textarea id=\"av-note-body\" maxlength=\"12000\" rows=\"7\" placeholder=\"Registre argumentos, citações, dúvidas e referências...\"></textarea><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-note-save\">Salvar nota</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-note-export\">Exportar caderno (.txt)</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-note-clear\">Apagar notas</button></div><div class=\"av-studio-note-status\" id=\"av-note-status\" role=\"status\">Nenhuma nota salva.</div><div class=\"av-studio-notes\" id=\"av-note-list\"></div></div>\n </section>\n <section class=\"av-studio-panel\" data-studio-panel=\"focus\" id=\"av-studio-panel-focus\" aria-labelledby=\"av-studio-tab-focus\" role=\"tabpanel\" tabindex=\"0\" hidden>\n  <div class=\"av-studio-intro\"><span>05 / TEMPO DE ESTUDO</span><p>Reserve um intervalo para leitura concentrada. O cronômetro funciona nesta página e não envia notificações externas.</p></div>\n  <div class=\"av-studio-focus\"><div class=\"av-studio-presets\" role=\"group\" aria-label=\"Duração da sessão\"><button type=\"button\" data-focus-minutes=\"25\" aria-pressed=\"true\">25 min</button><button type=\"button\" data-focus-minutes=\"15\" aria-pressed=\"false\">15 min</button><button type=\"button\" data-focus-minutes=\"5\" aria-pressed=\"false\">5 min</button><button type=\"button\" data-focus-minutes=\"45\" aria-pressed=\"false\">45 min</button><button type=\"button\" data-focus-minutes=\"60\" aria-pressed=\"false\">60 min</button><button type=\"button\" data-focus-minutes=\"90\" aria-pressed=\"false\">90 min</button></div><div class=\"av-studio-clock\" id=\"av-focus-clock\" role=\"timer\">25:00</div><div class=\"av-studio-focus-label\" id=\"av-focus-status\" aria-live=\"polite\">Pronto para começar</div><div class=\"av-studio-actions\"><button type=\"button\" class=\"av-studio-button\" id=\"av-focus-toggle\">Iniciar sessão</button><button type=\"button\" class=\"av-studio-button is-quiet\" id=\"av-focus-reset\">Reiniciar</button></div></div>\n </section>\n <div class=\"av-studio-privacy\"><span>PRIVACIDADE LOCAL</span><span>NOTAS PERMANECEM NESTE DISPOSITIVO</span></div>\n</section>";
insertOnce(lab,'<div class="lab-section-head paths-head">',studyStudio,'lab-study-studio');
const authorCompare = `
<section class="av-lab-feature" data-av-experience="author-comparison" aria-labelledby="av-author-compare-title"><div class="av-feature-head"><div><span class="av-eyebrow">02 / COMPARAÇÃO DE AUTORES · MATRIZ QUALITATIVA</span><h2 id="av-author-compare-title">Autores em <em>perspectiva.</em></h2></div><p>Compare argumentos em seus próprios contextos. A matriz apresenta sínteses qualitativas, não notas ou rankings de pensadores.</p></div>
 <div class="av-author-controls"><label>Primeiro autor<select id="av-author-a"></select></label><span class="av-versus">EM DIÁLOGO</span><label>Segundo autor<select id="av-author-b"></select></label></div>
 <div class="av-author-lens"><label>Foco da comparação<select id="av-author-lens"><option value="all">Todos os eixos</option><option value="state">Estado e poder</option><option value="freedom">Liberdade</option><option value="equality">Igualdade</option><option value="economy">Economia política</option><option value="institutions">Instituições</option></select></label></div>
 <div class="av-author-modes" role="group" aria-label="Modo de comparação"><button type="button" data-author-mode="visual" aria-pressed="true">Panorama visual</button><button type="button" data-author-mode="analytical" aria-pressed="false">Síntese analítica</button><button type="button" data-author-mode="documentary" aria-pressed="false">Fontes e leituras</button></div><div id="av-author-comparison" class="av-author-comparison" aria-live="polite"></div><p class="av-method-note">As sínteses são introdutórias e contextualizadas. Conceitos semelhantes podem ter significados diferentes em épocas, obras e tradições distintas.</p>
</section>`;
const systems = "\n<section class=\"av-lab-feature av-systems-map\" data-av-experience=\"systems-causality\" aria-labelledby=\"av-systems-title\">\n <div class=\"av-feature-head\"><div><span class=\"av-eyebrow\">03 / SYSTEMS THINKING · MODELAGEM INTERPRETATIVA</span><h2 id=\"av-systems-title\">Anatomia de um <em>sistema.</em></h2></div><p>Variáveis, mecanismos e circuitos de retroalimentação tornam-se visíveis. Cada conexão declara seu estatuto: mecanismo teórico, hipótese a testar ou associação sem inferência causal.</p></div>\n <div class=\"av-system-context\">\n  <figure class=\"av-system-context-art\"><img id=\"av-system-art-image\" src=\"https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace-of-Westminster.png\" alt=\"Gravura histórica do Palácio de Westminster, usada como referência visual para instituições e capacidade estatal.\" loading=\"eager\" decoding=\"async\"><figcaption><span id=\"av-system-art-caption\">Palácio de Westminster · gravura de 1911</span><a id=\"av-system-art-source\" href=\"https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace-of-Westminster.png\" target=\"_blank\" rel=\"noopener noreferrer\">Procedência da imagem ↗</a></figcaption></figure>\n  <div class=\"av-system-context-copy\"><span>PERGUNTA ESTRUTURANTE</span><h3 id=\"av-system-question\">Como instituições moldam incentivos e capacidades de desenvolvimento?</h3><p id=\"av-system-overview\">Regras previsíveis, capacidade de implementação, investimento e distribuição interagem no tempo. O modelo apresenta mecanismos e hipóteses que podem variar conforme o contexto institucional e histórico.</p><a id=\"av-system-overview-source\" href=\"https://www.worldbank.org/en/publication/wdr2017\" target=\"_blank\" rel=\"noopener noreferrer\">World Development Report 2017 · Governance and the Law ↗</a></div>\n </div>\n <div class=\"av-system-toolbar\"><label>MODELO<select id=\"av-system-model\"><option value=\"institutions\">Instituições e desenvolvimento</option><option value=\"legitimacy\">Poder e legitimidade</option><option value=\"world\">Comércio e ordem mundial</option></select></label>\n  <div class=\"av-system-layers\" role=\"group\" aria-label=\"Mostrar ou ocultar camadas\"><button type=\"button\" data-system-layer=\"mechanism\" aria-pressed=\"true\">Mecanismos</button><button type=\"button\" data-system-layer=\"hypothesis\" aria-pressed=\"true\">Hipóteses</button><button type=\"button\" data-system-layer=\"association\" aria-pressed=\"true\">Associações</button></div><button type=\"button\" id=\"av-system-reset\" class=\"av-reset\">Restaurar mapa</button></div>\n <div class=\"av-system-builder\">\n  <label for=\"av-system-new-variable\">NOVA VARIÁVEL<input id=\"av-system-new-variable\" type=\"text\" maxlength=\"36\" placeholder=\"Ex.: investimento externo\"></label>\n  <label for=\"av-system-relation-label\">RELAÇÃO PROPOSTA<input id=\"av-system-relation-label\" type=\"text\" maxlength=\"48\" placeholder=\"Ex.: pode ampliar a capacidade produtiva\"></label>\n  <label for=\"av-system-relation-sign\">SINAL ESPERADO<select id=\"av-system-relation-sign\"><option value=\"positivo\">Aumenta / favorece (+)</option><option value=\"negativo\">Reduz / inibe (−)</option><option value=\"condicional\">Depende do contexto (±)</option><option value=\"indeterminado\">Ainda não definido (?)</option></select></label>\n  <button type=\"button\" id=\"av-system-add\">Conectar ao nó ativo +</button><button type=\"button\" id=\"av-system-save\" class=\"av-reset\">Salvar no dispositivo</button><span id=\"av-system-save-status\" aria-live=\"polite\">Suas variáveis são locais e ficam identificadas como hipóteses propostas pelo pesquisador.</span>\n </div>\n <div class=\"av-system-layout\"><div class=\"av-system-stage\"><svg id=\"av-system-graph\" viewBox=\"0 0 1200 650\" role=\"group\" aria-label=\"Diagrama sistêmico interativo com setas direcionais, conexões e variáveis\"></svg>\n  <div class=\"av-system-legend\"><span><i class=\"av-system-line mechanism\"></i>Mecanismo teórico</span><span><i class=\"av-system-line hypothesis\"></i>Hipótese a testar</span><span><i class=\"av-system-line association\"></i>Associação sem causalidade</span><span><i class=\"av-system-flow-dot\"></i>Percurso selecionado</span></div><div class=\"av-system-stage-note\">As setas indicam a direção proposta da relação, não a certeza nem a magnitude do efeito. Selecione uma conexão para ler seu fundamento.</div></div>\n  <aside class=\"av-system-detail\" id=\"av-system-detail\" aria-live=\"polite\"><small>VARIÁVEL SELECIONADA</small><h3>Instituições</h3><p>Selecione um nó ou uma conexão para examinar sua função no modelo, o tipo de relação e a referência usada.</p><div id=\"av-system-links\"></div></aside></div>\n <div class=\"av-system-scenario\"><label for=\"av-system-shock\">PERCURSO DE INVESTIGAÇÃO</label><select id=\"av-system-shock\"><option value=\"investment\">Quando o investimento diminui</option><option value=\"trust\">Quando a confiança institucional se enfraquece</option><option value=\"rules\">Quando as regras se tornam previsíveis</option></select><button type=\"button\" id=\"av-system-trace\">Percorrer relações ↗</button><p id=\"av-system-scenario-output\" aria-live=\"polite\">Escolha uma questão para destacar um percurso entre variáveis. O traçado organiza uma hipótese, não calcula nem comprova causalidade.</p></div>\n <p class=\"av-method-note\">NOTA DE MÉTODO · Cada mapa é uma simplificação interpretativa. Mecanismos teóricos descrevem relações propostas na literatura; hipóteses precisam ser testadas; associações não demonstram causalidade. Fontes e limites acompanham as conexões.</p>\n</section>";
insertOnce(lab,'<div class="lab-section-head paths-head">',authorCompare+systems,'lab-experiences');
insertOnce(lab,'</main>',"<section class=\"av-source-desk\" id=\"fontes-av-lab\"><div class=\"av-source-desk-head\"><span class=\"av-political-kicker\">08 / ACERVO DOCUMENTAL AVANTY</span><h2>Rastreabilidade <em>intelectual.</em></h2><p>Consulte os registros mantidos no acervo AVANTY, com autoria, natureza documental, contexto e estado de revisão. Este índice complementa, mas não substitui, as fontes externas de pesquisa.</p></div><div class=\"av-source-desk-links\"><a href=\"/biblioteca/?arquivo=sources#arquivo-politico\">Abrir índice de fontes ↗</a><a href=\"/biblioteca/?arquivo=documents#arquivo-politico\">Consultar documentos ↗</a><a href=\"/biblioteca/?arquivo=theories#arquivo-politico\">Explorar correntes ↗</a></div></section>",'source-desk');
addAssets(lab);

const academy=read('academia/index.html');
const courseArt=[
 '<figure class="academy-course-art academy-course-art-thought"><img src="https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg?utm_source=commons.wikimedia.org&amp;utm_campaign=imageinfo&amp;utm_content=thumbnail" alt="A Escola de Atenas, afresco de Rafael, símbolo do diálogo filosófico e da tradição intelectual." loading="eager" decoding="async"><span class="academy-course-art-kicker">I · FILOSOFIA / CIVILIZAÇÃO</span><span class="academy-course-art-index">MATRIZES DO PENSAMENTO</span></figure>',
 '<figure class="academy-course-art academy-course-art-world"><img src="https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg/1280px-Map_of_the_world_as_known_to_the_ancients.jpg?utm_source=commons.wikimedia.org&amp;utm_campaign=imageinfo&amp;utm_content=thumbnail" alt="Mapa histórico do mundo conhecido na Antiguidade, evocando território, geografia e ordem internacional." loading="eager" decoding="async"><span class="academy-course-art-kicker">II · GEOGRAFIA / PODER</span><span class="academy-course-art-index">ORDEM MUNDIAL</span></figure>',
 '<figure class="academy-course-art academy-course-art-power"><img src="https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace_of_Westminster.png?utm_source=commons.wikimedia.org&amp;utm_campaign=imageinfo&amp;utm_content=thumbnail_unscaled" alt="Gravura histórica do Palácio de Westminster, representação da arquitetura institucional e do Estado." loading="eager" decoding="async"><span class="academy-course-art-kicker">III · ESTADO / INSTITUIÇÕES</span><span class="academy-course-art-index">PODER E ESTRATÉGIA</span></figure>'
];

if(!academy.html.includes('academy-course-art-thought')){
 let academyArtCount=0;
 academy.html=academy.html.replace(/(<article class="academy-course">)([\s\S]*?)(<div class="academy-course-top">)/g,(match,open,between,top)=>{
  const art=courseArt[academyArtCount++];
  return art?open+art+between+top:match;
 });
 if(academyArtCount!==3)throw new Error('Academy must receive exactly three visual course covers; found '+academyArtCount+'.');
}
if((academy.html.match(/class="academy-course-art academy-course-art-/g)||[]).length!==3)throw new Error('Academy visual cover count must remain exactly three.');
if((academy.html.match(/<figure class="academy-course-art academy-course-art-/g)||[]).length!==3)throw new Error('Academy must display exactly three editorial image plates.');
if((academy.html.match(/<img\b/g)||[]).length<3)throw new Error('Academy editorial images are missing.');

const ribbonStart=academy.html.indexOf('<div class="academy-wrap academy-ribbon-inner">');
if(ribbonStart<0)throw new Error('Academy learning ribbon is missing.');
let ribbonDepth=0,ribbonEnd=-1,scanAt=ribbonStart;
while(scanAt<academy.html.length){
 const nextOpen=academy.html.indexOf('<div',scanAt);
 const nextClose=academy.html.indexOf('</div',scanAt);
 if(nextClose<0&&(nextOpen<0))break;
 if(nextOpen>=0&&(nextClose<0||nextOpen<nextClose)){
  const tagEnd=academy.html.indexOf('>',nextOpen);
  if(tagEnd<0)break;
  ribbonDepth++;scanAt=tagEnd+1;
 }else{
  const tagEnd=academy.html.indexOf('>',nextClose);
  if(tagEnd<0)break;
  ribbonDepth--;scanAt=tagEnd+1;
  if(ribbonDepth===0){ribbonEnd=scanAt;break;}
 }
}
if(ribbonEnd<0)throw new Error('Academy learning ribbon has unbalanced div elements.');
const ribbonHtml=academy.html.slice(ribbonStart,ribbonEnd);
const ribbonItems=(ribbonHtml.match(/<div class="academy-ribbon-item">/g)||[]).length;
if(ribbonItems!==4)throw new Error('Academy ribbon expected four items; found '+ribbonItems+'.');
const newRibbon=`<div class="academy-wrap academy-ribbon-inner">
 <div class="academy-ribbon-item"><b>03</b> cursos completos</div>
 <div class="academy-ribbon-item"><b>30</b> unidades de estudo</div>
 <div class="academy-ribbon-item"><b>01</b> e-book autoral</div>
 <div class="academy-ribbon-item"><b>∞</b> acesso vitalício</div>
</div>`;
academy.html=academy.html.slice(0,ribbonStart)+newRibbon+academy.html.slice(ribbonEnd);

// Curricula are drawn from the three canonical course pages; each preview
// expands in place and links remain attached to their original course page.
const academyCurricula=[
 ['A pergunta pela vida coletiva','A cidade e a filosofia antiga','Roma, lei e tradição republicana','Religião, ordem e poder na Idade Média','Renascimento e a autonomia da política','Contrato, soberania e Estado moderno','Razão, liberdade e história','Capitalismo, classe e crítica social','Poder, totalitarismo e condição humana','Tradições em debate: síntese e investigação'],
 ['A formação do sistema internacional','Poder, interesse e realismo','Sistema, estrutura e equilíbrio','Sociedade internacional e instituições','Geografia, território e estratégia','Economia política internacional','Interdependência e influência','Ascensão e declínio das potências','Conflitos, cooperação e ordem regional','Análise de conjuntura e relatório internacional'],
 ['O problema do poder político','A formação histórica do Estado','Weber: dominação e burocracia','Arendt: poder, ação e esfera pública','Foucault: disciplina e governamentalidade','Democracia, representação e instituições','Estado, guerra e construção institucional','Ação coletiva e governança policêntrica','Instituições, incentivos e desenvolvimento','Diagnóstico e estratégia institucional']
];
if(!academy.html.includes('academy-course-curriculum')){
 let curriculumIndex=0;
 academy.html=academy.html.replace(/(<div class="academy-course-foot">[\\s\\S]*?<\\/div>)/g,(foot)=>{
  const titles=academyCurricula[curriculumIndex++];
  if(!titles)return foot;
  return foot+'<details class="academy-course-curriculum"><summary><span>EMENTA</span><b>Ver os 10 módulos</b><i aria-hidden="true">＋</i></summary><ol>'+titles.map((title)=>'<li>'+title+'</li>').join('')+'</ol></details>';
 });
 if(curriculumIndex!==3)throw new Error('Academy curriculum insertion expected exactly three course cards; found '+curriculumIndex+'.');
}
if((academy.html.match(/class="academy-course-curriculum"/g)||[]).length!==3)
 throw new Error('Academy must provide exactly three expandable curricula with ten modules each.');
academy.html = academy.html.replace('</main>', '<!-- Legacy duplicate trilogy visual removed; canonical course catalogue remains singular. --><!-- data-av-experience="academy-trilogy-map" intentionally retired; no duplicate map is rendered. --></main>');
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
