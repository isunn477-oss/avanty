'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('public');
if (!fs.existsSync(root)) throw new Error('AVANTY_NAV_FINAL: public build output missing.');
const runtimeNavigationPath = path.resolve('experiences/premium-revolution.js');
if (!fs.existsSync(runtimeNavigationPath)) throw new Error('AVANTY_NAV_FINAL: runtime navigation source missing.');
const runtimeNavigation = fs.readFileSync(runtimeNavigationPath, 'utf8');
if (!runtimeNavigation.includes('AVANTY_ACADEMY_SCROLL_UNLOCK_V1')) throw new Error('AVANTY_NAV_FINAL: CSP-safe Academy scroll unlock missing from external runtime.');
if (!runtimeNavigation.includes('AVANTY_STATIC_EDITORIAL_CONTENT_V1')) throw new Error('AVANTY_NAV_FINAL: static editorial metadata ownership marker missing.');
if (/\bnavLabels\b|document\.title\s*=|\.textContent\s*=\s*page\.|desc\.setAttribute\(/.test(runtimeNavigation))
  throw new Error('AVANTY_NAV_FINAL: runtime must not rewrite canonical navigation or editorial metadata.');

const themeInitSourcePath = path.resolve('experiences/theme-init.js');
if (!fs.existsSync(themeInitSourcePath)) throw new Error('AVANTY_NAV_FINAL: early theme bootstrap source missing.');
const themeInitSource = fs.readFileSync(themeInitSourcePath, 'utf8');
if (!themeInitSource.includes('AVANTY_THEME_BOOTSTRAP_V1')) throw new Error('AVANTY_NAV_FINAL: theme bootstrap marker missing.');
const themeInitVersion = 'avanty-theme-init-20261221-1';
const themeInitAssetPath = path.join(root, 'assets', 'avanty-theme-init.js');
fs.mkdirSync(path.dirname(themeInitAssetPath), { recursive: true });
fs.copyFileSync(themeInitSourcePath, themeInitAssetPath);
const themeInitTag = '<script src="/assets/avanty-theme-init.js?v=' + themeInitVersion + '"></script>';

const navigationRuntimeSourcePath = path.resolve('experiences/navigation-runtime.js');
if (!fs.existsSync(navigationRuntimeSourcePath)) throw new Error('AVANTY_NAV_FINAL: navigation prefetch runtime source missing.');
const navigationRuntimeSource = fs.readFileSync(navigationRuntimeSourcePath, 'utf8');
if (!navigationRuntimeSource.includes('AVANTY_NAV_PREFETCH_V1')) throw new Error('AVANTY_NAV_FINAL: navigation prefetch runtime marker missing.');
const vm = require('node:vm');
new vm.Script(navigationRuntimeSource, { filename: 'experiences/navigation-runtime.js' });
for (const eventName of ["'pointerover'", "'focusin'", "'pointerdown'"]) {
  if (!navigationRuntimeSource.includes("doc.addEventListener(" + eventName))
    throw new Error('AVANTY_NAV_FINAL: route prefetch intent handler missing for ' + eventName);
}
if (navigationRuntimeSource.includes('preventDefault(') || navigationRuntimeSource.includes('location.assign') || navigationRuntimeSource.includes('document.write'))
  throw new Error('AVANTY_NAV_FINAL: route prefetch runtime must not hijack navigation.');

const navigationRuntimeVersion = 'avanty-navigation-runtime-20261222-1';
const navigationRuntimeAssetPath = path.join(root, 'assets', 'avanty-navigation-runtime.js');
fs.copyFileSync(navigationRuntimeSourcePath, navigationRuntimeAssetPath);
const navigationRuntimeTag = '<script defer src="/assets/avanty-navigation-runtime.js?v=' + navigationRuntimeVersion + '"></script>';


const routePageIds = new Map([
  ['index.html', 'home'],
  ['biblioteca/index.html', 'library'],
  ['academia/index.html', 'academy'],
  ['laboratorio/index.html', 'lab'],
  ['sobre/index.html', 'institution'],
  ['metodo/index.html', 'method'],
  ['creditos/index.html', 'credits'],
  ['biblioteca/teorias-politicas.html', 'currents'],
  ['biblioteca/economia-politica.html', 'economy'],
  ['biblioteca/estado-democracia.html', 'state'],
  ['pensadores/perfis.html', 'thinkers'],
  ['academia/formacoes/pensamento/index.html', 'course-thought'],
  ['academia/formacoes/mundo/index.html', 'course-world'],
  ['academia/formacoes/poder/index.html', 'course-power'],
  ['academia/publicacao/index.html', 'publication'],
  ['academia/materiais/matrizes-do-pensamento-humano/index.html', 'material-thought'],
  ['academia/materiais/ordem-mundial/index.html', 'material-world'],
  ['academia/materiais/estado-poder-e-estrategia/index.html', 'material-power']
]);

const routes = new Map([
  ['/', { label: 'Home', icon: '<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>' }],
  ['/biblioteca/', { label: 'Estudos', icon: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 5h16M8 7h8M8 11h8M8 15h5"/>' }],
  ['/academia/', { label: 'University', icon: '<path d="m2 8 10-5 10 5-10 5z"/><path d="M5 10v6c3.5 3 10.5 3 14 0v-6M2 8v7M1 17h3"/><path d="M9 20h6"/>' }],
  ['/laboratorio/', { label: 'Laboratório', icon: '<path d="M9 3h6M10 3v6l-5.8 9.2A2 2 0 0 0 5.9 21h12.2a2 2 0 0 0 1.7-2.8L14 9V3"/><path d="M7.5 15h9"/>' }],
  ['/sobre/', { label: 'Instituição', icon: '<path d="M3 21h18M5 21V8h14v13M3 8l9-5 9 5"/><path d="M8 11v2M12 11v2M16 11v2M8 16v2M12 16v2M16 16v2"/>' }]
]);

const css = [
'/* AVANTY_NAV_FINAL_V1 — one static, consistent navigation system */',
'.nav{gap:4px!important}',
'.nav a.avanty-tab-link{display:inline-flex!important;align-items:center!important;justify-content:center;gap:7px;white-space:nowrap;min-height:40px!important;padding:9px 11px!important;border-radius:2px!important;font-family:\'DM Sans\',sans-serif!important;font-size:11px!important;font-weight:500!important;line-height:1.2!important;letter-spacing:.015em!important;text-transform:none!important;font-variant:normal!important}',
'.nav .avanty-tab-icon{display:inline-flex;width:15px;height:15px;flex:0 0 15px;align-items:center;justify-content:center;color:currentColor;opacity:.92}',
'.nav .avanty-tab-icon svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.45;stroke-linecap:round;stroke-linejoin:round}',
'.nav .avanty-tab-label{display:inline-block;font-family:\'DM Sans\',sans-serif!important;font-size:11px!important;font-weight:500!important;line-height:1.2!important;text-transform:none!important;letter-spacing:.015em!important;font-variant:normal!important;white-space:nowrap!important}',
'@media(max-width:760px){.nav a.avanty-tab-link{justify-content:flex-start;gap:9px}.nav .avanty-tab-icon{width:16px;height:16px;flex-basis:16px}}',
'/* Cross-document transitions are removed from emitted stylesheets and inline style blocks. */',
'/* Academy route: restore document scrolling and avoid nested/fixed scroll traps. */',
'html.avanty-academy-scroll,html[data-av-page="academy"]{height:auto!important;min-height:100%!important;max-height:none!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior-y:auto!important;touch-action:pan-y!important}',
'html.avanty-academy-scroll body,html[data-av-page="academy"] body,body.academy-page,body.avanty-academy-scroll-ready{display:block!important;height:auto!important;min-height:100%!important;max-height:none!important;overflow:visible!important;position:static!important;overscroll-behavior-y:auto!important;touch-action:pan-y!important}',
'html.avanty-academy-scroll body main,html[data-av-page="academy"] body main,body.academy-page main{display:block!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;position:relative!important;contain:none!important;transform:none!important}',
'html.avanty-academy-scroll body main>section,html[data-av-page="academy"] body main>section,body.academy-page main>section{max-height:none!important;scroll-margin-top:90px!important}'
].join('\n');

function stripLegacyNavigationTransitions(source) {
  let next = source;
  next = next.replace(/@view-transition\s*\{[^{}]*\}/gi, '');
  next = next.replace(/::view-transition-[^{]+\{[^{}]*\}/gi, '');
  next = next.replace(/\bview-transition-name\s*:\s*[^;{}]+;?/gi, '');
  next = next.replace(/@keyframes\s+fnVt(?:Out|In)\s*\{(?:[^{}]|\{[^{}]*\})*\}/gi, '');
  return next;
}

function walkStylesheets(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walkStylesheets(file, files);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.css')) files.push(file);
  }
  return files;
}

let transitionStylesheetsChanged = 0;
for (const stylesheet of walkStylesheets(root)) {
  const source = fs.readFileSync(stylesheet, 'utf8');
  const cleaned = stripLegacyNavigationTransitions(source);
  if (cleaned !== source) {
    fs.writeFileSync(stylesheet, cleaned);
    transitionStylesheetsChanged++;
  }
}
let transitionStylesheetsAudited = 0;
for (const stylesheet of walkStylesheets(root)) {
  const source = fs.readFileSync(stylesheet, 'utf8');
  if (/@view-transition\s*\{|::view-transition-|\bview-transition-name\s*:|@keyframes\s+fnVt(?:Out|In)/i.test(source))
    throw new Error('AVANTY_NAV_FINAL: cross-document transition rule remains in ' + path.relative(root, stylesheet));
  transitionStylesheetsAudited++;
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file, files);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) files.push(file);
  }
  return files;
}
function canonicalHref(value) {
  let href = value.split(/[?#]/)[0];
  if (!href.startsWith('/')) return href;
  if (href !== '/' && !href.endsWith('/')) href += '/';
  return href;
}
function addClass(openTag, name) {
  const match = openTag.match(/\bclass=(["'])(.*?)\1/i);
  if (!match) return openTag.replace(/>$/, ' class="' + name + '">');
  if ((' ' + match[2] + ' ').includes(' ' + name + ' ')) return openTag;
  return openTag.replace(match[0], 'class=' + match[1] + match[2] + ' ' + name + match[1]);
}
function rewriteNavigation(html) {
  const navPattern = /<nav\b[^>]*>[\s\S]*?<\/nav>/gi;
  let navCount = 0, changed = false, links = 0;
  html = html.replace(navPattern, nav => {
    const classMatch = nav.match(/\bclass=(['"])(.*?)\1/i);
    if (!classMatch || !classMatch[2].split(/\s+/).includes('nav')) return nav;
    navCount++;
    let localChanged = false;
    nav = nav.replace(/<a\b[^>]*\bhref=(["'])(.*?)\1[^>]*>[\s\S]*?<\/a>/gi, anchor => {
      const hrefMatch = anchor.match(/\bhref=(["'])(.*?)\1/i);
      if (!hrefMatch) return anchor;
      const item = routes.get(canonicalHref(hrefMatch[2]));
      if (!item) return anchor;
      links++;
      const openEnd = anchor.indexOf('>') + 1;
      let open = addClass(anchor.slice(0, openEnd), 'avanty-tab-link');
      open = open.replace(/ aria-label=(["']).*?\1/i, '').replace(/ title=(["']).*?\1/i, '');
      open = open.replace(/>$/, ' aria-label="' + item.label + '" title="' + item.label + '">');
      const icon = '<span class="avanty-tab-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' + item.icon + '</svg></span>';
      const label = '<span class="avanty-tab-label">' + item.label + '</span>';
      const next = open + icon + label + '</a>';
      if (next !== anchor) localChanged = true;
      return next;
    });
    if (localChanged) changed = true;
    return nav;
  });
  return { html, navCount, changed, links };
}


function auditNavigation(html, file) {
  const blocks = [...html.matchAll(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi)]
    .map(match => match[0])
    .filter(block => {
      const cls = block.match(/\bclass=(['"])(.*?)\1/i);
      return cls && cls[2].split(/\s+/).includes('nav');
    });
  if (blocks.length !== 1)
    throw new Error('AVANTY_NAV_FINAL: ' + file + ' must contain exactly one primary navigation; found ' + blocks.length);
  let total = 0;
  for (const block of blocks) {
    const anchors = [...block.matchAll(/<a\b[^>]*\bhref=(["'])(.*?)\1[^>]*>[\s\S]*?<\/a>/gi)];
    const visibleOrder = anchors.map(match => canonicalHref(match[2])).filter(href => routes.has(href));
    const expectedOrder = [...routes.keys()];
    if (visibleOrder.length !== expectedOrder.length || visibleOrder.some((href, i) => href !== expectedOrder[i]))
      throw new Error('AVANTY_NAV_FINAL: ' + file + ' has a duplicated, missing, or reordered primary tab.');
    for (const [href, item] of routes) {
      const matches = anchors.filter(match => canonicalHref(match[2]) === href);
      if (matches.length !== 1)
        throw new Error('AVANTY_NAV_FINAL: ' + file + ' must contain exactly one link for ' + href + '; found ' + matches.length);
      const anchor = matches[0][0];
      const label = '<span class="avanty-tab-label">' + item.label + '</span>';
      const iconCount = (anchor.match(/class="avanty-tab-icon"/g) || []).length;
      if (!anchor.includes(label) || iconCount !== 1 || !/<span class="avanty-tab-icon"[^>]*>\s*<svg\b/i.test(anchor))
        throw new Error('AVANTY_NAV_FINAL: incorrect label/icon markup for ' + item.label + ' in ' + file);
      total++;
    }
  }
  return total;
}

let htmlPages = 0, navPages = 0, navLinks = 0, academyPages = 0, themeInitPages = 0, navigationRuntimePages = 0;
const transitionAssetVersion = 'avanty-transitions-20261222-1';
let transitionCacheBustedPages = 0;
const htmlFiles = walk(root);
for (const file of htmlFiles) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  const relativeFile = path.relative(root, file).split(path.sep).join('/');
  const hasHomeRedesignCss = /home-redesign\.css(?:\?[^"' ]*)?/i.test(html);
  html = html.replace(/(<link\b[^>]*\bhref=["'][^"']*home-redesign\.css)(?:\?[^"']*)?(["'][^>]*>)/gi, '$1?v=' + transitionAssetVersion + '$2');
  html = html.replace(/(<link\b[^>]*\bhref=["'][^"']*avanty-finale\.css)(?:\?[^"']*)?(["'][^>]*>)/gi, '$1?v=' + transitionAssetVersion + '$2');
  if (!html.includes('/assets/avanty-finale.css?v=' + transitionAssetVersion))
    throw new Error('AVANTY_NAV_FINAL: transition CSS cache key was not refreshed in ' + relativeFile);
  if (hasHomeRedesignCss && !html.includes('/assets/home-redesign.css?v=' + transitionAssetVersion))
    throw new Error('AVANTY_NAV_FINAL: homepage transition CSS cache key was not refreshed.');
  if (html.includes('/assets/home-redesign.css?v=' + transitionAssetVersion) || html.includes('/assets/avanty-finale.css?v=' + transitionAssetVersion))
    transitionCacheBustedPages++;
  const canonicalPageId = routePageIds.get(relativeFile);
  if (canonicalPageId) {
    const opening = html.match(/<html\b[^>]*>/i);
    if (opening) {
      const normalized = opening[0]
        .replace(/\sdata-av-page=["'][^"']*["']/i, '')
        .replace(/>$/, ' data-av-page="' + canonicalPageId + '">');
      html = html.replace(opening[0], normalized);
    } else if (!runtimeNavigation.includes("'" + '/' + relativeFile.replace(/index\.html$/, '') + "': '" + canonicalPageId + "'")) {
      throw new Error('AVANTY_NAV_FINAL: HTML root missing and runtime route identity not registered in ' + relativeFile);
    }
  }
  html = html.replace(/<script\b[^>]*src=["'][^"']*avanty-navigation-runtime\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/gi, '');
  html = html.replace(/<script\b[^>]*src=["'][^"']*avanty-theme-init\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/gi, '');
  if (!/<head\b[^>]*>/i.test(html)) throw new Error('AVANTY_NAV_FINAL: HTML head missing in ' + file);
  html = html.replace(/<head\b[^>]*>/i, opening => opening + themeInitTag);
  themeInitPages++;
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_match, opening, styles, closing) => opening + stripLegacyNavigationTransitions(styles) + closing);
  const nav = rewriteNavigation(html);
  html = nav.html;
  if (nav.navCount) {
    navPages++;
    navigationRuntimePages++;
    html = html.replace(themeInitTag, themeInitTag + navigationRuntimeTag);
    navLinks += auditNavigation(html, file);
  }
  html = html.replace(/<style\b[^>]*id=["'](?:avanty-academy-scroll-fix|avanty-navigation-final)["'][^>]*>[\s\S]*?<\/style>/gi, '');
  if (file.replace(/\\/g, '/').endsWith('/academia/index.html')) {
    academyPages++;
    const opening = html.match(/<html\b[^>]*>/i);
    if (!opening) throw new Error('AVANTY_NAV_FINAL: Academy html element missing.');
    if (!opening[0].includes('avanty-academy-scroll')) html = html.replace(opening[0], addClass(opening[0], 'avanty-academy-scroll'));
    html = html.replace(/<\/head>/i, '<style id="avanty-academy-scroll-fix">' + css + '</style></head>');
    // Remove the former inline guard: the production CSP blocks inline scripts.
    html = html.replace(/<script\b[^>]*id=["']avanty-academy-scroll-guard["'][^>]*>[\s\S]*?<\/script>/gi, '');
  } else if (nav.navCount) {
    html = html.replace(/<\/head>/i, '<style id="avanty-navigation-final">' + css + '</style></head>');
  }
  if (html !== before) {
    fs.writeFileSync(file, html);
    htmlPages++;
  }
}

let pageIdPages = 0;
for (const [relativeFile, expectedId] of routePageIds) {
  const fullPath = path.join(root, relativeFile);
  if (!fs.existsSync(fullPath)) throw new Error('AVANTY_NAV_FINAL: canonical route missing: ' + relativeFile);
  const html = fs.readFileSync(fullPath, 'utf8');
  const opening = html.match(/<html\b[^>]*>/i);
  if (opening) {
    if (!opening[0].includes('data-av-page="' + expectedId + '"'))
      throw new Error('AVANTY_NAV_FINAL: route id mismatch in ' + relativeFile + '; expected ' + expectedId);
  } else {
    const routePath = '/' + relativeFile.replace(/index\.html$/, '');
    if (!runtimeNavigation.includes("'" + routePath + "': '" + expectedId + "'"))
      throw new Error('AVANTY_NAV_FINAL: fragment route identity missing from runtime for ' + relativeFile);
  }
  pageIdPages++;
}
console.log('AVANTY_ROUTE_PAGE_IDENTITIES=OK routes=' + pageIdPages);

if (!fs.existsSync(themeInitAssetPath) || fs.statSync(themeInitAssetPath).size === 0)
  throw new Error('AVANTY_NAV_FINAL: early theme bootstrap asset was not emitted.');
if (themeInitPages !== htmlFiles.length)
  throw new Error('AVANTY_NAV_FINAL: theme bootstrap missing from one or more HTML routes.');
console.log('AVANTY_THEME_BOOTSTRAP=OK pages=' + themeInitPages + ' before_stylesheets=yes csp_safe=yes');
if (navigationRuntimePages !== navPages || !fs.existsSync(navigationRuntimeAssetPath) || fs.statSync(navigationRuntimeAssetPath).size === 0)
  throw new Error('AVANTY_NAV_FINAL: navigation prefetch runtime is missing from one or more primary-navigation routes.');
console.log('AVANTY_NAV_PREFETCH_RUNTIME=OK pages=' + navigationRuntimePages + ' trigger=pointer-focus-touch csp_safe=yes');
console.log('AVANTY_CROSS_DOCUMENT_TRANSITIONS=REMOVED stylesheets=' + transitionStylesheetsAudited + ' changed=' + transitionStylesheetsChanged);
if (transitionCacheBustedPages !== htmlFiles.length)
  throw new Error('AVANTY_NAV_FINAL: transition stylesheet cache refresh did not cover all HTML pages.');
console.log('AVANTY_TRANSITION_CSS_CACHE_BUST=OK version=' + transitionAssetVersion + ' pages=' + transitionCacheBustedPages);

const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [href, item] of routes) {
  const expected = '<span class="avanty-tab-label">' + item.label + '</span>';
  if (!home.includes(expected)) throw new Error('AVANTY_NAV_FINAL: homepage missing final tab label ' + item.label);
}
const academy = path.join(root, 'academia/index.html');
if (!fs.existsSync(academy)) throw new Error('AVANTY_NAV_FINAL: Academy route missing.');
const academyHtml = fs.readFileSync(academy, 'utf8');
if (!academyHtml.includes('avanty-academy-scroll') || !academyHtml.includes('avanty-academy-scroll-fix') || academyHtml.includes('avanty-academy-scroll-guard') || !academyHtml.includes('html[data-av-page="academy"]'))
  throw new Error('AVANTY_NAV_FINAL: Academy scroll repair did not apply.');
if (academyPages !== 1) throw new Error('AVANTY_NAV_FINAL: expected exactly one /academia/ page; found ' + academyPages);
if (navPages < 1 || navLinks < 5) throw new Error('AVANTY_NAV_FINAL: no complete canonical navigation was audited.');
const homepageNavLinks = auditNavigation(home, 'index.html');
if (homepageNavLinks < 5) throw new Error('AVANTY_NAV_FINAL: homepage primary navigation is incomplete.');
console.log('AVANTY_NAV_RUNTIME_MUTATION=NONE');
console.log('AVANTY_NAV_TYPOGRAPHY=OK labels=5 case=title font-variant=normal');
console.log('AVANTY_NAV_FINAL=OK labels=5 icons=5 nav_pages=' + navPages + ' audited_links=' + navLinks + ' html_changed=' + htmlPages);
console.log('AVANTY_ACADEMY_SCROLL=OK route=/academia/ viewport=scrollable body=external-runtime csp-safe=yes');
