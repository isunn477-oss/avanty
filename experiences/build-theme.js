#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve('public');
const source = path.resolve('experiences');
const avCssPath = path.join(source, 'av-experiences.css');
const editorialPath = path.join(source, 'editorial-theme.css');
const avCss = fs.readFileSync(avCssPath, 'utf8');
const editorialCss = fs.readFileSync(editorialPath, 'utf8');

function section(text, startMarker, endMarker, label) {
  const start = text.indexOf(startMarker);
  if (start < 0) throw new Error('CSS section start missing: ' + label);
  const end = endMarker ? text.indexOf(endMarker, start + startMarker.length) : text.length;
  if (end < 0) throw new Error('CSS section end missing: ' + label);
  const result = text.slice(start, end).trim();
  if (!result) throw new Error('CSS section is empty: ' + label);
  return result;
}
function join(parts) {
  return parts.filter(Boolean).join('\n\n') + '\n';
}
function writeBundle(name, parts) {
  const body = join(parts);
  validateCss(body, name);
  fs.writeFileSync(path.join(root, 'assets', name), body);
  return body.length;
}
function validateCss(css, label) {
  let depth = 0;
  let quote = '';
  let comment = false;
  for (let i = 0; i < css.length; i++) {
    const c = css[i], next = css[i + 1];
    if (comment) {
      if (c === '*' && next === '/') { comment = false; i++; }
      continue;
    }
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && next === '*') { comment = true; i++; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') {
      depth--;
      if (depth < 0) throw new Error(label + ': unmatched closing brace');
    }
  }
  if (comment || quote || depth !== 0) throw new Error(label + ': incomplete CSS syntax');
}

const av = {
  base: section(avCss, '/* AVANTY — Living Atlas experience layer */', '/* HOME / map of seven fields */', 'experience base'),
  home: section(avCss, '/* HOME / map of seven fields */', '/* LIBRARY / intellectual constellation */', 'home experience'),
  library: section(avCss, '/* LIBRARY / intellectual constellation */', '/* Global timeline */', 'library experience'),
  timeline: section(avCss, '/* Global timeline */', '/* Lab / author comparison */', 'timeline experience'),
  authors: section(avCss, '/* Lab / author comparison */', '/* Economic Observatory */', 'author comparison'),
  economy: section(avCss, '/* Economic Observatory */', '/* Systems map */', 'economic observatory'),
  systems: section(avCss, '/* Systems map */', '/* Academy trilogy map */', 'systems map'),
  trilogy: section(avCss, '/* Academy trilogy map */', '/* Academy simulations */', 'academy trilogy'),
  simulations: section(avCss, '/* Academy simulations */', '/* Institution / editorial method flow */', 'academy simulations'),
  institution: section(avCss, '/* Institution / editorial method flow */', '/* Responsive behaviour */', 'institution method'),
  responsive: section(avCss, '/* Responsive behaviour */', '/* Additional controls for navigable knowledge graph and editable systems map */', 'responsive rules'),
  controls: section(avCss, '/* Additional controls for navigable knowledge graph and editable systems map */', '/* AVANTY — Research desk: unified dark institutional system */', 'graph and systems controls'),
  study: section(avCss, '/* AVANTY — Research desk: unified dark institutional system */', null, 'research desk')
};

const avSizes = {};
avSizes['av-experiences-core.css'] = writeBundle('av-experiences-core.css', [av.base, av.responsive]);
avSizes['av-experiences-home.css'] = writeBundle('av-experiences-home.css', [av.home]);
avSizes['av-experiences-library.css'] = writeBundle('av-experiences-library.css', [av.library]);
avSizes['av-experiences-lab.css'] = writeBundle('av-experiences-lab.css', [av.timeline, av.authors, av.economy, av.systems, av.controls, av.study]);
avSizes['av-experiences-academy.css'] = writeBundle('av-experiences-academy.css', [av.trilogy, av.simulations]);
avSizes['av-experiences-institution.css'] = writeBundle('av-experiences-institution.css', [av.institution]);

const ed = {
  base: section(editorialCss, '/* AVANTY — THE EDITORIAL ATLAS / visual system */', '/* HOME — monumental entrance', 'editorial base'),
  home: section(editorialCss, '/* HOME — monumental entrance', '/* Shared editorial page openings */', 'editorial home'),
  shared: section(editorialCss, '/* Shared editorial page openings */', '/* LIBRARY — archive gallery', 'shared page openings'),
  library: section(editorialCss, '/* LIBRARY — archive gallery', '/* Living Atlas — distinct paper plates', 'editorial library'),
  atlas: section(editorialCss, '/* Living Atlas — distinct paper plates', '/* LABORATORY — mineral observatory', 'editorial atlas'),
  lab: section(editorialCss, '/* LABORATORY — mineral observatory', '/* ACADEMY — a collection of volumes', 'editorial laboratory'),
  academy: section(editorialCss, '/* ACADEMY — a collection of volumes', '/* INSTITUTION — architectural restraint', 'editorial academy'),
  institution: section(editorialCss, '/* INSTITUTION — architectural restraint', '/* Image treatment', 'editorial institution'),
  shared2: section(editorialCss, '/* Image treatment', '/* Preserve semantic hidden states', 'shared image treatment'),
  hidden: section(editorialCss, '/* Preserve semantic hidden states', '/* AVANTY — cohesive graphite system', 'hidden state'),
  graphite: section(editorialCss, '/* AVANTY — cohesive graphite system', '/* Major surfaces', 'graphite tokens'),
  surfaces: section(editorialCss, '/* Major surfaces', '/* Home discovery', 'shared major surfaces'),
  homeCorrection: section(editorialCss, '/* Home discovery', '/* Shared research instruments', 'home corrections'),
  sharedResearch: section(editorialCss, '/* Shared research instruments', '/* Timeline:', 'shared research instruments'),
  timelineCorrection: section(editorialCss, '/* Timeline:', '/* Laboratory:', 'timeline corrections'),
  labCorrection: section(editorialCss, '/* Laboratory:', '/* Academy:', 'laboratory corrections'),
  academyCorrection: section(editorialCss, '/* Academy:', '/* Institution page', 'academy corrections'),
  institutionCorrection: section(editorialCss, '/* Institution page', '/* Every form control', 'institution corrections'),
  forms: section(editorialCss, '/* Every form control', null, 'global form controls')
};

const edSizes = {};
edSizes['editorial-core.css'] = writeBundle('editorial-core.css', [
  ed.base, ed.shared, ed.shared2, ed.hidden, ed.graphite, ed.surfaces, ed.forms
]);
edSizes['editorial-home.css'] = writeBundle('editorial-home.css', [ed.home, ed.homeCorrection]);
edSizes['editorial-library.css'] = writeBundle('editorial-library.css', [ed.library, ed.sharedResearch]);
edSizes['editorial-atlas.css'] = writeBundle('editorial-atlas.css', [ed.atlas]);
edSizes['editorial-lab.css'] = writeBundle('editorial-lab.css', [ed.lab, ed.timelineCorrection, ed.labCorrection]);
edSizes['editorial-academy.css'] = writeBundle('editorial-academy.css', [ed.academy, ed.academyCorrection]);
edSizes['editorial-institution.css'] = writeBundle('editorial-institution.css', [ed.institution, ed.institutionCorrection]);

const cache = 'avanty-route-bundles-20261216-1';
const asset = name => '/assets/' + name + '?v=' + cache;
const common = ['av-experiences-core.css', 'editorial-core.css'];
function routeBundles(relative) {
  const rel = relative.replace(/\\/g, '/');
  if (rel === 'index.html') return [...common, 'av-experiences-home.css', 'editorial-home.css', 'editorial-atlas.css', 'editorial-library.css'];
  if (rel === 'biblioteca/index.html' || rel.startsWith('biblioteca/')) {
    return [...common, 'av-experiences-library.css', 'editorial-library.css', 'editorial-atlas.css'];
  }
  if (rel === 'laboratorio/index.html' || rel.startsWith('laboratorio/')) {
    return [...common, 'av-experiences-lab.css', 'editorial-lab.css', 'editorial-atlas.css', 'editorial-library.css'];
  }
  if (rel === 'academia/index.html' || rel.startsWith('academia/') || rel.startsWith('academy/')) {
    return [...common, 'av-experiences-academy.css', 'editorial-academy.css'];
  }
  if (rel === 'sobre/index.html' || rel.startsWith('sobre/')) {
    return [...common, 'av-experiences-institution.css', 'editorial-institution.css'];
  }
  return common;
}
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(file); continue; }
    if (!entry.name.endsWith('.html')) continue;

    let html = fs.readFileSync(file, 'utf8');
    if (!/<\/head>/i.test(html)) throw new Error('HTML head closing tag missing: ' + file);

    const relative = path.relative(root, file);
    const selected = routeBundles(relative);
    const links = selected.map(name => '<link rel="stylesheet" href="' + asset(name) + '">').join('');
    const oldLinks = /<link\b[^>]*href=["'][^"']*\/assets\/(?:av-experiences\.css|editorial-theme\.css)(?:\?[^"']*)?["'][^>]*>/gi;

    if (oldLinks.test(html)) {
      let replaced = false;
      html = html.replace(oldLinks, () => {
        if (replaced) return '';
        replaced = true;
        return links;
      });
    } else {
      html = html.replace(/<\/head>/i, links + '</head>');
    }

    if (!selected.every(name => html.includes('/assets/' + name + '?v=' + cache))) {
      throw new Error('Route CSS bundle missing from ' + relative);
    }
    if (/\/assets\/(?:av-experiences\.css|editorial-theme\.css)/.test(html)) {
      throw new Error('Legacy global CSS reference remains in ' + relative);
    }
    fs.writeFileSync(file, html);
    pages++;
  }
}
let pages = 0;
walk(root);
if (pages < 10) throw new Error('Unexpectedly few generated HTML pages: ' + pages);

for (const name of [...Object.keys(avSizes), ...Object.keys(edSizes)]) {
  const target = path.join(root, 'assets', name);
  if (!fs.existsSync(target) || fs.statSync(target).size === 0) throw new Error('Missing CSS route bundle: ' + name);
}
fs.rmSync(path.join(root, 'assets', 'av-experiences.css'), { force: true });
fs.rmSync(path.join(root, 'assets', 'editorial-theme.css'), { force: true });

const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const library = fs.readFileSync(path.join(root, 'biblioteca/index.html'), 'utf8');
const lab = fs.readFileSync(path.join(root, 'laboratorio/index.html'), 'utf8');
const academy = fs.readFileSync(path.join(root, 'academia/index.html'), 'utf8');
const institution = fs.readFileSync(path.join(root, 'sobre/index.html'), 'utf8');
for (const [label, html, expected] of [
  ['homepage', home, ['av-experiences-home.css', 'editorial-home.css', 'editorial-atlas.css']],
  ['library', library, ['av-experiences-library.css', 'editorial-library.css', 'editorial-atlas.css']],
  ['laboratory', lab, ['av-experiences-lab.css', 'editorial-lab.css', 'editorial-atlas.css']],
  ['academy', academy, ['av-experiences-academy.css', 'editorial-academy.css']],
  ['institution', institution, ['av-experiences-institution.css', 'editorial-institution.css']]
]) {
  for (const file of expected) if (!html.includes('/assets/' + file + '?v=' + cache)) throw new Error(label + ' route bundle missing: ' + file);
}
const cover = path.join(root, 'academia/assets/ebook-cover-original.jpg');
if (!fs.existsSync(cover) || fs.statSync(cover).size !== 10287) throw new Error('Original Academy cover integrity check failed');

const commonBytes = fs.statSync(path.join(root, 'assets/av-experiences-core.css')).size
  + fs.statSync(path.join(root, 'assets/editorial-core.css')).size;
console.log('AVANTY_ROUTE_CSS_BUNDLES=OK pages=' + pages);
console.log('AVANTY_ROUTE_COMMON_CSS_BYTES=' + commonBytes);
console.log('AVANTY_ROUTE_BUNDLE_SIZES=' + JSON.stringify({ av: avSizes, editorial: edSizes }));
console.log('AVANTY_GLOBAL_CSS_REMOVED=2');
console.log('AVANTY_ORIGINAL_COVER=OK');
