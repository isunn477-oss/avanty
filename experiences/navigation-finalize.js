'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('public');
if (!fs.existsSync(root)) throw new Error('AVANTY_NAV_FINAL: public build output missing.');
const runtimeNavigationPath = path.resolve('experiences/premium-revolution.js');
if (!fs.existsSync(runtimeNavigationPath)) throw new Error('AVANTY_NAV_FINAL: runtime navigation source missing.');
const runtimeNavigation = fs.readFileSync(runtimeNavigationPath, 'utf8');
if (/\\bnavLabels\\b/.test(runtimeNavigation)) throw new Error('AVANTY_NAV_FINAL: runtime navigation must not overwrite canonical labels.');


const routes = new Map([
  ['/', { label: 'Home', icon: '<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>' }],
  ['/biblioteca/', { label: 'Estudos', icon: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 5h16M8 7h8M8 11h8M8 15h5"/>' }],
  ['/academia/', { label: 'University', icon: '<path d="m2 8 10-5 10 5-10 5z"/><path d="M5 10v6c3.5 3 10.5 3 14 0v-6M2 8v7M1 17h3"/><path d="M9 20h6"/>' }],
  ['/laboratorio/', { label: 'Laboratório', icon: '<path d="M9 3h6M10 3v6l-5.8 9.2A2 2 0 0 0 5.9 21h12.2a2 2 0 0 0 1.7-2.8L14 9V3"/><path d="M7.5 15h9"/>' }],
  ['/sobre/', { label: 'Instituição', icon: '<path d="M3 21h18M5 21V8h14v13M3 8l9-5 9 5"/><path d="M8 11v2M12 11v2M16 11v2M8 16v2M12 16v2M16 16v2"/>' }]
]);

const css = [
'/* AVANTY_NAV_FINAL_V1 — one static, consistent navigation system */',
'.nav a.avanty-tab-link{display:inline-flex!important;align-items:center!important;justify-content:center;gap:7px;white-space:nowrap}',
'.nav .avanty-tab-icon{display:inline-flex;width:15px;height:15px;flex:0 0 15px;align-items:center;justify-content:center;color:currentColor;opacity:.92}',
'.nav .avanty-tab-icon svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.45;stroke-linecap:round;stroke-linejoin:round}',
'.nav .avanty-tab-label{display:inline-block;line-height:1.2}',
'@media(max-width:760px){.nav a.avanty-tab-link{justify-content:flex-start;gap:9px}.nav .avanty-tab-icon{width:16px;height:16px;flex-basis:16px}}',
'/* Academy route: restore document scrolling and avoid nested/fixed scroll traps. */',
'html.avanty-academy-scroll,html[data-av-page="academy"]{height:auto!important;min-height:100%!important;max-height:none!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior-y:auto!important;touch-action:pan-y!important}',
'html.avanty-academy-scroll body,html[data-av-page="academy"] body,body.academy-page{display:block!important;height:auto!important;min-height:100%!important;max-height:none!important;overflow:visible!important;position:static!important;overscroll-behavior-y:auto!important;touch-action:pan-y!important}',
'html.avanty-academy-scroll body main,html[data-av-page="academy"] body main,body.academy-page main{display:block!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;position:relative!important;contain:none!important;transform:none!important}',
'html.avanty-academy-scroll body main>section,html[data-av-page="academy"] body main>section,body.academy-page main>section{max-height:none!important;scroll-margin-top:90px!important}'
].join('\n');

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
  let navCount = 0, changed = false;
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
  return { html, navCount, changed };
}

let htmlPages = 0, navPages = 0, navLinks = 0, academyPages = 0;
for (const file of walk(root)) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  const nav = rewriteNavigation(html);
  html = nav.html;
  if (nav.navCount) navPages++;
  if (nav.changed) navLinks++;
  if (file.replace(/\\/g, '/').endsWith('/academia/index.html')) {
    academyPages++;
    const opening = html.match(/<html\b[^>]*>/i);
    if (!opening) throw new Error('AVANTY_NAV_FINAL: Academy html element missing.');
    if (!opening[0].includes('avanty-academy-scroll')) html = html.replace(opening[0], addClass(opening[0], 'avanty-academy-scroll'));
    html = html.replace(/<\/head>/i, '<style id="avanty-academy-scroll-fix">' + css + '</style></head>');
    const scrollGuard = '<script id="avanty-academy-scroll-guard">(()=>{const root=document.documentElement;const unlock=()=>{if(!document.body)return;root.style.setProperty("height","auto","important");root.style.setProperty("min-height","100%","important");root.style.setProperty("max-height","none","important");root.style.setProperty("overflow-y","auto","important");root.style.setProperty("overflow-x","hidden","important");root.style.setProperty("touch-action","pan-y","important");const body=document.body;body.style.setProperty("height","auto","important");body.style.setProperty("min-height","100%","important");body.style.setProperty("max-height","none","important");body.style.setProperty("overflow","visible","important");body.style.setProperty("position","static","important");body.style.setProperty("touch-action","pan-y","important");const main=body.querySelector("main");if(main){main.style.setProperty("height","auto","important");main.style.setProperty("min-height","0","important");main.style.setProperty("max-height","none","important");main.style.setProperty("overflow","visible","important");main.style.setProperty("contain","none","important");main.style.setProperty("transform","none","important")}};unlock();document.addEventListener("DOMContentLoaded",unlock,{once:true});window.addEventListener("pageshow",unlock)})();</script>';
    if (!html.includes('avanty-academy-scroll-guard')) html = html.replace(/<\/body>/i, scrollGuard + '</body>');
  } else if (nav.changed) {
    html = html.replace(/<\/head>/i, '<style id="avanty-navigation-final">' + css + '</style></head>');
  }
  if (html !== before) {
    fs.writeFileSync(file, html);
    htmlPages++;
  }
}

const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [href, item] of routes) {
  const expected = '<span class="avanty-tab-label">' + item.label + '</span>';
  if (!home.includes(expected)) throw new Error('AVANTY_NAV_FINAL: homepage missing final tab label ' + item.label);
}
const academy = path.join(root, 'academia/index.html');
if (!fs.existsSync(academy)) throw new Error('AVANTY_NAV_FINAL: Academy route missing.');
const academyHtml = fs.readFileSync(academy, 'utf8');
if (!academyHtml.includes('avanty-academy-scroll') || !academyHtml.includes('avanty-academy-scroll-fix') || !academyHtml.includes('avanty-academy-scroll-guard') || !academyHtml.includes('html[data-av-page="academy"]'))
  throw new Error('AVANTY_NAV_FINAL: Academy scroll repair did not apply.');
console.log('AVANTY_NAV_RUNTIME_MUTATION=NONE');
console.log('AVANTY_NAV_FINAL=OK labels=5 icons=5 pages=' + navPages + ' links=' + navLinks + ' html=' + htmlPages);
console.log('AVANTY_ACADEMY_SCROLL=OK route=/academia/ viewport=scrollable body=unlocked main=content-height');
