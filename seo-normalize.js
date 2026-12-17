#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, 'public');
const pages = [
  { route: '/', file: 'index.html' },
  { route: '/biblioteca/', file: 'biblioteca/index.html', description: 'Mapa de estudo sobre filosofia política, teorias, autores, instituições, economia e história, com fontes documentais e percursos de leitura.' },
  { route: '/biblioteca/teorias-politicas.html', file: 'biblioteca/teorias-politicas.html' },
  { route: '/biblioteca/economia-politica.html', file: 'biblioteca/economia-politica.html', description: 'Explore as relações entre mercados, Estado, trabalho, riqueza e desenvolvimento por meio das principais tradições da economia política.' },
  { route: '/biblioteca/estado-democracia.html', file: 'biblioteca/estado-democracia.html', description: 'Investigue a formação do Estado, as instituições democráticas, a representação, a legitimidade e os limites do poder político.' },
  { route: '/pensadores/perfis.html', file: 'pensadores/perfis.html', description: 'Conheça pensadores políticos e sociais em seu contexto histórico, suas obras, tradições intelectuais e debates centrais.' },
  { route: '/academia/', file: 'academia/index.html' },
  { route: '/academia/formacoes/pensamento/', file: 'academia/formacoes/pensamento/index.html' },
  { route: '/academia/formacoes/mundo/', file: 'academia/formacoes/mundo/index.html' },
  { route: '/academia/formacoes/poder/', file: 'academia/formacoes/poder/index.html' },
  { route: '/academia/publicacao/', file: 'academia/publicacao/index.html' },
  { route: '/academia/materiais/matrizes-do-pensamento-humano/', file: 'academia/materiais/matrizes-do-pensamento-humano/index.html' },
  { route: '/academia/materiais/ordem-mundial/', file: 'academia/materiais/ordem-mundial/index.html' },
  { route: '/academia/materiais/estado-poder-e-estrategia/', file: 'academia/materiais/estado-poder-e-estrategia/index.html' },
  { route: '/laboratorio/', file: 'laboratorio/index.html' },
  { route: '/sobre/', file: 'sobre/index.html' },
  { route: '/metodo/', file: 'metodo/index.html', description: 'Conheça os critérios editoriais da AVANTY: pluralidade, contextualização histórica, fontes, verificação e responsabilidade intelectual.' },
  { route: '/creditos/', file: 'creditos/index.html', description: 'Consulte autoria, origem, licenças e atribuições das imagens e materiais visuais utilizados na AVANTY.' }
];

function fail(message) {
  throw new Error('AVANTY_SEO_NORMALIZATION: ' + message);
}

let descriptionsAdded = 0;
let canonicalAdded = 0;

for (const page of pages) {
  const file = path.join(root, page.file);
  if (!fs.existsSync(file)) fail('Missing page output: ' + page.file);

  let html = fs.readFileSync(file, 'utf8');
  if (!/<html\\b[^>]*\\blang=["']pt-BR["']/i.test(html)) fail('Page language must remain pt-BR: ' + page.file);
  if (!/<title\\b[^>]*>[\\s\\S]*?<\\/title>/i.test(html)) fail('Page title is missing: ' + page.file);

  if (page.description && !/<meta\\b[^>]*name=["']description["']/i.test(html)) {
    const titleEnd = html.search(/<\\/title>/i);
    if (titleEnd < 0) fail('Cannot add description without title: ' + page.file);
    const insertionPoint = titleEnd + '</title>'.length;
    const description = page.description.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    html = html.slice(0, insertionPoint) +
      '\\n<meta name="description" content="' + description + '">' +
      html.slice(insertionPoint);
    descriptionsAdded++;
  }

  const canonical = 'https://avanty-chi.vercel.app' + page.route;
  const canonicalTag = '<link rel="canonical" href="' + canonical + '">';
  if (/<link\\b[^>]*rel=["']canonical["']/i.test(html)) {
    html = html.replace(/<link\\b[^>]*rel=["']canonical["'][^>]*>/i, canonicalTag);
  } else {
    const headEnd = html.search(/<\\/head>/i);
    if (headEnd < 0) fail('Cannot add canonical without head: ' + page.file);
    html = html.slice(0, headEnd) + canonicalTag + '\\n' + html.slice(headEnd);
  }
  canonicalAdded++;
  fs.writeFileSync(file, html);
}

const libraryPath = path.join(root, 'biblioteca/index.html');
let library = fs.readFileSync(libraryPath, 'utf8');
const legacyHeading = /<h1>\\s*Investigar antes<br>\\s*de <em>concluir\\.<\\/em>\\s*<\\/h1>/i;
const semanticHeading = '<h2 class="av-library-archive-title">Investigar antes<br>de <em>concluir.</em></h2>';

if (legacyHeading.test(library)) {
  library = library.replace(legacyHeading, semanticHeading);
} else if (!library.includes('class="av-library-archive-title"')) {
  fail('The secondary Library heading was not found.');
}
fs.writeFileSync(libraryPath, library);

for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page.file), 'utf8');
  const h1Count = (html.match(/<h1\\b/gi) || []).length;
  if (h1Count !== 1) fail('Expected one H1 in ' + page.file + '; found ' + h1Count);
  if (!/<meta\\b[^>]*name=["']description["']/i.test(html)) fail('Missing description: ' + page.file);
  if (!/<link\\b[^>]*rel=["']canonical["']/i.test(html)) fail('Missing canonical: ' + page.file);
}

console.log('AVANTY_SEO_METADATA=OK pages=' + pages.length + ' descriptionsAdded=' + descriptionsAdded + ' canonical=' + canonicalAdded);
console.log('AVANTY_HEADING_HIERARCHY=OK pages=' + pages.length + ' h1_per_page=1');
