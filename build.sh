#!/usr/bin/env bash
set -euo pipefail
rm -rf public
mkdir -p public
cat .avanty-payload/part-* | base64 -d > /tmp/avanty-site.tar.xz
tar -xJf /tmp/avanty-site.tar.xz -C public
node - <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const manifestPath = path.join(root, 'assets/avanty-image-credits.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const replacements = [];
let mapped = 0;
for (const item of manifest.items || []) {
  const source = new URL(item.source);
  const marker = '/wiki/File:';
  const idx = source.pathname.indexOf(marker);
  if (idx < 0) continue;
  const title = decodeURIComponent(source.pathname.slice(idx + marker.length));
  const endpoint = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(title);
  const original = endpoint;
  const thumbnail = endpoint + '?width=360';
  if (item.local_file) replacements.push([item.local_file, original]);
  if (item.thumbnail_file) replacements.push([item.thumbnail_file, thumbnail]);
  item.local_file = original;
  item.thumbnail_file = thumbnail;
  item.format = 'Wikimedia Commons · imagem remota';
  mapped++;
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
function walk(dir) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(html|js|css|json|xml)$/i.test(ent.name)) {
      let s = fs.readFileSync(p, 'utf8');
      for (const [a,b] of replacements) s = s.split(a).join(b);
      fs.writeFileSync(p, s);
    }
  }
}
walk(root);

// Hero: usa o CDN direto do Wikimedia, evitando o redirecionamento instável
// do endpoint Special:FilePath durante o carregamento da página.
const heroOld = 'https://commons.wikimedia.org/wiki/Special:FilePath/Map_of_the_world_as_known_to_the_ancients.jpg?width=360';
const heroNew = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg/500px-Map_of_the_world_as_known_to_the_ancients.jpg';
const indexPath = path.join(root, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');
if (!indexHtml.includes(heroOld)) throw new Error('Hero image source not found; refusing incomplete build');
indexHtml = indexHtml.split(heroOld).join(heroNew);
fs.writeFileSync(indexPath, indexHtml);

// Navegação mobile: menu com estado visível e painel consistente em todas as larguras.
const jsPath = path.join(root, 'assets/site.js');
let js = fs.readFileSync(jsPath, 'utf8');
const closeOld = "button.setAttribute('aria-label','Abrir navegação');";
const closeNew = closeOld + "\n   button.textContent='MENU';";
const toggleOld = "button.setAttribute('aria-label',open?'Fechar navegação':'Abrir navegação');";
const toggleNew = toggleOld + "\n   button.textContent=open?'FECHAR':'MENU';";
if (!js.includes(closeOld) || !js.includes(toggleOld)) throw new Error('Navigation handler not found; refusing incomplete build');
js = js.replace(closeOld, closeNew).replace(toggleOld, toggleNew);
js = js.replace("button.setAttribute('aria-controls',nav.id);", "button.setAttribute('aria-controls',nav.id);\n  button.textContent=nav.classList.contains('open')?'FECHAR':'MENU';");
fs.writeFileSync(jsPath, js);

const cssPath = path.join(root, 'assets/site.css');
fs.appendFileSync(cssPath, `
/* AVANTY mobile navigation hardening */
@media(max-width:850px){
  .header{z-index:50}
  .header-inner{position:relative}
  .header .nav{
    position:absolute;top:100%;left:0;right:0;width:100%;
    display:none;grid-template-columns:1fr;gap:3px;
    max-height:min(72vh,560px);overflow-y:auto;
    padding:10px;background:rgba(11,13,14,.99);
    border:1px solid rgba(197,163,106,.22);border-top:0;
    box-shadow:0 18px 38px rgba(0,0,0,.42);
  }
  .header .nav.open{display:grid}
  .header .nav a{display:flex;align-items:center;min-height:48px;padding:12px 14px}
  .header .menu{min-width:78px;min-height:42px}
}
`);
// Página inicial: remove a fotografia do fundo do hero. Mantém apenas uma composição tipográfica e tonal escura. 
const homeCss = `
/* AVANTY homepage: remove the remaining hero photograph */
body .hero, body .hero-media {
  background-image: linear-gradient(115deg, rgba(12,14,15,.98), rgba(25,20,20,.94) 58%, rgba(12,14,15,.98)) !important;
}
body .hero::before, body .hero::after,
body .hero-media::before, body .hero-media::after {
  background-image: none !important;
}
body .hero img, body .hero-media img { display: none !important; }
`;
fs.appendFileSync(cssPath, homeCss);
// Marca oficial AVANTY: coruja compacta com espada, ao lado do nome no cabeçalho.
fs.copyFileSync(path.resolve('brand/avanty-emblem.svg'), path.join(root, 'assets/avanty-emblem.svg'));
let brandedPages = 0;
function applyOfficialBrand(dir) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) applyOfficialBrand(p);
    else if (ent.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8');
      const before = html;
      html = html.replace(/<span class="brand-mark">[\s\S]*?<\/span><\/span>/g,
        '<span class="brand-mark"><img src="/assets/avanty-emblem.svg" alt="" width="48" height="44"></span>');
      if (html !== before) brandedPages++;
      fs.writeFileSync(p, html);
    }
  }
}
applyOfficialBrand(root);
if (brandedPages === 0) throw new Error('Official AVANTY brand anchor not found');
fs.appendFileSync(cssPath, `
/* Official AVANTY identity: compact owl-and-sword icon | wordmark */
.brand{gap:13px;min-width:220px}
.brand-mark{
  width:62px;height:48px;flex:0 0 62px;
  display:flex;align-items:center;justify-content:flex-start;
  padding-right:12px;border:0;border-right:1px solid rgba(197,163,106,.58);
  transform:none;color:inherit;
}
.brand-mark img{display:block;width:48px;height:44px;object-fit:contain;transform:none}
`);
console.log('OFFICIAL_BRAND_OK=' + brandedPages);
console.log('HERO_CDN_OK=1 NAVIGATION_PATCH_OK=1');
console.log('IMAGES_MAPPED=' + mapped + '/' + (manifest.items || []).length);
NODE
test -f public/index.html
test -f public/assets/site.css
echo 'AVANTY_BUILD_OK'

# Final identity polish: no enclosing frame, only a restrained vertical divider.
cat >> public/assets/site.css <<'CSS'
/* AVANTY — official horizontal signature, unframed */
.header .brand{
  display:flex;align-items:center;gap:14px;min-width:0;
  text-decoration:none;
}
.header .brand-mark{
  position:relative;isolation:isolate;
  width:66px;height:48px;flex:0 0 66px;
  display:flex;align-items:center;justify-content:flex-start;
  padding:0 16px 0 0;margin:0;
  border:0!important;outline:0!important;box-shadow:none!important;
  background:transparent!important;border-radius:0!important;
  transform:none!important;
}
.header .brand-mark::before{content:none!important}
.header .brand-mark::after{
  content:"";position:absolute;right:0;top:8px;bottom:8px;
  width:1px;background:rgba(197,163,106,.62);
}
.header .brand-mark img{
  display:block;width:48px;height:44px;max-width:none;
  object-fit:contain;filter:none;transform:none!important;
}
.header .brand-copy{display:flex;flex-direction:column;gap:4px}
.header .brand-copy strong{
  color:var(--ink);font:600 20px/1 var(--serif);
  letter-spacing:.22em;
}
.header .brand-copy small{
  color:var(--gold);font-size:8px;line-height:1.2;
  letter-spacing:.25em;
}
@media(max-width:850px){
  .header .brand{gap:11px}
  .header .brand-mark{width:57px;height:44px;flex-basis:57px;padding-right:12px}
  .header .brand-mark img{width:43px;height:40px}
  .header .brand-copy strong{font-size:18px;letter-spacing:.18em}
}
@media(max-width:420px){
  .header-inner{gap:10px}
  .header .brand-copy small{font-size:7px;letter-spacing:.16em}
  .header .brand-mark{width:51px;flex-basis:51px}
  .header .brand-mark img{width:39px}
  .header .menu{padding:8px 10px;min-width:70px}
}
/* Remove the obsolete empty image plate from the homepage hero. */
.hero .av-home-plate{display:none!important}
CSS

# Cache-bust the shared stylesheet on every generated page so the brand correction is visible.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = 'public';
let pages = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8');
      html = html.replace(/href=(["'])\/assets\/site\.css(?:\?[^"']*)?\1/g,
        'href="/assets/site.css?v=avanty-brand-20261215-2"');
      fs.writeFileSync(p, html);
      pages++;
    }
  }
}
walk(root);
if (!pages) throw new Error('No HTML pages found for stylesheet cache bust');
console.log('CSS_CACHE_BUST_PAGES=' + pages);
NODE
cat >> public/assets/site.css <<'CSS'
/* Hard reset of the former rotated square brand container */
.header a.brand .brand-mark,
.header a.brand .brand-mark:hover,
.header a.brand .brand-mark:focus{
  all:unset!important;
  position:relative!important;
  box-sizing:border-box!important;
  width:66px!important;height:48px!important;flex:0 0 66px!important;
  display:flex!important;align-items:center!important;justify-content:flex-start!important;
  padding:0 16px 0 0!important;margin:0!important;
  border:0!important;outline:0!important;box-shadow:none!important;
  background:transparent!important;border-radius:0!important;
  transform:none!important;rotate:none!important;filter:none!important;
}
.header a.brand .brand-mark::before{content:none!important;display:none!important}
.header a.brand .brand-mark::after{
  content:""!important;display:block!important;
  position:absolute!important;right:0!important;top:8px!important;bottom:8px!important;
  width:1px!important;height:auto!important;
  background:rgba(197,163,106,.62)!important;
  border:0!important;transform:none!important;
}
.header a.brand .brand-mark img{
  display:block!important;width:48px!important;height:44px!important;
  max-width:none!important;max-height:none!important;object-fit:contain!important;
  border:0!important;border-radius:0!important;box-shadow:none!important;
  background:transparent!important;transform:none!important;filter:none!important;
}
.header a.brand .brand-copy{margin:0!important;padding:0!important}
@media(max-width:850px){
  .header a.brand .brand-mark{width:57px!important;height:44px!important;flex-basis:57px!important;padding-right:12px!important}
  .header a.brand .brand-mark img{width:43px!important;height:40px!important}
}
@media(max-width:420px){
  .header a.brand .brand-mark{width:51px!important;flex-basis:51px!important}
  .header a.brand .brand-mark img{width:39px!important}
}
CSS


# AVANTY art-direction pass: editorial wordmark, bespoke vector icons and restrained layout.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = 'public';
const icons = [
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 27h20M9 24h14M11 24V10m5 14V10m5 14V10M8 10h16L16 4 8 10Z"/></svg>',
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5v21M8 9h16M7 9l-4 9h8L7 9Zm18 0-4 9h8l-4-9ZM10 27h12"/></svg>',
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 27V17h6v10M13 27V10h6v17M21 27V5h6v22M4 27h24"/></svg>',
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 27h24M6 11h20M8 11V8l8-4 8 4v3M9 13v11m7-11v11m7-11v11M6 27v-3h20v3"/></svg>',
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 5h16v22H8zM12 11l2 2 4-4M12 19h9M12 23h9"/></svg>',
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c4 4 6 8 6 12s-2 8-6 12c-4-4-6-8-6-12s2-8 6-12Z"/></svg>',
'<svg class="field-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="m16 3 4 4-1 5 4 4-2 4-5 2-2 7-4-3-1-6-5-3 3-5-1-5 5-1 5-3Z"/></svg>'
];
let changed = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8');
      const before = html;
      html = html.replace(/\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?/gu, '').replace(/↗/g, '');
      html = html.replace('</head>', '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Marcellus&display=swap" rel="stylesheet"></head>');
      if (p === path.join(root, 'index.html')) {
        const gridStart = html.indexOf('<div class="grid">');
        if (gridStart < 0) throw new Error('Homepage field grid not found');
        let tail = html.slice(gridStart);
        let n = 0;
        tail = tail.replace(/(<article class="card"><span class="num">(?:0[1-7])<\/span>)/g, match => {
          if (n >= icons.length) return match;
          return match + icons[n++];
        });
        if (n !== 7) throw new Error('Expected seven homepage field cards; found ' + n);
        html = html.slice(0, gridStart) + tail;
      }
      if (html !== before) { fs.writeFileSync(p, html); changed++; }
    }
  }
}
walk(root);
console.log('EDITORIAL_HTML_UPDATED=' + changed);
NODE
cat >> public/assets/site.css <<'CSS'

/* AVANTY — editorial design system / art direction 2026 */
:root{--bg:#101112;--panel:#151617;--ink:#eee9df;--muted:#aaa39a;--gold:#b89a70;--gold2:#806747;--wine:#35131d;--wine-hi:#4a1b29;--line:rgba(190,169,139,.19);--serif:'Newsreader',Georgia,serif;--sans:'DM Sans',Arial,sans-serif;--max:1240px}
html{scroll-behavior:smooth;scroll-padding-top:92px}
body{background:#101112!important;background-image:none!important;color:var(--ink);font-family:var(--sans);font-size:14px;line-height:1.72;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
::selection{background:#56303a;color:#fff}
.topline{height:2px;background:linear-gradient(90deg,#291018 0%,#6a3945 48%,#b89a70 100%)}
.header{background:rgba(16,17,18,.97);border-bottom:1px solid rgba(190,169,139,.16);backdrop-filter:none}
.header-inner{min-height:82px;gap:clamp(20px,3vw,42px)}
.header .brand{min-width:230px;gap:15px;flex-shrink:0}
.header .brand-mark{width:67px!important;height:49px!important;flex:0 0 67px!important;padding:0 16px 0 0!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;transform:none!important}
.header .brand-mark::before{display:none!important;content:none!important}
.header .brand-mark::after{content:""!important;position:absolute;right:0;top:8px;bottom:8px;width:1px;height:auto;background:rgba(184,154,112,.62)}
.header .brand-mark img{width:49px!important;height:45px!important;object-fit:contain;filter:brightness(0) invert(1);opacity:.96}
.header .brand-copy{display:flex;flex-direction:column;gap:3px}
.header .brand-copy strong{display:block;font-family:'Marcellus',Georgia,serif!important;font-size:23px!important;font-weight:400!important;line-height:1!important;letter-spacing:.19em!important;color:#f0ece4!important}
.header .brand-copy small{color:#b89a70!important;font-size:7px!important;line-height:1.3;letter-spacing:.24em!important}
.nav{gap:10px}
.nav a{padding:10px 8px;color:#b6b0a6;font-size:9px;letter-spacing:.15em;border-bottom:1px solid transparent;transition:color .18s ease,border-color .18s ease}
.nav a:hover,.nav a.active{color:#e4d0ad;border-color:#9d805b}
.nav-icon{display:inline-flex;align-items:center;justify-content:center}
.nav-icon svg{width:15px;height:15px;stroke:currentColor;stroke-width:1.25;fill:none}
.menu{border:1px solid rgba(190,169,139,.3);background:transparent;color:var(--ink);font-size:9px;letter-spacing:.16em;transition:border-color .18s ease,background .18s ease}
.menu:hover{border-color:var(--gold);background:rgba(53,19,29,.35)}
.hero{min-height:560px;display:flex;align-items:center;background:#111314!important;border-bottom:1px solid var(--line);overflow:hidden}
.hero:before,.hero:after{display:none!important;content:none!important}
.hero-content{width:min(1240px,90%);max-width:850px;padding:112px 0 118px}
.ornament{align-items:center;gap:14px;color:#b89a70;font-size:9px;letter-spacing:.19em}
.ornament:after{width:42px;background:#765b3e}
.hero h1{max-width:820px;margin:26px 0 22px;font:400 clamp(48px,6.6vw,82px)/.99 var(--serif);letter-spacing:-.035em}
.hero h1 em{color:#c1a47e;font-style:italic}
.hero p{max-width:620px;color:#b9b3aa;font-size:14px;line-height:1.9}
.actions{gap:18px;margin-top:34px}
.btn{min-height:46px;padding:13px 18px;border-radius:0!important;font-size:9px;letter-spacing:.14em;transition:background .18s ease,color .18s ease,border-color .18s ease}
.btn:hover{transform:none}
.btn.primary{background:#b89a70;border-color:#b89a70;color:#171514}
.btn.primary:hover{background:#d0b58d;border-color:#d0b58d}
.btn.ghost{border-color:rgba(184,154,112,.55);color:#d1b994;background:transparent}
.btn.ghost:hover{background:rgba(53,19,29,.45);color:#f1e9dc}
.section{padding:86px 0;border-bottom:1px solid rgba(190,169,139,.12)}
.section-head{align-items:end;margin-bottom:34px;gap:40px}
.eyebrow{color:#b89a70;font-size:9px;letter-spacing:.2em}
.section h2{font:400 clamp(36px,4.5vw,56px)/1.06 var(--serif);letter-spacing:-.025em;margin:14px 0 0}
.section h2 em{color:#c1a47e}
.section-head p{max-width:430px;margin:0;color:#a9a39a;font-size:13px;line-height:1.85}
main > .section:nth-of-type(2) .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 54px;border-top:1px solid rgba(190,169,139,.19)}
main > .section:nth-of-type(2) .card{min-height:0;padding:25px 4px 23px 0;display:grid;grid-template-columns:34px 1fr 34px;grid-template-rows:auto auto auto;column-gap:14px;align-items:start;background:transparent!important;border:0!important;border-bottom:1px solid rgba(190,169,139,.16)!important;border-radius:0!important;box-shadow:none!important;transition:padding-left .2s ease,border-color .2s ease}
main > .section:nth-of-type(2) .card:before{display:none!important}
main > .section:nth-of-type(2) .card:hover{transform:none!important;padding-left:8px;border-bottom-color:rgba(184,154,112,.58)!important}
main > .section:nth-of-type(2) .card .num{grid-column:1;grid-row:1/4;padding-top:3px;color:#a98b65;font:400 14px/1.2 var(--serif)}
main > .section:nth-of-type(2) .card .field-icon{grid-column:3;grid-row:1/3;width:26px;height:26px;margin:2px 2px 0 auto;fill:none;stroke:#b89a70;stroke-width:1.15;stroke-linecap:round;stroke-linejoin:round;opacity:.88}
main > .section:nth-of-type(2) .card h3{grid-column:2;grid-row:1;margin:0 0 7px;font:500 24px/1.12 var(--serif);color:#e9e2d8}
main > .section:nth-of-type(2) .card p{grid-column:2/4;grid-row:2;max-width:440px;margin:0;color:#a9a39a;font-size:12px;line-height:1.75}
main > .section:nth-of-type(2) .card .more{grid-column:2;grid-row:3;margin-top:12px;color:#c2a47d;font-size:8px;letter-spacing:.15em;text-transform:uppercase}
.more:after{content:"";display:inline-block;width:6px;height:6px;margin:0 0 1px 9px;border-top:1px solid currentColor;border-right:1px solid currentColor;transform:rotate(45deg);transition:transform .18s ease}
.more:hover:after{transform:translate(3px,0) rotate(45deg)}
main > .section:not(:nth-of-type(2)) .grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:28px}
main > .section:not(:nth-of-type(2)) .card{min-height:180px;padding:22px 0 20px;background:transparent!important;border:0!important;border-top:1px solid rgba(190,169,139,.35)!important;border-radius:0!important;box-shadow:none!important;transition:border-color .2s ease}
main > .section:not(:nth-of-type(2)) .card:before{top:-1px;left:0;width:34px;height:2px;background:#a9875d}
main > .section:not(:nth-of-type(2)) .card:hover{transform:none!important;border-top-color:#c1a47e!important}
main > .section:not(:nth-of-type(2)) .card .num{color:#a98b65;font:400 13px var(--serif)}
main > .section:not(:nth-of-type(2)) .card h3{font:500 23px/1.12 var(--serif);margin:16px 0 8px;color:#e9e2d8}
main > .section:not(:nth-of-type(2)) .card p{color:#a9a39a;font-size:12px;line-height:1.8}
.callout{margin-top:34px;padding:18px 22px;border-left:2px solid #9c7955;background:rgba(53,19,29,.18);color:#c1b9ad;font-size:12px;line-height:1.8}
.av-archive-section{padding:72px 0 82px;background:#131415!important;border-top:1px solid rgba(190,169,139,.13)}
.av-archive-head{margin-bottom:30px}
.av-archive-head h2{font:400 clamp(32px,4vw,48px)/1.08 var(--serif)}
.av-archive-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}
.av-archive-figure{padding:0!important;background:transparent!important;border:0!important;transition:none!important}
.av-archive-figure:hover{transform:none!important}
.av-archive-figure .av-image-trigger{aspect-ratio:16/10;border:0!important;padding:0!important;background:#171819;clip-path:none}
.av-archive-figure .av-image-trigger:before,.av-archive-figure .av-image-trigger:after{display:none!important}
.av-archive-figure .av-image-trigger img{filter:grayscale(.12) saturate(.78) contrast(1.04);transition:filter .35s ease}
.av-archive-figure:hover .av-image-trigger img{transform:none;filter:grayscale(0) saturate(.92)}
.av-archive-figure figcaption{padding:13px 0 0}
.av-archive-figure figcaption span{font:500 19px/1.2 var(--serif)}
.av-archive-figure figcaption small{font-size:9px}
.page-head{padding:82px 0 58px;background:#131516!important;border-bottom:1px solid var(--line)}
.page-head h1{font:400 clamp(44px,6vw,72px)/1.02 var(--serif);letter-spacing:-.03em}
.page-head p{max-width:680px;color:#b4ada3;line-height:1.85}
.article,.panel,.tool-card,.path-card,.compare-panel{border-radius:0!important;box-shadow:none!important}
.article{background:#141617!important;border:0!important;border-top:1px solid rgba(190,169,139,.24)!important;padding:24px 0!important}
.article h2,.article h3{font:500 27px/1.12 var(--serif)}
.article p,.article li{color:#b9b2a8}
.footer{background:#0d0e0f!important;border-top:1px solid rgba(190,169,139,.16)}
a{text-underline-offset:4px}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid #b89a70!important;outline-offset:3px}
button,.btn,.card,.av-image-trigger{-webkit-tap-highlight-color:transparent}
@media(max-width:900px){.header-inner{min-height:72px;gap:14px}.header .brand{min-width:0}.header .brand-copy strong{font-size:21px!important}.nav{gap:2px}.nav a{padding:10px 7px;font-size:8px}main > .section:nth-of-type(2) .grid{gap:0 30px}}
@media(max-width:760px){.hero{min-height:500px}.hero-content{padding:88px 0 92px}.section{padding:64px 0}.section-head{display:block}.section-head p{margin-top:18px}main > .section:nth-of-type(2) .grid{grid-template-columns:1fr}main > .section:not(:nth-of-type(2)) .grid{grid-template-columns:1fr;gap:0}main > .section:not(:nth-of-type(2)) .card{min-height:0;padding:20px 0}.av-archive-grid{grid-template-columns:1fr;gap:24px}}
@media(max-width:850px){.header .brand{gap:11px}.header .brand-mark{width:58px!important;height:44px!important;flex-basis:58px!important;padding-right:12px!important}.header .brand-mark img{width:44px!important;height:40px!important}.header .brand-copy strong{font-size:19px!important}.header .brand-copy small{font-size:7px!important}.header .menu{margin-left:auto;min-width:74px;min-height:42px}.header .nav{display:none;grid-template-columns:1fr}.header .nav.open{display:grid}}
@media(max-width:420px){.hero h1{font-size:clamp(43px,12vw,54px);line-height:1.01}.hero p{font-size:13px}.actions{gap:10px}.btn{padding:12px 13px;font-size:8px}.header .brand-mark{width:52px!important;flex-basis:52px!important}.header .brand-mark img{width:39px!important}.header .brand-copy strong{font-size:17px!important;letter-spacing:.15em!important}.header .brand-copy small{letter-spacing:.14em!important}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}}
CSS


# Replace the temporary AV monogram on the Institution page with the official owl-and-sword emblem.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const p = path.join('public', 'sobre', 'index.html');
if (!fs.existsSync(p)) throw new Error('Institution page not found');
let html = fs.readFileSync(p, 'utf8');
const old = '<div class="institution-mark"><span>AV</span><i></i><small>INDEPENDÊNCIA · RIGOR · CONTEXTO</small></div>';
const replacement = '<div class="institution-mark"><img class="institution-emblem" src="/assets/avanty-emblem.svg" alt="Símbolo oficial da AVANTY: coruja e espada" width="76" height="76"><i></i><small>INDEPENDÊNCIA · RIGOR · CONTEXTO</small></div>';
if (!html.includes(old)) throw new Error('AV monogram not found on Institution page; refusing blind replacement');
html = html.replace(old, replacement);
html = html.replace(/href=("|')\/assets\/site\.css(?:\?[^"']*)?\1/, 'href="/assets/site.css?v=avanty-institution-emblem-20261215-3"');
fs.writeFileSync(p, html);
const css = path.join('public','assets','site.css');
fs.appendFileSync(css, [
'',
'/* Institution signature: use the official AVANTY emblem, never the AV monogram. */',
'.institution-mark{gap:20px}',
'.institution-mark .institution-emblem{display:block;width:76px;height:76px;flex:0 0 76px;object-fit:contain;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}',
'.institution-mark i{width:54px;background:rgba(184,154,112,.62)}',
'.institution-mark small{color:#b7a58c;letter-spacing:.17em}',
'@media(max-width:600px){.institution-mark{gap:14px;flex-wrap:wrap}.institution-mark .institution-emblem{width:64px;height:64px;flex-basis:64px}.institution-mark i{width:36px}}',
''
].join('\n'));
console.log('INSTITUTION_OFFICIAL_EMBLEM_OK=1');
NODE


# AVANTY Academy — publish the editorial learning experience without replacing the existing site.
mkdir -p public/academia
cp -R academy/. public/academia/

# Rebuild the Academy book-cover asset from the verified source payload.
node <<'NODE'
const fs=require('fs'),crypto=require('crypto');
const encoded=[1,2,3,4,5].map(n=>fs.readFileSync('.cover-source/part-'+String(n).padStart(2,'0')+'.b64','utf8').trim()).join('');
const image=Buffer.from(encoded,'base64');
const sha=crypto.createHash('sha1').update(image).digest('hex');
if(image.length!==10287 || sha!=='9415de6ba3ecda0c3a998d7acced433f53a6da03') throw new Error('Academy cover integrity check failed: '+image.length+' bytes / '+sha);
if(image[0]!==0xff || image[1]!==0xd8 || image[image.length-2]!==0xff || image[image.length-1]!==0xd9) throw new Error('Academy cover is not a complete JPEG');
fs.mkdirSync('public/academia/assets',{recursive:true});
fs.writeFileSync('public/academia/assets/ebook-cover-original.jpg',image);
console.log('AVANTY_ACADEMY_COVER=OK '+image.length+' bytes '+sha);
NODE

# Render the authored Markdown study guides as accessible, browser-readable pages.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public/academia');
const guides = [
  {slug:'matrizes-do-pensamento-humano',title:'Matrizes do Pensamento Humano',course:'pensamento',label:'FORMAÇÃO I · PENSAMENTO'},
  {slug:'ordem-mundial',title:'Ordem Mundial',course:'mundo',label:'FORMAÇÃO II · MUNDO'},
  {slug:'estado-poder-e-estrategia',title:'Estado, Poder e Estratégia',course:'poder',label:'FORMAÇÃO III · PODER'}
];
const escape = value => value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
function inline(value) {
  return escape(value)
    .replace(/\`([^\`]+)\`/g,'<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g,'<em>$1</em>');
}
function render(markdown) {
  const out=[]; let paragraph=[]; let list=false;
  const flush=()=>{if(paragraph.length){out.push('<p>'+inline(paragraph.join(' '))+'</p>');paragraph=[];}};
  const closeList=()=>{if(list){out.push('</ul>');list=false;}};
  for(const raw of markdown.split(/\r?\n/)){
    const line=raw.trim();
    if(!line){flush();closeList();continue;}
    let m;
    if((m=line.match(/^###\s+(.+)$/))){flush();closeList();out.push('<h3>'+inline(m[1])+'</h3>');}
    else if((m=line.match(/^##\s+(.+)$/))){flush();closeList();out.push('<h2>'+inline(m[1])+'</h2>');}
    else if((m=line.match(/^#\s+(.+)$/))){flush();closeList();out.push('<h1>'+inline(m[1])+'</h1>');}
    else if(line==='---'){flush();closeList();out.push('<hr>');}
    else if(line.startsWith('> ')){flush();closeList();out.push('<blockquote>'+inline(line.slice(2))+'</blockquote>');}
    else if(line.startsWith('- ')){flush();if(!list){out.push('<ul>');list=true;}out.push('<li>'+inline(line.slice(2))+'</li>');}
    else {closeList();paragraph.push(line);}
  }
  flush();closeList();return out.join('\n');
}
for(const guide of guides){
  const source=path.join(root,'materiais',guide.slug+'.md');
  if(!fs.existsSync(source)) throw new Error('Missing Academy guide: '+guide.slug);
  const body=render(fs.readFileSync(source,'utf8'));
  const html='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101112"><meta name="description" content="Caderno didático de '+escape(guide.title)+' — AVANTY Academy."><title>'+escape(guide.title)+' — Caderno didático · AVANTY Academy</title><link rel="stylesheet" href="/academia/academy.css"><style>.guide-reader{max-width:920px;margin:0 auto;padding:56px 24px 110px}.guide-reader h1{font:clamp(38px,6vw,68px)/1.08 Georgia,serif;max-width:780px;margin:22px 0}.guide-reader h2{font:clamp(25px,3vw,36px)/1.2 Georgia,serif;color:#d8c4a5;margin:48px 0 16px}.guide-reader h3{font:22px Georgia,serif;color:#eee9df;margin:32px 0 10px}.guide-reader p,.guide-reader li{color:#c9c1b6;line-height:1.9}.guide-reader ul{padding-left:22px}.guide-reader blockquote{border-left:2px solid #b99a70;padding:4px 20px;color:#d5c5ae}.guide-reader hr{border:0;border-top:1px solid rgba(190,169,139,.2);margin:36px 0}.guide-reader code{color:#e4c99f}.guide-reader .guide-meta{font-size:10px;letter-spacing:.18em;color:#b99a70}.guide-reader .guide-actions{display:flex;gap:18px;flex-wrap:wrap;margin:28px 0 40px}.guide-reader .guide-actions a{font-size:11px;letter-spacing:.12em;color:#d6b98f}.guide-reader .guide-body{border-top:1px solid rgba(190,169,139,.2);padding-top:25px}.guide-reader .guide-body>h1:first-child{display:none}@media(max-width:600px){.guide-reader{padding:38px 20px 76px}.guide-reader h2{margin-top:36px}}</style></head><body class="academy"><header class="academy-header"><a class="wordmark" href="/academia/"><img src="/assets/avanty-emblem.svg" alt="" width="48" height="44"><span><strong>AVANTY</strong><small>ACADEMY</small></span></a><a class="back-link" href="/academia/formacoes/'+guide.course+'/">VOLTAR À FORMAÇÃO</a></header><main class="guide-reader"><p class="guide-meta">AVANTY ACADEMY · '+guide.label+'</p><h1>'+escape(guide.title)+'</h1><p class="course-lead">Caderno didático integral · dez unidades de estudo</p><div class="guide-actions"><a href="/academia/materiais/'+guide.slug+'.md" download>BAIXAR VERSÃO MARKDOWN ↓</a><a href="/academia/formacoes/'+guide.course+'/">VOLTAR À EMENTA ↗</a></div><article class="guide-body">'+body+'</article></main><footer class="academy-footer"><a class="wordmark" href="/academia/"><strong>AVANTY ACADEMY</strong></a><p>PENSAMENTO · MUNDO · PODER</p><a href="/">VOLTAR À AVANTY ↗</a></footer></body></html>';
  const out=path.join(root,'materiais',guide.slug,'index.html');
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);
}
console.log('ACADEMIA_BROWSER_READERS=3/3');
NODE

# Use the existing AVANTY navigation category. The original payload already contains
# /academia/ (data-nav="academy"); never add a second Academy/Academia entry.
node <<'NODE'
const fs = require('fs');
const home = fs.readFileSync('public/index.html','utf8');
const matches = home.match(/data-nav="academy"/g) || [];
if (matches.length !== 1) throw new Error('Expected exactly one original Academia navigation entry; found ' + matches.length);
if (!home.includes('href="/academia/" data-nav="academy"')) throw new Error('Original Academia navigation does not target /academia/');
if (home.includes('class="academy-entry"')) throw new Error('Duplicate Academy navigation entry detected');
console.log('ORIGINAL_ACADEMIA_NAVIGATION=1/1');
NODE

test -f public/academia/index.html
test -f public/academia/academy.css
test -f public/academia/formacoes/pensamento/index.html
test -f public/academia/formacoes/mundo/index.html
test -f public/academia/formacoes/poder/index.html
echo 'AVANTY_ACADEMY_BUILD_OK'

# Publish the Academy under the original site's existing /academia/ category.
# Normalize all internal links and assets to that canonical route.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public/academia');
if (!fs.existsSync(root)) throw new Error('Original Academia destination is missing');
let changed = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(file);
    else if (/\.(html|css|js|md|json)$/i.test(ent.name)) {
      const before = fs.readFileSync(file,'utf8');
      const after = before.split('/academy/').join('/academia/');
      if (after !== before) { fs.writeFileSync(file,after); changed++; }
    }
  }
}
walk(root);
console.log('ACADEMIA_CANONICAL_ROUTE_FILES=' + changed);
NODE

# Keep the former /academy/ URL as a lightweight compatibility redirect only.
mkdir -p public/academy
cat > public/academy/index.html <<'HTML'
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/academia/"><link rel="canonical" href="/academia/"><title>Academia — AVANTY</title></head><body><p>Esta área foi integrada à <a href="/academia/">Academia oficial da AVANTY</a>.</p><script>location.replace('/academia/')</script></body></html>
HTML

# Force a fresh Academy stylesheet and script after each release. This prevents stale
# browser/CDN assets from masking the published Academy changes on mobile and desktop.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public/academia');
if (!fs.existsSync(root)) throw new Error('Published Academy directory is missing');
let updated = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(file); continue; }
    if (!entry.name.endsWith('.html')) continue;
    let html = fs.readFileSync(file, 'utf8');
    const before = html;
    html = html.split('href="/academia/academy.css"').join('href="/academia/academy.css?v=20261215-avanty-academy-fix2"');
    html = html.split('src="/academia/academy.js"').join('src="/academia/academy.js?v=20261215-avanty-academy-fix2"');
    if (html !== before) { fs.writeFileSync(file, html); updated++; }
  }
}
walk(root);
if (updated < 5) throw new Error('Academy cache-busting did not cover all main pages and readers: ' + updated);
console.log('ACADEMIA_ASSET_CACHE_BUST=OK PAGES=' + updated);
NODE

# Academy route, navigation, asset and curriculum smoke tests.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const routes = [
  '/academia/',
  '/academia/formacoes/pensamento/',
  '/academia/formacoes/mundo/',
  '/academia/formacoes/poder/',
  '/academia/materiais/matrizes-do-pensamento-humano/',
  '/academia/materiais/ordem-mundial/',
  '/academia/materiais/estado-poder-e-estrategia/'
];
function resolvePublicRoute(route) {
  const clean = decodeURIComponent(route.split('?')[0].split('#')[0]);
  let target = path.join(root, clean.replace(/^\/+/, ''));
  if (clean.endsWith('/')) target = path.join(target, 'index.html');
  else if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
  return target;
}
for (const route of routes) {
  const file = resolvePublicRoute(route);
  if (!fs.existsSync(file)) throw new Error('Missing published route: ' + route + ' -> ' + file);
}
const academyPages = [
  'academia/index.html',
  'academia/formacoes/pensamento/index.html',
  'academia/formacoes/mundo/index.html',
  'academia/formacoes/poder/index.html'
];
for (const rel of academyPages) {
  const file = path.join(root, rel);
  const html = fs.readFileSync(file, 'utf8');
  if (!/<html\b[^>]*lang="pt-BR"/i.test(html)) throw new Error('Missing pt-BR document language: ' + rel);
  if (!/<meta\s+name="viewport"/i.test(html)) throw new Error('Missing viewport: ' + rel);
  if (!html.includes('/assets/site.css') && !html.includes('/academia/academy.css')) throw new Error('Missing stylesheet: ' + rel);
  const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]));
  for (const match of html.matchAll(/\bhref=["'](#[^"']+)["']/g)) {
    const id = decodeURIComponent(match[1].slice(1));
    if (!ids.has(id)) throw new Error('Broken in-page anchor #' + id + ' in ' + rel);
  }
  for (const match of html.matchAll(/\b(?:href|src)=["'](\/[^"'#?]*)(?:[?#][^"']*)?["']/g)) {
    const route = match[1];
    if (/^\/\//.test(route)) continue;
    const target = resolvePublicRoute(route);
    if (!fs.existsSync(target)) throw new Error('Broken local reference ' + route + ' in ' + rel);
  }
}
for (const slug of ['pensamento','mundo','poder']) {
  const rel = 'academia/formacoes/' + slug + '/index.html';
  const html = fs.readFileSync(path.join(root, rel), 'utf8');
  const lessons = (html.match(/class="lesson"/g) || []).length;
  if (lessons !== 10) throw new Error('Expected 10 lessons in ' + slug + ', found ' + lessons);
}
const home = fs.readFileSync(path.join(root,'index.html'),'utf8');
if ((home.match(/data-nav="academy"/g) || []).length !== 1 || !home.includes('href="/academia/" data-nav="academy"')) throw new Error('Original Academia navigation is missing or duplicated');
if (!fs.existsSync(path.join(root,'assets/avanty-emblem.svg'))) throw new Error('Official AVANTY emblem missing from output');
for (const rel of [
  'academia/materiais/matrizes-do-pensamento-humano.md',
  'academia/materiais/ordem-mundial.md',
  'academia/materiais/estado-poder-e-estrategia.md',
  'academia/publicacao/a-politica-como-eixo-fundante.md',
  'academia/publicacao/index.html'
]) {
  if (!fs.existsSync(path.join(root, rel))) throw new Error('Missing published learning material: ' + rel);
}
for (const [rel, href] of [
  ['academia/formacoes/pensamento/index.html','/academia/materiais/matrizes-do-pensamento-humano/'],
  ['academia/formacoes/mundo/index.html','/academia/materiais/ordem-mundial/'],
  ['academia/formacoes/poder/index.html','/academia/materiais/estado-poder-e-estrategia/'],
  ['academia/formacoes/poder/index.html','/academia/materiais/estado-poder-e-estrategia/']
]) {
  if (!fs.readFileSync(path.join(root,rel),'utf8').includes(href)) throw new Error('Missing material link ' + href + ' in ' + rel);
}
for (const slug of ['matrizes-do-pensamento-humano','ordem-mundial','estado-poder-e-estrategia']) {
  const reader = path.join(root,'academia/materiais',slug,'index.html');
  if (!fs.existsSync(reader)) throw new Error('Missing browser-readable study guide: ' + slug);
  const html = fs.readFileSync(reader,'utf8');
  if (!html.includes('<article class="guide-body">') || !html.includes('Caderno didático integral')) throw new Error('Incomplete study guide reader: ' + slug);
}
console.log('ACADEMIA_BROWSER_READERS=3/3');
console.log('ACADEMIA_LEARNING_MATERIALS=4/4');
console.log('ACADEMIA_ROUTE_SMOKE_TESTS=4/4');
console.log('ACADEMIA_LOCAL_ASSETS_AND_ANCHORS=OK');
console.log('ACADEMIA_CURRICULUM_TESTS=30/30');
console.log('ORIGINAL_ACADEMIA_NAVIGATION=OK');
NODE

# AVANTY ACADEMY — single integrated hub inside the original institutional site.
# Keep the original AVANTY global header, navigation, typography, footer and assets.
# Academy is one category and one hub: one unified announcement for the course + ebook.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = 'public/academia';
const page = path.join(root, 'index.html');
if (!fs.existsSync(page)) throw new Error('Academia source page missing');
const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#101112">
<meta name="description" content="AVANTY Academy — uma formação intelectual e uma publicação autoral reunidas em uma única experiência.">
<title>Academia — AVANTY</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=avanty-brand-20261215-2">
<style>
.academy-hub{background:#101112;color:#eee9df;min-height:68vh}
.academy-hub .hub-hero{padding:88px 0 58px;border-bottom:1px solid rgba(190,169,139,.16)}
.academy-hub .eyebrow{color:#b89a70;font-size:9px;letter-spacing:.2em}
.academy-hub h1{font:400 clamp(44px,6vw,72px)/1.02 Newsreader,Georgia,serif;letter-spacing:-.03em;margin:18px 0}
.academy-hub h1 em{color:#c1a47e}
.academy-hub .intro{max-width:650px;color:#b9b3aa;line-height:1.9;font-size:14px}
.academy-hub .hub-wrap{width:min(1120px,90%);margin:0 auto}
.academy-hub .offer{margin:0 auto;padding:54px 0 76px}
.academy-hub .offer-card{position:relative;display:grid;grid-template-columns:1.1fr .9fr;gap:0;border:1px solid rgba(184,154,112,.42);background:linear-gradient(135deg,#171819 0%,#191516 55%,#211519 100%);box-shadow:0 24px 70px rgba(0,0,0,.24)}
.academy-hub .offer-main{padding:clamp(28px,5vw,58px);border-right:1px solid rgba(190,169,139,.18)}
.academy-hub .offer-side{padding:clamp(28px,4vw,48px);display:flex;flex-direction:column;justify-content:center}
.academy-hub .offer-label{color:#c4a77e;font-size:9px;letter-spacing:.19em}
.academy-hub .offer h2{font:400 clamp(32px,4vw,48px)/1.08 Newsreader,Georgia,serif;margin:18px 0 16px}
.academy-hub .offer h2 em{color:#c1a47e}
.academy-hub .offer p{color:#b9b2a8;font-size:13px;line-height:1.85}
.academy-hub .offer h3{font:400 25px/1.15 Newsreader,Georgia,serif;color:#eee9df;margin:0 0 10px}
.academy-hub .offer .divider{height:1px;background:rgba(190,169,139,.2);margin:25px 0}
.academy-hub .tracks{display:grid;gap:12px;margin-top:24px}
.academy-hub .track{display:flex;gap:13px;align-items:baseline;color:#d8d0c4;font-size:12px}
.academy-hub .track b{color:#b89a70;font:400 13px Newsreader,Georgia,serif}
.academy-hub .book-title{font:italic 28px/1.15 Newsreader,Georgia,serif;color:#d9c29e;margin:10px 0}
.academy-hub .single-cta{display:inline-flex;align-items:center;justify-content:center;align-self:flex-start;margin-top:28px;padding:14px 20px;min-height:46px;background:#b89a70;color:#171514;text-decoration:none;font-size:9px;font-weight:700;letter-spacing:.14em}
.academy-hub .single-cta:hover{background:#d0b58d}
.academy-hub .fineprint{margin-top:22px;color:#8f8981;font-size:10px;line-height:1.7}
@media(max-width:760px){.academy-hub .hub-hero{padding:64px 0 42px}.academy-hub .offer{padding:32px 0 54px}.academy-hub .offer-card{grid-template-columns:1fr}.academy-hub .offer-main{border-right:0;border-bottom:1px solid rgba(190,169,139,.18)}}
</style>
</head>
<body>
<div class="topline"></div>
<header class="header"><div class="header-inner">
<a class="brand" href="/"><span class="brand-mark"><img src="/assets/avanty-emblem.svg" alt="" width="48" height="44"></span><span class="brand-copy"><strong>AVANTY</strong><small>IDEIAS EM PERSPECTIVA</small></span></a>
<button class="menu" type="button" aria-label="Abrir navegação" aria-expanded="false" aria-controls="primary-nav">MENU</button>
<nav class="nav" id="primary-nav" aria-label="Navegação principal">
<a href="/" data-nav="home"><span>Início</span></a><a href="/biblioteca/" data-nav="library"><span>Biblioteca</span></a><a href="/academia/" data-nav="academy" class="active" aria-current="page"><span>Academia</span></a><a href="/laboratorio/" data-nav="lab"><span>Laboratório</span></a><a href="/sobre/" data-nav="institution"><span>Instituição</span></a>
</nav></div></header>
<main class="academy-hub">
<section class="hub-hero"><div class="hub-wrap">
<p class="eyebrow">FORMAÇÃO E PUBLICAÇÃO · AVANTY</p>
<h1>AVANTY <em>Academia.</em></h1>
<p class="intro">Um espaço de formação intelectual para compreender as ideias, interpretar as transformações do mundo e investigar as estruturas do poder. Curso e e-book reunidos em uma única proposta.</p>
</div></section>
<section class="offer" id="oferta"><div class="hub-wrap">
<article class="offer-card" aria-label="Anúncio integrado do curso e do e-book AVANTY Academy">
<div class="offer-main">
<p class="offer-label">PROGRAMA DE FORMAÇÃO · CURSO</p>
<h2>Três perspectivas.<br><em>Uma formação integrada.</em></h2>
<p>Uma jornada de estudo organizada em três eixos complementares, do desenvolvimento das ideias à leitura da ordem internacional e das instituições.</p>
<div class="tracks">
<div class="track"><b>I.</b><span><strong>Matrizes do Pensamento Humano</strong> — filosofia, história das ideias e pensamento político.</span></div>
<div class="track"><b>II.</b><span><strong>Ordem Mundial</strong> — geopolítica, relações internacionais e economia global.</span></div>
<div class="track"><b>III.</b><span><strong>Estado, Poder e Estratégia</strong> — instituições, governança e decisão.</span></div>
</div>
</div>
<div class="offer-side">
<p class="offer-label">PUBLICAÇÃO AUTORAL · E-BOOK</p>
<h3>O conhecimento continua na leitura.</h3>
<div class="book-title">A Política como Eixo Fundante</div>
<p>Uma investigação sobre poder, sociedade, Estado e civilização, concebida como leitura complementar à formação.</p>
<div class="divider"></div>
<p><strong>Curso + e-book.</strong> Uma única proposta para estudar, aprofundar e construir repertório intelectual com contexto, rigor e continuidade.</p>
<a class="single-cta" href="#oferta">CONHECER A PROPOSTA INTEGRADA</a>
<p class="fineprint">Conteúdo textual de estudo publicado. Formato de oferta, calendário, carga horária, condições de inscrição e distribuição comercial serão divulgados quando definidos. Não há promessa de aulas gravadas ou certificação ativa.</p>
</div>
</article>
</div></section>
</main>
<footer class="footer"><div class="wrap footer-inner"><span>AVANTY · IDEIAS EM PERSPECTIVA</span><span>Projeto editorial independente · Conteúdo em revisão contínua</span><a href="/">Voltar ao início</a></div></footer>
<script src="/assets/site.js" defer></script>
</body></html>`;
fs.writeFileSync(page, html);
console.log('ACADEMIA_SINGLE_HUB=OK');
console.log('ACADEMIA_ONE_COMBINED_COURSE_EBOOK_ANNOUNCEMENT=OK');
console.log('ACADEMIA_ORIGINAL_SITE_SHELL=OK');
NODE

 
# AVANTY ACADEMY — visual commerce redesign 2026
# Rebuild the single official Academy hub as an editorial, high-contrast product page.
# The real book-cover image is sourced from the approved Academy PDF in academy/assets.
cat > public/academia/index.html <<'HTML'
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#160d12">
<meta name="description" content="AVANTY Academy: três formações intelectuais e o e-book A Política como Eixo Fundante. Acesso vitalício por R$ 29,99.">
<title>AVANTY Academy — Três formações. Uma visão.</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=avanty-brand-20261215-2">
<style>
:root{
 --av-ink:#f4eee5;--av-paper:#e9dfd2;--av-muted:#c9bbc0;
 --av-wine:#160d12;--av-wine-2:#211018;--av-wine-3:#351624;
 --av-rose:#74364b;--av-gold:#d5b58b;--av-gold-bright:#e8cda7;
 --av-line:rgba(233,213,187,.20);--av-display:"Newsreader",Georgia,serif;
 --av-sans:"DM Sans",Arial,sans-serif;
}
html{scroll-behavior:smooth;scroll-padding-top:100px}
body{margin:0;background:var(--av-wine)!important;color:var(--av-ink);font-family:var(--av-sans);-webkit-font-smoothing:antialiased}
body:before{content:"";position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(ellipse at 84% 18%,rgba(111,42,65,.16),transparent 36%),linear-gradient(180deg,#160d12 0%,#120d11 100%)}
.academy-page{overflow:hidden;background:var(--av-wine);color:var(--av-ink)}
.academy-page *{box-sizing:border-box}
.academy-page a{outline-offset:4px}
.academy-page a:focus-visible{outline:2px solid var(--av-gold-bright)}
.academy-wrap{width:min(1220px,calc(100% - 64px));margin:0 auto}
.academy-hero{
 position:relative;isolation:isolate;min-height:680px;display:flex;align-items:center;
 border-bottom:1px solid var(--av-line);
 background:
  radial-gradient(ellipse at 79% 47%,rgba(131,56,78,.32),transparent 34%),
  radial-gradient(ellipse at 18% 70%,rgba(74,29,48,.34),transparent 44%),
  linear-gradient(112deg,#170d13 0%,#211018 49%,#180d13 100%);
}
.academy-hero:before{content:"";position:absolute;inset:0;z-index:-1;opacity:.18;pointer-events:none;
 background-image:linear-gradient(rgba(225,204,175,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(225,204,175,.10) 1px,transparent 1px);
 background-size:86px 86px;mask-image:linear-gradient(90deg,transparent,black 55%,transparent)}
.academy-hero:after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,transparent,rgba(213,181,139,.7),transparent)}
.academy-hero-grid{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(360px,.94fr);gap:44px;align-items:center;padding:74px 0 76px}
.academy-kicker{display:flex;align-items:center;gap:13px;color:var(--av-gold-bright);font-size:10px;font-weight:600;letter-spacing:.22em;text-transform:uppercase}
.academy-kicker:before{content:"";width:34px;height:1px;background:var(--av-gold)}
.academy-edition{display:inline-flex;align-items:center;gap:8px;margin-top:29px;padding:8px 12px;border:1px solid rgba(213,181,139,.34);background:rgba(255,255,255,.035);color:#e5d4bf;font-size:9px;letter-spacing:.16em;text-transform:uppercase}
.academy-edition:before{content:"";width:6px;height:6px;border-radius:50%;background:#d5b58b;box-shadow:0 0 12px rgba(213,181,139,.7)}
.academy-hero h1{max-width:690px;margin:23px 0 18px;color:#f8f2e9;font:400 clamp(54px,6vw,82px)/.98 var(--av-display);letter-spacing:-.045em}
.academy-hero h1 em{display:block;color:var(--av-gold-bright);font-weight:400}
.academy-hero-copy{max-width:580px;margin:0;color:#d8cbd0;font-size:15px;line-height:1.8}
.academy-includes{display:flex;flex-wrap:wrap;gap:9px;margin:27px 0 31px}
.academy-includes span{display:inline-flex;align-items:center;gap:8px;padding:9px 12px;border:1px solid rgba(233,213,187,.20);background:rgba(9,5,8,.2);color:#eee4dc;font-size:10px;letter-spacing:.06em}
.academy-includes span:before{content:"";width:5px;height:5px;background:var(--av-gold);transform:rotate(45deg)}
.academy-price-panel{display:flex;align-items:center;gap:28px;flex-wrap:wrap;padding:19px 20px 19px 22px;max-width:580px;border:1px solid rgba(213,181,139,.48);background:linear-gradient(105deg,rgba(66,28,44,.82),rgba(39,19,29,.9));box-shadow:0 20px 60px rgba(0,0,0,.2)}
.academy-price-copy{min-width:145px}
.academy-price-label{display:block;color:#e8d5bc;font-size:8px;font-weight:700;letter-spacing:.19em;text-transform:uppercase}
.academy-price{display:flex;align-items:flex-start;gap:4px;margin:2px 0;color:#fff6e9;font-family:var(--av-display);font-weight:500;line-height:.92}
.academy-price .currency{margin-top:9px;font:600 13px var(--av-sans);letter-spacing:.05em}
.academy-price strong{font-size:58px;font-weight:500;letter-spacing:-.06em}
.academy-price sup{margin-top:9px;font:500 25px var(--av-display)}
.academy-price-note{display:block;margin-top:4px;color:#d7c5c5;font-size:9px;letter-spacing:.08em}
.academy-primary-cta{display:inline-flex;align-items:center;justify-content:center;gap:20px;min-height:51px;padding:0 19px;background:linear-gradient(110deg,#e4c89f,#c49a6d);color:#24151a!important;border:1px solid #e9cda5;text-decoration:none!important;font-size:9px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;transition:transform .2s ease,filter .2s ease,box-shadow .2s ease}
.academy-primary-cta span{font-size:17px;line-height:1;transition:transform .2s ease}
.academy-primary-cta:hover{transform:translateY(-2px);filter:brightness(1.07);box-shadow:0 12px 30px rgba(0,0,0,.28)}
.academy-primary-cta:hover span{transform:translate(3px,-2px)}
.academy-price-footnote{margin:12px 0 0;color:#bcaeb3;font-size:10px;line-height:1.6}
.academy-visual{position:relative;min-height:500px;display:flex;align-items:center;justify-content:center;isolation:isolate}
.academy-halo{position:absolute;z-index:-2;width:min(94%,480px);aspect-ratio:1;border-radius:50%;
 background:radial-gradient(circle,rgba(214,162,121,.22) 0%,rgba(131,56,78,.21) 31%,rgba(80,30,49,.12) 51%,transparent 72%);
 filter:blur(13px)}
.academy-orbit{position:absolute;z-index:-1;width:440px;height:440px;max-width:96%;border:1px solid rgba(221,190,155,.22);border-radius:50%;transform:rotate(-22deg) scaleY(.72)}
.academy-orbit:before,.academy-orbit:after{content:"";position:absolute;border:1px solid rgba(221,190,155,.14);border-radius:50%;inset:28px}
.academy-orbit:after{inset:62px;border-color:rgba(221,190,155,.10)}
.academy-orbit-dot{position:absolute;top:14%;right:17%;width:9px;height:9px;border-radius:50%;background:var(--av-gold-bright);box-shadow:0 0 24px 8px rgba(211,166,124,.4)}
.academy-book-wrap{position:relative;width:clamp(250px,27vw,350px);perspective:1300px;transform:translateY(-9px)}
.academy-book-wrap:before{content:"";position:absolute;inset:12% -12% -4% 8%;z-index:-1;background:rgba(11,5,9,.75);filter:blur(40px);transform:translate(6px,26px) rotate(7deg)}
.academy-book-wrap:after{content:"";position:absolute;inset:3% -4% -2% 9%;z-index:-1;border:1px solid rgba(226,194,151,.34);transform:translate(18px,10px) rotate(5deg);background:linear-gradient(120deg,#e8dece,#c5b59f 45%,#efe5d4)}
.academy-book-cover{position:relative;display:block;width:100%;height:auto;max-height:480px;object-fit:cover;border:1px solid rgba(245,229,203,.42);box-shadow:0 22px 70px rgba(0,0,0,.55),0 0 38px rgba(213,181,139,.13);transform:rotateY(-8deg) rotateZ(-2deg);transform-origin:center center;transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .45s ease}
.academy-visual:hover .academy-book-cover{transform:rotateY(-2deg) rotateZ(0deg) translateY(-5px);box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 50px rgba(213,181,139,.18)}
.academy-book-stamp{position:absolute;right:-31px;top:13%;z-index:2;display:flex;align-items:center;justify-content:center;width:91px;height:91px;border:1px solid rgba(224,192,153,.7);border-radius:50%;background:rgba(31,15,23,.86);box-shadow:0 10px 30px rgba(0,0,0,.35);color:#e7cba4;text-align:center;font-size:8px;line-height:1.5;letter-spacing:.15em;transform:rotate(10deg)}
.academy-book-caption{position:absolute;left:-40px;bottom:9%;z-index:3;max-width:225px;padding:13px 16px;border-left:2px solid var(--av-gold);background:rgba(20,10,15,.9);box-shadow:0 12px 36px rgba(0,0,0,.3)}
.academy-book-caption small{display:block;margin-bottom:5px;color:#dfbd91;font-size:8px;font-weight:700;letter-spacing:.18em}
.academy-book-caption strong{display:block;color:#f5ecdf;font:500 17px/1.14 var(--av-display)}
.academy-visual-index{position:absolute;right:0;bottom:30px;color:rgba(241,223,201,.65);font:italic 13px var(--av-display);letter-spacing:.08em}
.academy-ribbon{border-bottom:1px solid var(--av-line);background:#100a0e}
.academy-ribbon-inner{min-height:67px;display:grid;grid-template-columns:repeat(4,1fr);align-items:center}
.academy-ribbon-item{display:flex;align-items:center;justify-content:center;gap:10px;color:#e2d4d3;font-size:9px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}
.academy-ribbon-item+ .academy-ribbon-item{border-left:1px solid var(--av-line)}
.academy-ribbon-item b{color:var(--av-gold-bright);font:500 20px var(--av-display)}
.academy-section{padding:98px 0 104px}
.academy-section-head{display:grid;grid-template-columns:1fr minmax(240px,410px);gap:40px;align-items:end;margin-bottom:37px}
.academy-overline{display:flex;align-items:center;gap:12px;color:var(--av-gold);font-size:9px;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.academy-overline:before{content:"";width:24px;height:1px;background:var(--av-gold)}
.academy-section h2{margin:15px 0 0;color:#f3eadf;font:400 clamp(38px,4.5vw,58px)/1.04 var(--av-display);letter-spacing:-.025em}
.academy-section h2 em{color:var(--av-gold-bright)}
.academy-section-intro{margin:0;color:#c8bbc0;font-size:13px;line-height:1.8}
.academy-course-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px}
.academy-course{
 position:relative;isolation:isolate;min-height:300px;display:flex;flex-direction:column;overflow:hidden;
 padding:25px 25px 23px;border:1px solid rgba(226,197,164,.22);
 background:linear-gradient(145deg,#24131c 0%,#1a1016 58%,#171015 100%);
 transition:transform .25s ease,border-color .25s ease,box-shadow .25s ease
}
.academy-course:before{content:"";position:absolute;z-index:-1;width:230px;height:230px;right:-95px;top:-100px;border-radius:50%;background:radial-gradient(circle,rgba(137,61,83,.34),transparent 68%);transition:transform .35s ease}
.academy-course:after{content:"";position:absolute;right:0;bottom:0;left:0;height:2px;background:linear-gradient(90deg,transparent,var(--av-gold),transparent);opacity:.7}
.academy-course:hover{transform:translateY(-6px);border-color:rgba(225,191,150,.52);box-shadow:0 20px 46px rgba(0,0,0,.25)}
.academy-course:hover:before{transform:scale(1.25)}
.academy-course-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.academy-course-num{color:#e2c49f;font:italic 33px/1 var(--av-display)}
.academy-course-symbol{width:47px;height:47px;display:grid;place-items:center;border:1px solid rgba(213,181,139,.35);border-radius:50%;background:rgba(13,7,11,.3)}
.academy-course-symbol svg{width:24px;height:24px;fill:none;stroke:#e1c39e;stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round}
.academy-course-label{margin:26px 0 9px;color:#d9b88c;font-size:8px;font-weight:700;letter-spacing:.21em;text-transform:uppercase}
.academy-course h3{max-width:330px;margin:0;color:#f3eadf;font:500 clamp(24px,2.3vw,31px)/1.06 var(--av-display);letter-spacing:-.015em}
.academy-course p{max-width:340px;margin:14px 0 0;color:#c8bbc0;font-size:12px;line-height:1.75}
.academy-course-foot{display:flex;align-items:center;gap:9px;margin-top:auto;padding-top:23px;color:#e3d4c6;font-size:8px;letter-spacing:.16em;text-transform:uppercase}
.academy-course-foot:before{content:"";width:17px;height:1px;background:var(--av-gold)}
.academy-course-foot span{margin-left:auto;color:#c6a77d}
.academy-course-note{display:flex;align-items:center;justify-content:center;gap:13px;margin:26px 0 0;padding:17px;border-top:1px solid var(--av-line);border-bottom:1px solid var(--av-line);color:#ddd0cb;text-align:center;font-size:11px;letter-spacing:.05em}
.academy-course-note strong{color:var(--av-gold-bright);font-weight:600}
.academy-close{position:relative;margin:0 auto 100px;padding:34px 40px;display:flex;align-items:center;justify-content:space-between;gap:25px;border:1px solid rgba(213,181,139,.34);background:linear-gradient(110deg,rgba(62,27,43,.9),rgba(32,16,24,.98));overflow:hidden}
.academy-close:before{content:"";position:absolute;right:12%;top:-120px;width:320px;height:320px;border-radius:50%;background:radial-gradient(circle,rgba(178,111,104,.14),transparent 70%);pointer-events:none}
.academy-close-copy{position:relative}
.academy-close-copy small{color:var(--av-gold);font-size:8px;font-weight:700;letter-spacing:.2em}
.academy-close-copy h2{max-width:600px;margin:10px 0 0;color:#f5ede2;font:400 clamp(27px,3vw,39px)/1.12 var(--av-display)}
.academy-close .academy-primary-cta{position:relative;flex-shrink:0}
.academy-bottom-mobile{display:none}
.academy-footer{background:#0c080b;border-top:1px solid rgba(229,203,173,.17)}
.academy-footer .footer-inner{min-height:80px}
@media(max-width:1040px){
 .academy-hero-grid{grid-template-columns:minmax(0,1.1fr) minmax(300px,.9fr);gap:20px}
 .academy-hero h1{font-size:clamp(48px,6.2vw,68px)}
 .academy-price-panel{gap:17px}
 .academy-primary-cta{padding:0 14px;gap:12px}
 .academy-book-caption{left:-18px}
}
@media(max-width:760px){
 .academy-wrap{width:min(100% - 38px,560px)}
 .academy-hero{min-height:auto}
 .academy-hero-grid{grid-template-columns:1fr;gap:3px;padding:56px 0 44px}
 .academy-kicker{font-size:8px;letter-spacing:.16em}
 .academy-edition{margin-top:22px}
 .academy-hero h1{max-width:540px;margin-top:18px;font-size:clamp(47px,12vw,66px);line-height:.99}
 .academy-hero-copy{font-size:13px;line-height:1.72}
 .academy-includes{gap:7px;margin:20px 0 22px}
 .academy-includes span{font-size:9px;padding:8px 9px}
 .academy-price-panel{max-width:none;width:100%;padding:15px;gap:13px;justify-content:space-between}
 .academy-price{margin:3px 0}
 .academy-price strong{font-size:48px}
 .academy-price sup{font-size:21px;margin-top:7px}
 .academy-price .currency{font-size:11px;margin-top:7px}
 .academy-price-label{font-size:7px}
 .academy-price-note{font-size:8px}
 .academy-primary-cta{min-height:48px;font-size:8px;padding:0 12px;gap:9px}
 .academy-price-footnote{font-size:9px}
 .academy-visual{min-height:370px;margin-top:1px}
 .academy-book-wrap{width:clamp(218px,56vw,275px);transform:translateY(0)}
 .academy-book-cover{max-height:370px}
 .academy-book-stamp{width:75px;height:75px;right:-20px;font-size:7px}
 .academy-book-caption{left:-8px;bottom:6%;max-width:190px;padding:10px 12px}
 .academy-book-caption strong{font-size:15px}
 .academy-visual-index{right:3px;bottom:15px;font-size:11px}
 .academy-orbit{width:345px;height:345px}
 .academy-ribbon-inner{grid-template-columns:repeat(2,1fr);padding:9px 0}
 .academy-ribbon-item{justify-content:flex-start;padding:12px 9px;font-size:8px;letter-spacing:.1em}
 .academy-ribbon-item:nth-child(3){border-left:0}
 .academy-ribbon-item:nth-child(n+3){border-top:1px solid var(--av-line)}
 .academy-ribbon-item b{font-size:17px}
 .academy-section{padding:69px 0 72px}
 .academy-section-head{grid-template-columns:1fr;gap:12px;margin-bottom:24px}
 .academy-section h2{font-size:clamp(37px,9vw,48px)}
 .academy-section-intro{max-width:520px;font-size:12px}
 .academy-course-grid{grid-template-columns:1fr;gap:11px}
 .academy-course{min-height:0;padding:21px 20px 19px}
 .academy-course-top{align-items:center}
 .academy-course-num{font-size:29px}
 .academy-course-symbol{width:42px;height:42px}
 .academy-course-label{margin:17px 0 7px}
 .academy-course h3{font-size:27px}
 .academy-course p{margin-top:9px;font-size:11px}
 .academy-course-foot{padding-top:17px;font-size:8px}
 .academy-course-note{font-size:10px;line-height:1.6;padding:14px 4px}
 .academy-close{display:block;margin:0 auto 76px;padding:25px 21px}
 .academy-close-copy h2{font-size:30px}
 .academy-close .academy-primary-cta{margin-top:19px;width:100%}
 .academy-bottom-mobile{position:fixed;z-index:90;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(229,203,173,.27);background:rgba(18,9,14,.96);backdrop-filter:blur(16px);box-shadow:0 -10px 35px rgba(0,0,0,.35)}
 .academy-bottom-mobile .mobile-price{display:flex;align-items:baseline;gap:5px;color:#f5eadb}
 .academy-bottom-mobile .mobile-price small{font-size:8px;color:#d4bd9e;letter-spacing:.13em}
 .academy-bottom-mobile .mobile-price strong{font:500 28px var(--av-display)}
 .academy-bottom-mobile a{padding:12px 14px;background:#d8ba91;color:#201319;text-decoration:none;font-size:8px;font-weight:700;letter-spacing:.11em}
 body{padding-bottom:62px}
}
@media(max-width:390px){
 .academy-wrap{width:calc(100% - 30px)}
 .academy-hero-grid{padding-top:45px}
 .academy-hero h1{font-size:47px}
 .academy-price-panel{align-items:flex-start;flex-direction:column}
 .academy-primary-cta{width:100%}
 .academy-visual{min-height:340px}
 .academy-book-wrap{width:220px}
 .academy-book-stamp{right:-15px;width:67px;height:67px}
 .academy-book-caption{max-width:170px}
 .academy-ribbon-item{font-size:7px;gap:7px}
 .academy-course h3{font-size:25px}
}
@media(prefers-reduced-motion:reduce){
 html{scroll-behavior:auto}
 *,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
</style>
</head>
<body>
<div class="topline"></div>
<header class="header">
 <div class="header-inner">
  <a class="brand" href="/">
   <span class="brand-mark"><img src="/assets/avanty-emblem.svg" alt="" width="48" height="44"></span>
   <span class="brand-copy"><strong>AVANTY</strong><small>IDEIAS EM PERSPECTIVA</small></span>
  </a>
  <button class="menu" type="button" aria-label="Abrir navegação" aria-expanded="false" aria-controls="primary-nav">MENU</button>
  <nav class="nav" id="primary-nav" aria-label="Navegação principal">
   <a href="/" data-nav="home"><span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg></span><span>Início</span></a>
   <a href="/biblioteca/" data-nav="library"><span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h6"/></svg></span><span>Biblioteca</span></a>
   <a href="/academia/" data-nav="academy" class="active" aria-current="page"><span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9 9.5-5 9.5 5-9.5 5z"/><path d="M6 11v5.5c3.8 3 8.2 3 12 0V11M21.5 9v6"/></svg></span><span>Academia</span></a>
   <a href="/laboratorio/" data-nav="lab"><span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5.5 9.2A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.8L14 9V3M8 15h8"/></svg></span><span>Laboratório</span></a>
   <a href="/sobre/" data-nav="institution"><span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 9 9-6 9 6M4 10h16M5 10v9m4-9v9m6-9v9m4-9v9M3 21h18M3 19h18"/></svg></span><span>Instituição</span></a>
  </nav>
 </div>
</header>
<main class="academy-page">
 <section class="academy-hero" aria-labelledby="academy-title">
  <div class="academy-wrap academy-hero-grid">
   <div class="academy-copy">
    <div class="academy-kicker">AVANTY ACADEMY · FORMAÇÃO INTELECTUAL</div>
    <div class="academy-edition">TRILOGIA DE ESTUDOS · EDIÇÃO 2026</div>
    <h1 id="academy-title">Leia o mundo.<em>Compreenda o poder.</em></h1>
    <p class="academy-hero-copy">Três cursos para ampliar seu repertório — do pensamento humano à ordem mundial e às estruturas do Estado. O e-book autoral acompanha o percurso.</p>
    <div class="academy-includes" aria-label="Itens incluídos no acesso">
     <span>03 cursos completos</span><span>01 e-book autoral</span><span>Acesso vitalício</span>
    </div>
    <div class="academy-price-panel" id="oferta">
     <div class="academy-price-copy">
      <span class="academy-price-label">Pagamento único</span>
      <div class="academy-price"><span class="currency">R$</span><strong>29</strong><sup>,99</sup></div>
      <span class="academy-price-note">Acesso vitalício à trilogia + e-book</span>
     </div>
     <a class="academy-primary-cta" href="#trilogia">VER O QUE ESTÁ INCLUÍDO <span aria-hidden="true">↗</span></a>
    </div>
    <p class="academy-price-footnote">Uma única oferta. Todo o conteúdo reunido em um só acesso.</p>
   </div>
   <div class="academy-visual" aria-label="Capa original do e-book incluído na oferta">
    <div class="academy-halo"></div><div class="academy-orbit"><i class="academy-orbit-dot"></i></div>
    <div class="academy-book-wrap">
     <img class="academy-book-cover" src="/academia/assets/ebook-cover-original.jpg?v=avanty-cover-20261215-1" alt="Capa original do e-book A Política como Eixo Fundante, com arquitetura clássica e identidade AVANTY Academy" width="420" height="598" fetchpriority="high" decoding="async">
     <div class="academy-book-stamp">E-BOOK<br>INCLUÍDO<br>NA OFERTA</div>
     <div class="academy-book-caption"><small>PUBLICAÇÃO AUTORAL</small><strong>A Política como Eixo Fundante</strong></div>
    </div>
    <span class="academy-visual-index">AVANTY · 01 / 03</span>
   </div>
  </div>
 </section>
 <div class="academy-ribbon" aria-label="Resumo do acesso">
  <div class="academy-wrap academy-ribbon-inner">
   <div class="academy-ribbon-item"><b>03</b> formações</div>
   <div class="academy-ribbon-item"><b>01</b> e-book</div>
   <div class="academy-ribbon-item"><b>∞</b> acesso vitalício</div>
   <div class="academy-ribbon-item"><b>R$</b> 29,99 · único</div>
  </div>
 </div>
 <section class="academy-section" id="trilogia">
  <div class="academy-wrap">
   <div class="academy-section-head">
    <div><p class="academy-overline">A TRILOGIA AVANTY</p><h2>Três cursos.<br><em>Uma visão integrada.</em></h2></div>
    <p class="academy-section-intro">Cada formação abre uma perspectiva. Juntas, constroem uma leitura mais ampla das ideias, das relações internacionais e das instituições.</p>
   </div>
   <div class="academy-course-grid">
    <article class="academy-course">
     <div class="academy-course-top"><span class="academy-course-num">I.</span><span class="academy-course-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 14 9l6 3-6 2-2 7-2-7-6-2 6-3 2-6Z"/><path d="M18 4v4M16 6h4"/></svg></span></div>
     <p class="academy-course-label">PENSAMENTO · FORMAÇÃO I</p>
     <h3>Matrizes do Pensamento Humano</h3>
     <p>As ideias que moldaram a civilização — da filosofia clássica ao pensamento contemporâneo.</p>
     <div class="academy-course-foot">10 unidades de estudo <span>01 / 03</span></div>
    </article>
    <article class="academy-course">
     <div class="academy-course-top"><span class="academy-course-num">II.</span><span class="academy-course-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4.5 6 4.5 9S15 18 12 21c-3-3-4.5-6-4.5-9S9 6 12 3Z"/></svg></span></div>
     <p class="academy-course-label">MUNDO · FORMAÇÃO II</p>
     <h3>Ordem Mundial</h3>
     <p>Poder, território e economia na arquitetura do sistema internacional.</p>
     <div class="academy-course-foot">10 unidades de estudo <span>02 / 03</span></div>
    </article>
    <article class="academy-course">
     <div class="academy-course-top"><span class="academy-course-num">III.</span><span class="academy-course-symbol"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 8h14M7 8V6l5-3 5 3v2M7 10v8m5-8v8m5-8v8M5 20v-2h14v2"/></svg></span></div>
     <p class="academy-course-label">PODER · FORMAÇÃO III</p>
     <h3>Estado, Poder e Estratégia</h3>
     <p>Instituições, legitimidade e os mecanismos da decisão política.</p>
     <div class="academy-course-foot">10 unidades de estudo <span>03 / 03</span></div>
    </article>
   </div>
   <div class="academy-course-note"><strong>INCLUÍDO:</strong> os três percursos de formação e o e-book <em>A Política como Eixo Fundante</em> por R$ 29,99, em pagamento único.</div>
  </div>
 </section>
 <section class="academy-wrap academy-close">
  <div class="academy-close-copy">
   <small>UMA ÚNICA OFERTA · AVANTY ACADEMY</small>
   <h2>Três perspectivas para pensar. Uma obra para aprofundar.</h2>
  </div>
  <a class="academy-primary-cta" href="#oferta">REVER A OFERTA <span aria-hidden="true">↑</span></a>
 </section>
</main>
<footer class="footer academy-footer">
 <div class="wrap footer-inner"><span>AVANTY · IDEIAS EM PERSPECTIVA</span><span>AVANTY ACADEMY · PENSAMENTO · MUNDO · PODER</span><a href="/">Voltar ao início</a></div>
</footer>
<div class="academy-bottom-mobile" aria-label="Oferta AVANTY Academy">
 <div class="mobile-price"><small>ACESSO VITALÍCIO</small><strong>R$ 29,99</strong></div>
 <a href="#oferta">VER OFERTA ↗</a>
</div>
<script src="/assets/site.js" defer></script>
</body>
</html>
HTML

node <<'NODE'
const fs=require('fs');
const p='public/academia/index.html';
let html=fs.readFileSync(p,'utf8');
const style=`
<style id="academy-cover-final">
body .academy-page .academy-visual{min-height:520px!important;overflow:visible!important;isolation:isolate}
body .academy-page .academy-book-wrap{display:block!important;position:relative!important;width:clamp(230px,28vw,340px)!important;max-width:100%!important;padding:6px!important;background:linear-gradient(135deg,#f0e7d8,#c7b69e)!important;border:1px solid rgba(224,205,174,.7)!important;border-radius:2px!important;box-shadow:0 22px 52px rgba(0,0,0,.42)!important;transform:none!important;perspective:none!important}
body .academy-page .academy-book-wrap:before,body .academy-page .academy-book-wrap:after{display:none!important;content:none!important}
body .academy-page img.academy-book-cover{display:block!important;visibility:visible!important;opacity:1!important;width:100%!important;height:auto!important;max-height:none!important;object-fit:contain!important;object-position:center!important;background:#e8dfd0!important;border:0!important;box-shadow:none!important;transform:none!important}
body .academy-page .academy-visual:hover .academy-book-cover{transform:none!important;box-shadow:none!important}
body .academy-page .academy-book-stamp{right:-22px!important;top:9%!important;width:78px!important;height:78px!important;background:#211219!important;border-color:rgba(224,192,153,.68)!important}
body .academy-page .academy-book-caption{left:-25px!important;bottom:4%!important;background:rgba(20,14,16,.96)!important;border-left:2px solid #c5a36a!important;box-shadow:0 8px 24px rgba(0,0,0,.22)!important}
@media(max-width:760px){
 body .academy-page .academy-visual{min-height:410px!important;margin:0 auto 6px!important}
 body .academy-page .academy-book-wrap{width:min(70vw,255px)!important}
 body .academy-page .academy-book-stamp{right:-17px!important;width:68px!important;height:68px!important}
 body .academy-page .academy-book-caption{left:-10px!important;bottom:3%!important}
}
</style>`;
if(!html.includes('id="academy-cover-final"')) html=html.replace('</head>',style+'\\n</head>');
if(!html.includes('ebook-cover-original.jpg?v=avanty-cover-20261215-1')) throw new Error('Academy cover URL not installed');
fs.writeFileSync(p,html);
console.log('ACADEMY_COVER_PRESENTATION=OK');
NODE

# Build-time checks for the one-hub offer, original cover, amount and responsive layout.
node <<'NODE'
const fs=require('fs');
const p='public/academia/index.html';
const html=fs.readFileSync(p,'utf8');
const checks=[
 ['original institutional navigation',html.includes('data-nav="academy"')&&html.includes('href="/biblioteca/"')],
 ['real ebook cover asset',fs.existsSync('public/academia/assets/ebook-cover-original.jpg')&&html.includes('/academia/assets/ebook-cover-original.jpg?v=avanty-cover-20261215-1')],
 ['price 29,99',html.includes('29</strong><sup>,99</sup>')],
 ['lifetime access',html.includes('Acesso vitalício')],
 ['three course titles',html.includes('Matrizes do Pensamento Humano')&&html.includes('Ordem Mundial')&&html.includes('Estado, Poder e Estratégia')],
 ['single offer CTA',html.includes('VER O QUE ESTÁ INCLUÍDO')],
 ['mobile sticky offer',html.includes('academy-bottom-mobile')],
 ['responsive layout',html.includes('@media(max-width:760px)')],
 ['accessibility reduced motion',html.includes('prefers-reduced-motion')],
 ['no standalone academy nav',!html.includes('academy-nav')]
];
for(const [name,ok] of checks){console.log((ok?'OK ':'FAIL ')+name);if(!ok)process.exitCode=1;}
if((html.match(/data-nav="academy"/g)||[]).length!==1)throw new Error('Academia navigation is not unique');
console.log('ACADEMY_EDITORIAL_COMMERCE_QA='+checks.filter(x=>x[1]).length+'/'+checks.length);
NODE


# AVANTY — unified editorial design system for all institutional tabs
# Shared visual language + page-specific art direction. Preserve each tab's content and purpose.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const homePath = 'public/index.html';
let home = fs.readFileSync(homePath,'utf8');
if (!home.includes('class="av-home-plate"')) throw new Error('Homepage historical map plate missing');
if (!home.includes('class="home-proof-strip"')) {
 const proof = '<div class="home-proof-strip" aria-label="Atributos editoriais da AVANTY"><div class="home-proof-inner"><div><b>07</b><span>campos de estudo</span></div><div><b>CONTEXTO</b><span>histórico e comparativo</span></div><div><b>FONTES</b><span>documentos e referências</span></div><div><b>MÉTODO</b><span>comparação e investigação</span></div><a href="/academia/">Conheça a Academia <span aria-hidden="true">↗</span></a></div></div>';
 const pattern = /<\/section>\s*<section class="section">/;
 if (!pattern.test(home)) throw new Error('Homepage hero boundary not found');
 home=home.replace(pattern,match=>match.replace('<section class="section">',proof+'<section class="section">'));
 fs.writeFileSync(homePath,home);
}
const academyPath='public/academia/index.html';
let academy=fs.readFileSync(academyPath,'utf8');
if (!academy.includes('academy-faq')) {
 const faq = [
 ' <section class="academy-section academy-faq" aria-labelledby="academy-faq-title">',
 '  <div class="academy-wrap">',
 '   <div class="academy-section-head">',
 '    <div><p class="academy-overline">INFORMAÇÕES ESSENCIAIS</p><h2 id="academy-faq-title">Antes de <em>começar.</em></h2></div>',
 '    <p class="academy-section-intro">O essencial sobre o conteúdo reunido na AVANTY Academy.</p>',
 '   </div>',
 '   <div class="academy-faq-list">',
 '    <details><summary>O que está incluído na oferta?</summary><p>Os três percursos de formação da AVANTY Academy e o e-book autoral <em>A Política como Eixo Fundante</em>, em uma única proposta.</p></details>',
 '    <details><summary>Quais são os três cursos?</summary><p>Matrizes do Pensamento Humano, Ordem Mundial e Estado, Poder e Estratégia. Cada percurso está organizado em dez unidades de estudo.</p></details>',
 '    <details><summary>O e-book faz parte do mesmo acesso?</summary><p>Sim. A publicação <em>A Política como Eixo Fundante</em> acompanha a trilogia como material de aprofundamento.</p></details>',
 '    <details><summary>O pagamento é mensal?</summary><p>Não. A oferta apresentada é de R$ 29,99 em pagamento único, com proposta de acesso vitalício ao conteúdo incluído.</p></details>',
 '   </div>',
 '  </div>',
 ' </section>'
 ].join('\n');
 const boundary=' <section class="academy-wrap academy-close">';
 if (!academy.includes(boundary)) throw new Error('Academy closing section boundary not found');
 academy=academy.replace(boundary,faq+'\n'+boundary);
 fs.writeFileSync(academyPath,academy);
}
NODE
cat >> public/assets/site.css <<'CSS'

/* AVANTY / EDITORIAL SYSTEM — shared components */
:root{--bg:#101112;--panel:#17191a;--panel-2:#1d1c1d;--ink:#f0ece5;--muted:#c0b8af;--wine:#653044;--wine-hi:#85495d;--gold:#c8aa81;--gold2:#8c765d;--line:rgba(200,170,129,.22);--max:1280px;--av-focus:#f0c7c4}
html{scroll-behavior:smooth;scroll-padding-top:100px}
body{background-color:var(--bg);background-image:radial-gradient(ellipse at 50% -22%,rgba(101,48,68,.19),transparent 47%),linear-gradient(115deg,transparent 0 49.94%,rgba(255,255,255,.013) 50%,transparent 50.06%);color:var(--ink)}
.topline{height:2px;background:linear-gradient(90deg,transparent,#653044 22%,#c8aa81 70%,transparent)}
.header{background:rgba(13,14,15,.93);backdrop-filter:blur(20px);border-bottom:1px solid rgba(255,255,255,.08);box-shadow:0 10px 34px rgba(0,0,0,.20)}
.header-inner{min-height:82px;gap:clamp(16px,3vw,34px)}
.nav{gap:3px}
.nav a{display:inline-flex;align-items:center;gap:8px;padding:13px 14px;color:#c4bdb5;font-size:9px;letter-spacing:.14em;border-bottom:1px solid transparent;transition:color .2s,border-color .2s,background .2s}
.nav a .nav-icon{display:grid;place-items:center;width:15px;height:15px;opacity:.78}
.nav a .nav-icon svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}
.nav a:hover,.nav a.active{color:#edc3c7;border-color:#a66d7b;background:linear-gradient(180deg,rgba(101,48,68,.12),transparent)}
.menu{min-height:42px;padding:10px 14px;border:1px solid rgba(200,170,129,.34);background:rgba(255,255,255,.025);color:#eee7df;font-size:9px;letter-spacing:.15em}
.menu:hover{background:rgba(101,48,68,.24);border-color:#a66d7b}
.footer{background:#0c0d0e;border-top:1px solid rgba(200,170,129,.17);padding:32px 0}
.footer-inner{align-items:center}
.footer a{color:#dfb5b8}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--av-focus)!important;outline-offset:4px}
button,.btn,.card,.av-image-trigger{-webkit-tap-highlight-color:transparent}
.eyebrow{color:#d8b0b3}
p{color:#c2bbb4;text-wrap:pretty}
strong{color:#eee7df}
img{max-width:100%}
::selection{background:#73384c;color:#fff}

/* HOME — an editorial cover, not a text-only masthead */
.hero{display:grid;grid-template-columns:minmax(0,1.03fr) minmax(340px,.87fr);align-items:center;gap:clamp(24px,4vw,64px);min-height:650px;padding:0 max(5%,calc((100vw - 1280px)/2));background:radial-gradient(ellipse at 82% 46%,rgba(112,53,72,.26),transparent 38%),linear-gradient(112deg,#0e1011 0%,#151315 58%,#101112 100%)!important}
.hero:before,.hero:after{border-color:rgba(200,170,129,.20);pointer-events:none}
.hero:after{border-color:rgba(200,170,129,.11)}
.hero-content{width:100%;max-width:none;padding:92px 0;justify-self:stretch}
.hero .ornament{align-items:center;color:#d5b29a;font-size:9px;letter-spacing:.2em}
.hero h1{max-width:730px;font-size:clamp(3.7rem,6.5vw,6.9rem);line-height:.97;letter-spacing:-.048em;color:#f4eee5;text-wrap:balance}
.hero h1 em{color:#d8b0b3}
.hero p{max-width:610px;color:#c9c0b8;font-size:clamp(14px,1.2vw,16px);line-height:1.9}
.hero .actions{gap:11px;margin-top:32px}
.hero .btn{min-height:46px;padding:13px 18px;font-size:9px}
.hero .btn.primary{background:linear-gradient(135deg,#754052,#552738);border-color:rgba(222,177,180,.42);color:#fff4ed;box-shadow:0 12px 32px rgba(60,22,37,.28)}
.hero .btn.ghost{border-color:rgba(200,170,129,.48);color:#e0c8ac;background:rgba(255,255,255,.025)}
.hero .av-home-plate{display:block!important;position:relative;z-index:2;justify-self:center;align-self:center;width:min(100%,480px);padding:11px;margin:38px 0;border:1px solid rgba(200,170,129,.36);background:linear-gradient(145deg,rgba(255,255,255,.09),rgba(255,255,255,.015));box-shadow:0 28px 78px rgba(0,0,0,.48),0 0 58px rgba(101,48,68,.15);transform:translateY(5px) rotate(1deg)}
.hero .av-home-plate:before{content:"";position:absolute;inset:-12px 14px 14px -12px;border:1px solid rgba(200,170,129,.19);z-index:-1;pointer-events:none}
.hero .av-home-plate img{display:block!important;width:100%;height:auto;aspect-ratio:1.18;object-fit:cover;filter:saturate(.72) contrast(1.08);transition:transform .5s,filter .5s}
.hero .av-home-plate:hover img{transform:scale(1.018);filter:saturate(.9) contrast(1.08)}
.hero .av-home-plate figcaption{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:13px 3px 2px;color:#e1d3c5;font-size:9px;letter-spacing:.13em;text-transform:uppercase}
.hero .av-home-plate figcaption small{color:#b4a69a;font-size:8px;text-align:right}
.home-proof-strip{position:relative;z-index:3;background:#151315;border-top:1px solid rgba(200,170,129,.16);border-bottom:1px solid rgba(200,170,129,.16)}
.home-proof-inner{width:min(1280px,90%);margin:0 auto;min-height:88px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) auto;align-items:center}
.home-proof-inner>div{display:grid;gap:3px;padding:14px 18px;border-right:1px solid rgba(200,170,129,.16)}
.home-proof-inner>div b{color:#e2c0b1;font:500 21px/1 var(--serif);letter-spacing:.02em}
.home-proof-inner>div span{color:#bcb2aa;font-size:8px;letter-spacing:.13em;text-transform:uppercase}
.home-proof-inner>a{display:inline-flex;align-items:center;gap:10px;padding:12px 18px;color:#e2c0b1;font-size:8px;letter-spacing:.13em;text-transform:uppercase}
.home-proof-inner>a span{font-size:16px;transition:transform .2s}
.home-proof-inner>a:hover span{transform:translate(3px,-2px)}

/* Shared editorial sections and cards */
.section{padding:clamp(74px,8vw,112px) 0;border-bottom:1px solid rgba(200,170,129,.12)}
.section-head{gap:clamp(26px,5vw,64px);margin-bottom:36px}
.section-head h2{font-size:clamp(2.45rem,4.8vw,4.4rem);line-height:.98;letter-spacing:-.035em}
.section-head h2 em{color:#d7aeb4}
.section-head>p{max-width:490px;color:#c0b8af;font-size:13px;line-height:1.9}
.grid{gap:15px}
.card{min-height:220px;padding:26px 25px 24px;border:1px solid rgba(255,255,255,.075);background:linear-gradient(145deg,#1b1b1d 0%,#151617 72%,#171316 100%);box-shadow:0 13px 35px rgba(0,0,0,.19),inset 0 1px 0 rgba(255,255,255,.025);transition:transform .25s,border-color .25s,box-shadow .25s}
.card:before{width:44px;background:linear-gradient(90deg,#c8aa81,#835066)}
.card:hover{border-color:rgba(200,170,129,.38);transform:translateY(-4px);box-shadow:0 22px 48px rgba(0,0,0,.3),0 0 30px rgba(101,48,68,.08)}
.card .num{color:#d5b29a;font-size:24px}
.card .field-icon{width:34px;height:34px;stroke:#d5b29a;stroke-width:1.15;fill:none}
.card h3{color:#f0e9e1;font-size:27px;line-height:1.1;letter-spacing:-.02em}
.card p{color:#c0b8af;font-size:12px;line-height:1.8}
.card .more{color:#e0b8bb;font-size:9px;letter-spacing:.14em}
.callout{margin:32px 0 0;padding:20px 24px;border-left:2px solid #bd8a8d;background:linear-gradient(100deg,rgba(101,48,68,.17),rgba(255,255,255,.018));color:#d6ccc1;line-height:1.8}
.timeline{border-color:#8c765d}
.timeline article{background:transparent;border:0;border-bottom:1px solid rgba(200,170,129,.12);box-shadow:none;padding:0 0 24px 4px}
.timeline article:before{background:#101112;border-color:#d1af8a}
.timeline time{color:#d4aaad;letter-spacing:.13em}
.timeline h3{color:#efe7dd;font-size:26px}
.timeline p{color:#c0b8af;font-size:12px;line-height:1.8}
.search{border-color:rgba(200,170,129,.28);background:#151617;color:#f0ece5;min-height:49px}
.search::placeholder{color:#9f968e}
.search:focus{border-color:#d0a5a8;box-shadow:0 0 0 3px rgba(185,119,132,.13)}
.source,.article{background:linear-gradient(145deg,#1a1b1c,#131516);border-color:rgba(200,170,129,.17)}
.source:hover{border-color:#bd8a8d}
.article{padding:26px}
.footer-inner{border-top-color:rgba(200,170,129,.16)}

/* LIBRARY — research index with archival object and clear browsing rhythm */
.page-head{position:relative;isolation:isolate;overflow:hidden;padding:clamp(65px,8vw,104px) 0 62px;background:radial-gradient(ellipse at 84% 18%,rgba(101,48,68,.25),transparent 39%),linear-gradient(118deg,#151315,#101112 65%,#171416);border-bottom:1px solid rgba(200,170,129,.16)}
.page-head:after{content:"";position:absolute;z-index:-1;right:5%;top:8%;width:320px;height:320px;border:1px solid rgba(200,170,129,.11);border-radius:50%;box-shadow:0 0 0 28px rgba(200,170,129,.022),0 0 0 58px rgba(200,170,129,.016);pointer-events:none}
.page-head .wrap{position:relative;z-index:1}
.page-head h1{max-width:960px;font-size:clamp(3.3rem,6.5vw,6rem);line-height:.98;letter-spacing:-.05em;color:#f2ece4}
.page-head h1 em{color:#d7aeb4}
.page-head p{max-width:760px;color:#c8beb5;font-size:14px;line-height:1.9}
.page-head .actions{margin-top:26px}
.page-head .breadcrumbs{color:#b8aca4}
.page-head .breadcrumbs a{color:#e0b8bb}
.av-library-plate{grid-template-columns:minmax(0,1fr) minmax(180px,.42fr)!important;gap:clamp(28px,6vw,80px)!important;width:min(1120px,calc(100% - 48px))!important;margin:clamp(42px,6vw,76px) auto!important;padding:clamp(26px,4vw,48px)!important;border:1px solid rgba(200,170,129,.25)!important;background:radial-gradient(ellipse at 78% 45%,rgba(101,48,68,.18),transparent 47%),linear-gradient(128deg,#1b1a1b,#121415)!important;box-shadow:0 24px 60px rgba(0,0,0,.24)}
.av-library-plate h2{max-width:670px;color:#f0e9df;font-size:clamp(2rem,3.7vw,3.1rem)}
.av-library-plate h2 em{color:#d7aeb4}
.av-library-plate p{color:#c2b9b1}
.av-library-figure{width:min(100%,230px)!important;max-width:230px!important;justify-self:end}
.av-library-figure .av-image-trigger{padding:7px!important;border:1px solid rgba(200,170,129,.36)!important;background:#e9dfd1!important;box-shadow:0 16px 44px rgba(0,0,0,.36)}
.av-library-figure img{display:block;width:100%;max-height:315px;object-fit:contain;filter:none!important}
.thinker-groups{gap:15px}
.thinker-group{min-height:230px;padding:25px 24px 20px;border-radius:0;background:linear-gradient(145deg,#1b1a1c,#141516);border-color:rgba(255,255,255,.075)}
.thinker-group .group-index{color:#d5b29a}
.thinker-group h3{color:#f0e9df}
.thinker-group p{color:#c0b8af}
.thinker-group a{color:#e0b8bb}
.archive-integrated{background:linear-gradient(180deg,rgba(101,48,68,.045),transparent)}

/* Visual archive and contextual image panels */
.av-contextual,.av-library-plate{border-color:rgba(200,170,129,.23)!important;background:linear-gradient(120deg,rgba(255,255,255,.035),rgba(101,48,68,.06))!important;box-shadow:0 20px 48px rgba(0,0,0,.18)}
.av-context-copy h2{color:#f0e9df}
.av-context-copy h2:after{content:"";display:block;width:43px;height:1px;margin-top:18px;background:linear-gradient(90deg,#c8aa81,transparent)}
.av-context-copy p{color:#c0b8af}
.av-context-figure .av-image-trigger,.av-archive-figure .av-image-trigger{overflow:hidden;border:1px solid rgba(200,170,129,.24)!important;background:#191819;box-shadow:0 16px 42px rgba(0,0,0,.30)}
.av-context-figure .av-image-trigger img,.av-archive-figure .av-image-trigger img{display:block;width:100%;height:100%;object-fit:cover;filter:saturate(.74) contrast(1.06);transition:transform .45s ease,filter .45s ease}
.av-context-figure:hover .av-image-trigger img,.av-archive-figure:hover .av-image-trigger img{transform:scale(1.025);filter:saturate(.94) contrast(1.07)}
.av-contextual figcaption,.av-library-plate figcaption{color:#cfc2b4}
.av-contextual figcaption small,.av-library-plate figcaption small{color:#b7a99b}
.av-archive-section{background:linear-gradient(180deg,#141516,#111213)!important}
.av-archive-head h2{color:#f0e9df}
.av-archive-head h2 em{color:#d7aeb4}
.av-archive-head p{max-width:520px;color:#c0b8af;line-height:1.85}

/* INSTITUTION — calm authority, principles as a three-part structure */
.institution-page{background:radial-gradient(ellipse at 50% 0%,rgba(101,48,68,.08),transparent 42%)}
.institution-hero{position:relative;isolation:isolate;overflow:hidden;padding:clamp(72px,9vw,120px) 0 70px!important;background:radial-gradient(ellipse at 78% 44%,rgba(101,48,68,.28),transparent 34%),linear-gradient(115deg,#111213,#1a1317 72%,#121314)!important;border-bottom:1px solid rgba(200,170,129,.18)}
.institution-hero:before{content:"";position:absolute;z-index:-1;right:7%;top:8%;width:350px;aspect-ratio:1;border:1px solid rgba(200,170,129,.16);border-radius:50%;box-shadow:0 0 0 28px rgba(200,170,129,.025),0 0 0 60px rgba(200,170,129,.016);pointer-events:none}
.institution-hero .wrap{position:relative;z-index:1}
.institution-hero h1{max-width:900px;margin:22px 0;font-size:clamp(3.8rem,7.4vw,7rem);line-height:.96;letter-spacing:-.055em;color:#f2ece4}
.institution-hero h1 em{color:#d7aeb4;font-style:italic}
.institution-hero .wrap>p{max-width:690px;color:#cbc1b8;font-size:15px;line-height:1.9}
.institution-mark{display:flex;align-items:center;gap:18px;margin-top:38px!important;padding-top:20px;border-top:1px solid rgba(200,170,129,.18);max-width:560px}
.institution-mark .institution-emblem{width:56px;height:56px;object-fit:contain;filter:none}
.institution-mark i{width:42px;background:#9b786a}
.institution-mark small{color:#d0b6a4;font-size:8px!important;letter-spacing:.18em}
.institution-grid{padding-top:62px!important;padding-bottom:78px!important;gap:15px}
.institution-principle{padding:27px 26px!important;min-height:235px;border:1px solid rgba(200,170,129,.22)!important;border-radius:0!important;background:linear-gradient(145deg,#1b1a1c,#141516)!important;box-shadow:0 16px 38px rgba(0,0,0,.18)}
.institution-principle>span{color:#d5b29a!important;font:italic 22px var(--serif)}
.institution-principle h2{font:500 29px/1.05 var(--serif);color:#f0e9df;margin:23px 0 12px}
.institution-principle p{color:#c3bbb3!important;font-size:12px!important;line-height:1.85!important}
.institution-statement{position:relative;isolation:isolate;overflow:hidden;padding:clamp(65px,8vw,100px) 0!important;background:linear-gradient(115deg,#21131a,#160e13 60%,#111213)!important;border-top:1px solid rgba(200,170,129,.18)}
.institution-statement:after{content:"";position:absolute;z-index:-1;right:8%;top:-80px;width:420px;height:420px;border:1px solid rgba(200,170,129,.12);border-radius:50%;box-shadow:0 0 0 32px rgba(200,170,129,.02),0 0 0 68px rgba(200,170,129,.013)}
.institution-statement h2{max-width:900px;color:#f3ede5;font-size:clamp(2.5rem,5.1vw,5rem);letter-spacing:-.05em}
.institution-statement h2 em{color:#d7aeb4;font-style:italic}
.institution-statement p{max-width:650px;color:#c5bcb4;line-height:1.9}
.institution-cta{border:1px solid rgba(200,170,129,.44)!important;border-radius:0!important;color:#eedbd2!important;background:rgba(255,255,255,.025);transition:transform .2s,background .2s}
.institution-cta:hover{transform:translateY(-2px);background:rgba(101,48,68,.24)}

/* MOBILE — deliberate stacking, no crowded menus or horizontal overflow */
@media(max-width:980px){
 .hero{grid-template-columns:minmax(0,1fr) minmax(270px,.8fr);gap:24px;min-height:590px;padding-left:4%;padding-right:4%}
 .home-proof-inner{grid-template-columns:repeat(2,minmax(0,1fr));padding:8px 0}
 .home-proof-inner>div{min-height:62px}
 .home-proof-inner>div:nth-child(2){border-right:0}
 .home-proof-inner>a{grid-column:1/-1;justify-content:center;border-top:1px solid rgba(200,170,129,.15)}
 .institution-hero:before{right:-70px}
}
@media(max-width:760px){
 .header-inner{min-height:70px;gap:10px}
 .nav{top:70px;grid-template-columns:1fr!important;padding:10px 5%;background:rgba(13,14,15,.98);border-bottom:1px solid rgba(200,170,129,.24)}
 .nav a{min-height:48px;padding:13px 15px;font-size:10px}
 .hero{display:flex;flex-direction:column;align-items:stretch;gap:0;min-height:0;padding:0 0 40px}
 .hero-content{width:min(90%,620px);padding:65px 0 28px;margin:0 auto}
 .hero h1{font-size:clamp(3.3rem,12vw,5rem);line-height:.99}
 .hero p{font-size:14px;line-height:1.8}
 .hero .av-home-plate{width:min(84%,510px);margin:5px auto;transform:none;padding:8px}
 .hero .av-home-plate img{aspect-ratio:1.35}
 .hero .av-home-plate figcaption{font-size:8px}
 .home-proof-inner{width:90%}
 .home-proof-inner>div{padding:12px 10px}
 .home-proof-inner>div b{font-size:19px}
 .home-proof-inner>div span{font-size:7px;line-height:1.5}
 .section{padding:62px 0}
 .section-head{display:block;margin-bottom:25px}
 .section-head>p{margin-top:18px;font-size:12px}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
 .card{min-height:0;padding:19px 17px 18px}
 .card h3{font-size:23px}
 .card p{font-size:11px}
 .page-head{padding:55px 0 42px}
 .page-head h1{font-size:clamp(3rem,12vw,4.6rem)}
 .page-head p{font-size:13px}
 .av-library-plate{grid-template-columns:1fr!important;width:90%!important;padding:24px!important;gap:20px!important}
 .av-library-figure{justify-self:start!important;width:170px!important;max-width:170px!important}
 .av-library-figure img{max-height:235px}
 .av-contextual{grid-template-columns:1fr!important;width:90%;padding:22px;gap:21px}
 .av-context-figure{width:100%}
 .av-context-figure .av-image-trigger{aspect-ratio:16/10}
 .av-archive-section{padding:58px 0}
 .av-archive-grid{grid-template-columns:1fr!important;gap:22px}
 .institution-hero{padding:60px 0 42px!important}
 .institution-hero h1{font-size:clamp(3.2rem,12vw,5.2rem)}
 .institution-hero .wrap>p{font-size:13px}
 .institution-grid{grid-template-columns:1fr!important;padding-top:35px!important;padding-bottom:48px!important;gap:11px}
 .institution-principle{min-height:0;padding:22px!important}
 .institution-principle h2{font-size:25px;margin:16px 0 9px}
 .institution-statement{padding:60px 0!important}
 .institution-statement:after{right:-220px}
}
@media(max-width:430px){
 .grid{grid-template-columns:1fr}
 .hero .actions{display:grid;grid-template-columns:1fr}
 .hero .btn{width:100%}
 .home-proof-inner{grid-template-columns:1fr 1fr}
 .home-proof-inner>div{padding:11px 7px}
 .home-proof-inner>div span{letter-spacing:.09em}
 .av-library-figure{width:150px!important;max-width:150px!important}
 .footer .wrap,.footer-inner{flex-direction:column;align-items:flex-start}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
CSS
cat >> public/assets/lab.css <<'CSS'

/* AVANTY / LABORATORY — refined research workbench */
:root{--lab-wine:#673247;--lab-rose:#dfb0b7;--lab-line:rgba(200,170,129,.22)}
.lab-hero{position:relative;isolation:isolate;overflow:hidden;padding:clamp(62px,7vw,94px) 0 72px;background:radial-gradient(ellipse at 82% 24%,rgba(103,50,71,.28),transparent 38%),linear-gradient(115deg,#111213,#1a1418 64%,#111213);border-bottom:1px solid rgba(200,170,129,.18)}
.lab-hero:after{content:"";position:absolute;z-index:-1;right:8%;top:12%;width:300px;aspect-ratio:1;border:1px solid rgba(200,170,129,.16);border-radius:50%;box-shadow:0 0 0 28px rgba(200,170,129,.02),0 0 0 56px rgba(200,170,129,.015)}
.lab-hero h1{font-size:clamp(3.5rem,7vw,6.5rem);line-height:.98;color:#f0ece5;max-width:930px;letter-spacing:-.05em}
.lab-hero h1 em,.lab-section-head h2 em,.lab-outro p em{color:#dfb0b7}
.lab-hero p{max-width:680px;color:#c6beb6;font-size:15px;line-height:1.9}
.lab-meta{gap:12px;flex-wrap:wrap}
.lab-meta span{padding:8px 11px;border:1px solid rgba(200,170,129,.2);background:rgba(255,255,255,.025);color:#d0c1b5;font-size:8px}
.lab-meta i{display:none}
.lab-section-head{gap:40px;margin-bottom:27px}
.lab-section-head h2{color:#f0ece5}
.lab-section-head>p{color:#c0b8af}
.lab-content{padding:clamp(64px,8vw,100px) 0}
.compare-panel,.shelf-panel{border:1px solid rgba(200,170,129,.25);border-radius:0;background:linear-gradient(145deg,rgba(31,28,30,.97),rgba(18,19,20,.98));box-shadow:0 20px 50px rgba(0,0,0,.22);padding:clamp(20px,3vw,34px)}
.compare-selects label,.glossary-search label,.note-area label{color:#d0b5a9}
.compare-selects select,.glossary-search input,.note-area textarea,.custom-reading input{border:1px solid rgba(200,170,129,.27);background:#101213;color:#f0ece5;min-height:47px}
.compare-selects select:focus,.glossary-search input:focus,.note-area textarea:focus,.custom-reading input:focus{border-color:#e0aeb4;box-shadow:0 0 0 3px rgba(185,119,132,.13);outline:0}
.concept-card{background:#141516}
.concept-card h3{color:#f0e9df}
.concept-card p,.concept-card dd{color:#c7beb5}
.path-grid{gap:15px}
.path-card{position:relative;overflow:hidden;min-height:250px;border:1px solid rgba(200,170,129,.21);border-radius:0;background:linear-gradient(145deg,#1c191b,#141516);padding:25px 24px;box-shadow:0 14px 36px rgba(0,0,0,.17)}
.path-card:before{content:"";position:absolute;right:-60px;top:-90px;width:190px;height:190px;border:1px solid rgba(200,170,129,.15);border-radius:50%;box-shadow:0 0 0 22px rgba(200,170,129,.02)}
.path-card:hover{border-color:rgba(200,170,129,.48);transform:translateY(-4px)}
.path-no{color:#dfb0b7}
.path-card h3{position:relative;color:#f0e9df;font-size:28px;line-height:1.08}
.path-card>p{color:#c0b8af;line-height:1.8}
.path-foot{position:relative;border-color:rgba(200,170,129,.18)}
.path-foot span{color:#c2b4a8}
.path-foot button,.text-button{color:#dfb0b7}
.glossary{border-top-color:rgba(200,170,129,.23)}
.glossary-item{border-top-color:rgba(200,170,129,.16)}
.glossary-item h3{color:#f0e9df}
.glossary-item p{color:#c0b8af}
.shelf-intro h3{color:#f0e9df}
.shelf-intro p{color:#c0b8af}
.shelf-symbol{border-color:rgba(200,170,129,.45);color:#dfb0b7}
.lab-button{border:1px solid rgba(200,170,129,.42);background:linear-gradient(135deg,#754052,#532638);color:#fff2e8;min-height:42px}
.lab-button:hover{background:#85495d}
.lab-button.secondary{background:transparent;border-color:rgba(200,170,129,.27);color:#e0d5ca}
.source-section{padding-bottom:clamp(64px,8vw,96px)}
.source-grid a{background:linear-gradient(145deg,#1b1a1c,#141516);border-color:rgba(200,170,129,.18)}
.source-grid a:hover{background:rgba(103,50,71,.18);border-color:rgba(200,170,129,.45)}
.source-grid span{color:#dfb0b7}
.source-grid strong{color:#f0e9df}
.source-grid small{color:#c0b8af}
.lab-outro{background:radial-gradient(ellipse at 20% 50%,rgba(103,50,71,.23),transparent 48%),#131315;border-color:rgba(200,170,129,.17)}
.lab-outro p{color:#f0e9df}
.lab-link{color:#dfb0b7}
@media(max-width:760px){.lab-hero{padding:52px 0 55px}.lab-hero h1{font-size:clamp(3.15rem,12vw,4.7rem)}.lab-hero p{font-size:13px}.lab-section-head{gap:13px}.lab-section-head h2{font-size:clamp(2.3rem,9vw,3.3rem)}.compare-panel,.shelf-panel{padding:19px}.path-grid{grid-template-columns:1fr}.path-card{min-height:0}.glossary-item{grid-template-columns:120px 1fr}.source-grid{grid-template-columns:1fr}.lab-outro{padding:48px 0}}
CSS
node <<'NODE'
const fs=require('fs');
const path=require('path');
const pages=['public/index.html','public/biblioteca/index.html','public/laboratorio/index.html','public/sobre/index.html','public/academia/index.html'];
for(const p of pages)if(!fs.existsSync(p))throw new Error('Missing page '+p);
const checks=[
 ['homepage historical visual',fs.readFileSync('public/index.html','utf8').includes('class="av-home-plate"')],
 ['homepage editorial strip',fs.readFileSync('public/index.html','utf8').includes('home-proof-strip')],
 ['library archive presentation',fs.readFileSync('public/biblioteca/index.html','utf8').includes('av-library-plate')],
 ['laboratory tools',fs.readFileSync('public/laboratorio/index.html','utf8').includes('compare-panel')],
 ['laboratory style system',fs.existsSync('public/assets/lab.css')],
 ['institution page',fs.readFileSync('public/sobre/index.html','utf8').includes('institution-hero')],
 ['academy original cover',fs.existsSync('public/academia/assets/ebook-cover-original.jpg')&&fs.readFileSync('public/academia/index.html','utf8').includes('/academia/assets/ebook-cover-original.jpg?v=avanty-cover-20261215-1')],
 ['academy FAQ',fs.readFileSync('public/academia/index.html','utf8').includes('academy-faq')],
 ['unique academy navigation',(fs.readFileSync('public/academia/index.html','utf8').match(/data-nav="academy"/g)||[]).length===1],
 ['single Academy price module',(fs.readFileSync('public/academia/index.html','utf8').match(/class="academy-price-panel"/g)||[]).length===1]
];
for(const [name,ok] of checks){console.log((ok?'OK ':'FAIL ')+name);if(!ok)process.exitCode=1;}
console.log('AVANTY_CROSS_PAGE_DESIGN_QA='+checks.filter(x=>x[1]).length+'/'+checks.length);
const version='avanty-premium-20261217-1';
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);if(ent.isDirectory())walk(p);else if(ent.name.endsWith('.html')){let html=fs.readFileSync(p,'utf8');html=html.replace(/href=(["'])\/assets\/site\.css(?:\?[^"']*)?\1/g,'href="/assets/site.css?v='+version+'"');fs.writeFileSync(p,html);}}}
walk('public');
console.log('EDITORIAL_STYLESHEET_CACHE_BUST=OK');
NODE
cat >> public/assets/site.css <<'CSS'
/* AVANTY Academy FAQ — compact editorial accordion */
.academy-page .academy-faq{padding-top:38px}
.academy-faq-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
.academy-faq-list details{min-width:0;border:1px solid rgba(213,181,139,.24);background:linear-gradient(145deg,rgba(255,255,255,.035),rgba(255,255,255,.012));transition:border-color .2s,background .2s}
.academy-faq-list details[open]{border-color:rgba(213,181,139,.48);background:linear-gradient(145deg,rgba(116,48,68,.18),rgba(255,255,255,.015))}
.academy-faq-list summary{position:relative;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px;padding:17px 19px;list-style:none;cursor:pointer;color:#f2e9dd;font:500 18px/1.2 var(--av-display,Georgia,serif)}
.academy-faq-list summary::-webkit-details-marker{display:none}
.academy-faq-list summary:after{content:"+";flex:0 0 auto;color:#d5b58b;font:400 24px/1 var(--av-display,Georgia,serif);transition:transform .2s}
.academy-faq-list details[open] summary:after{content:"−";transform:rotate(180deg)}
.academy-faq-list details p{margin:0;padding:0 19px 20px;color:#d0c5bd;font-size:12px;line-height:1.8}
.academy-faq-list details p em{color:#e4c69e}
@media(max-width:760px){.academy-faq-list{grid-template-columns:1fr}.academy-page .academy-faq{padding-top:20px}.academy-faq-list summary{min-height:58px;padding:15px;font-size:17px}.academy-faq-list details p{padding:0 15px 17px}}
CSS

cat >> public/assets/site.css <<'CSS'
/* AVANTY — final editorial refinement: calm surfaces, fewer competing boxes */
.card,.thinker-group,.timeline article,.institution-principle,.av-contextual,.av-library-plate{
 border-radius:12px!important;border-color:rgba(200,170,129,.15)!important;
 box-shadow:0 8px 24px rgba(0,0,0,.14)!important;
}
.card,.thinker-group,.timeline article,.institution-principle{
 background:linear-gradient(145deg,rgba(29,28,29,.9),rgba(18,19,20,.94))!important;
}
.card:before{width:32px!important;height:1px!important;opacity:.8}
.card:hover,.thinker-group:hover{transform:translateY(-2px)!important;box-shadow:0 13px 30px rgba(0,0,0,.2)!important}
.callout{border-left:2px solid #b99b70!important;border-radius:0 9px 9px 0!important;background:rgba(255,255,255,.025)!important;padding:16px 20px!important}
.search,.search-panel input,.notebook-panel input,.notebook-panel textarea{
 border-radius:9px!important;box-shadow:none!important;background:#121516!important;border:1px solid rgba(200,170,129,.22)!important;color:#f0ece5!important;
}
.search:focus,.search-panel input:focus,.notebook-panel input:focus,.notebook-panel textarea:focus{
 outline:2px solid rgba(200,170,129,.5)!important;outline-offset:2px!important;border-color:#c5a36a!important;box-shadow:none!important;
}
.av-contextual,.av-library-plate{background:linear-gradient(125deg,rgba(255,255,255,.025),rgba(101,48,68,.035))!important;border-radius:14px!important;box-shadow:none!important}
.institution-principle{min-height:210px!important}
.archive-integrated{background:transparent!important}
@media(max-width:760px){.card,.thinker-group,.institution-principle{box-shadow:none!important}.av-contextual,.av-library-plate{border-radius:10px!important}}
CSS
cat >> public/assets/lab.css <<'CSS'
/* Laboratory controls and content — quiet, usable, editorial */
.compare-panel,.shelf-panel{border:1px solid rgba(200,170,129,.14)!important;border-radius:12px!important;background:rgba(255,255,255,.018)!important;box-shadow:none!important;padding:clamp(18px,2.5vw,28px)!important}
.path-card,.source-grid a{border:1px solid rgba(200,170,129,.14)!important;border-radius:11px!important;background:rgba(255,255,255,.018)!important;box-shadow:none!important}
.path-card:before{opacity:.45}
.path-card:hover,.source-grid a:hover{transform:translateY(-2px)!important;border-color:rgba(200,170,129,.38)!important;box-shadow:0 10px 26px rgba(0,0,0,.16)!important}
.compare-selects select,.glossary-search input,.note-area textarea,.custom-reading input{width:100%;min-height:48px;padding:13px 14px!important;border-radius:8px!important;background:#111415!important;border:1px solid rgba(200,170,129,.22)!important;color:#f0ece5!important;box-shadow:none!important}
.note-area textarea{min-height:132px;line-height:1.7;resize:vertical}
.compare-selects select:focus,.glossary-search input:focus,.note-area textarea:focus,.custom-reading input:focus{outline:2px solid rgba(200,170,129,.42)!important;outline-offset:2px!important;border-color:#c5a36a!important;box-shadow:none!important}
.compare-selects label,.glossary-search label,.note-area label{letter-spacing:.1em!important}
.glossary-item{border-top-color:rgba(200,170,129,.13)!important}
.lab-outro{background:transparent!important}
CSS

# AVANTY editorial interaction layer
cat >> public/assets/site.css <<'CSS'
.library-tools,.glossary-tools{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 18px;padding:14px 16px;border:1px solid rgba(197,163,106,.22);background:linear-gradient(100deg,rgba(197,163,106,.07),rgba(255,255,255,.012) 58%,rgba(113,52,67,.08))}
.library-filters,.glossary-tabs{display:flex;gap:6px;flex-wrap:wrap}
.library-filter,.glossary-tabs button{border:1px solid rgba(197,163,106,.25);background:rgba(255,255,255,.02);color:#bfb5a7;padding:8px 11px;border-radius:2px;font:600 9px var(--sans);letter-spacing:.09em;text-transform:uppercase;cursor:pointer;transition:.2s}
.library-filter:hover,.library-filter[aria-pressed=true],.glossary-tabs button[aria-pressed=true]{background:#c5a36a;color:#171411;border-color:#c5a36a}
.library-status{color:#c5a36a;font-size:10px;letter-spacing:.08em}
.grid .card{display:flex;flex-direction:column;align-items:flex-start;min-height:315px;padding:25px 24px 20px;overflow:hidden;isolation:isolate;border:1px solid rgba(197,163,106,.2);border-radius:3px;background:linear-gradient(150deg,#1a1a19,#111415 68%,#171115);box-shadow:0 14px 36px rgba(0,0,0,.19);transition:transform .25s,border-color .25s,box-shadow .25s}
.grid .card:after{content:attr(data-card-no);position:absolute;z-index:-1;right:12px;top:0;color:rgba(197,163,106,.055);font:400 clamp(100px,12vw,165px)/1 var(--serif);letter-spacing:-.09em}
.grid .card:before{width:52px;height:2px;background:linear-gradient(90deg,#d0ad77,transparent)}
.grid .card:hover{transform:translateY(-5px);border-color:rgba(197,163,106,.58);box-shadow:0 22px 46px rgba(0,0,0,.32)}
.grid .card .num{display:flex;align-items:center;gap:9px;color:#d2b58a;font:500 12px var(--sans);letter-spacing:.18em}
.grid .card .num:after{content:"CAMPO DE ESTUDO";font:600 8px var(--sans);letter-spacing:.16em;color:#8f8273}
.grid .card h3{margin:25px 0 12px;font:500 clamp(25px,2.1vw,31px)/1.05 var(--serif);letter-spacing:-.025em}
.grid .card p{max-width:44ch;color:#bdb5aa;font-size:12px;line-height:1.85}
.grid .card p strong{color:#e3d4bb;font-size:10px;letter-spacing:.04em}
.grid .card .more{display:inline-flex;align-items:center;gap:12px;margin-top:auto;padding-top:18px;border-top:1px solid rgba(197,163,106,.17);width:100%;font-weight:700;color:#d7b98e}
.grid .card .more:after{content:"↗";font-size:15px;transition:transform .2s}
.grid .card:hover .more:after{transform:translate(3px,-3px)}
.library-save{position:absolute;right:15px;top:15px;z-index:2;width:32px;height:32px;border:1px solid rgba(197,163,106,.25);border-radius:50%;background:#141516;color:#c5a36a;cursor:pointer}
.library-save[aria-pressed=true]{background:#c5a36a;color:#171411}
.grid .card.hidden{display:none!important}
.library-empty{grid-column:1/-1;padding:42px;text-align:center;border:1px dashed rgba(197,163,106,.28);color:#bcb1a3}
.search{min-height:54px;padding:0 18px!important;border:1px solid rgba(197,163,106,.32)!important;border-radius:3px!important;background:#141718!important;color:#f0e9df!important;box-shadow:inset 0 -2px rgba(197,163,106,.1)!important}
.thinker-groups{grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}
.thinker-group{position:relative;min-height:255px;padding:25px!important;border:1px solid rgba(197,163,106,.19)!important;border-radius:3px!important;background:linear-gradient(145deg,#1a1b1a,#111415 72%,#1a1216)!important;box-shadow:0 12px 32px rgba(0,0,0,.17)!important;overflow:hidden;transition:.25s}
.thinker-group:after{content:"";position:absolute;right:-55px;bottom:-95px;width:190px;height:190px;border:1px solid rgba(197,163,106,.13);border-radius:50%;box-shadow:0 0 0 18px rgba(197,163,106,.025),0 0 0 38px rgba(197,163,106,.018);pointer-events:none}
.thinker-group:hover{transform:translateY(-4px);border-color:rgba(197,163,106,.45)!important}
.thinker-group h3{font-size:28px!important;margin:20px 0 10px!important}
.thinker-group a{display:inline-flex!important;margin:8px 10px 0 0;padding:7px 10px;border:1px solid rgba(197,163,106,.18);background:rgba(255,255,255,.025);font-size:10px!important}
.glossary-list{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important}
.glossary-item{position:relative;display:grid;grid-template-columns:1fr!important;gap:10px!important;min-height:176px;padding:21px!important;border:1px solid rgba(197,163,106,.18)!important;border-radius:3px;background:linear-gradient(145deg,#1b1b1a,#111415 75%,#191317);box-shadow:0 10px 28px rgba(0,0,0,.14);transition:.22s}
.glossary-item:before{content:"";position:absolute;top:0;left:0;width:42px;height:2px;background:linear-gradient(90deg,#c5a36a,transparent)}
.glossary-item:hover{transform:translateY(-3px);border-color:rgba(197,163,106,.48)!important}
.glossary-item h3{font-size:23px!important;line-height:1.1!important;color:#f0e8dc!important}
.glossary-item p{font-size:12px!important;line-height:1.8!important;color:#bdb5aa!important}
.glossary-item .glossary-actions{display:flex;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid rgba(197,163,106,.13)}
.glossary-action{border:1px solid rgba(197,163,106,.2);background:rgba(255,255,255,.025);color:#cdb28b;padding:6px 9px;border-radius:2px;font-size:9px;letter-spacing:.08em;cursor:pointer}
.glossary-action:hover,.glossary-action[aria-pressed=true]{background:#c5a36a;color:#171411}
@media(max-width:900px){.thinker-groups{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.library-tools{align-items:flex-start}.library-filters{width:100%}.library-filter{flex:1}.grid .card{min-height:0}.thinker-groups,.glossary-list{grid-template-columns:1fr!important}.thinker-group{min-height:0!important}}
CSS
cat > public/assets/library-enhancements.js <<'JS'
(()=>{const input=document.querySelector('[data-search]'),grid=document.querySelector('.grid');if(!input||!grid)return;const cards=[...grid.querySelectorAll('[data-index]')],labels=['Filosofia','Teorias','Economia','Instituições','Democracia','Relações internacionais','Brasil & América Latina'],keys=['filosofia','teorias','economia','estado','democracia','ri','brasil'],store='avanty.library.saved.v1';let saved=[];try{saved=JSON.parse(localStorage.getItem(store)||'[]')}catch{}let active='all';const bar=document.createElement('div');bar.className='library-tools';bar.innerHTML='<div class="library-filters" role="group" aria-label="Filtrar campos de estudo"></div><span class="library-status" aria-live="polite"></span>';input.insertAdjacentElement('afterend',bar);const filters=bar.querySelector('.library-filters'),status=bar.querySelector('.library-status');function filter(label,key){const b=document.createElement('button');b.type='button';b.className='library-filter';b.textContent=label;b.dataset.key=key;b.setAttribute('aria-pressed',String(key===active));b.onclick=()=>{active=key;filters.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()};filters.append(b)}filter('Todos','all');labels.forEach((x,i)=>filter(x,keys[i]));filter('Salvos ★','saved');cards.forEach((c,i)=>{c.dataset.cardNo=String(i+1).padStart(2,'0');c.dataset.sector=keys[i]||'all';const b=document.createElement('button');b.type='button';b.className='library-save';b.textContent=saved.includes(i)?'★':'☆';b.setAttribute('aria-label','Salvar percurso');b.setAttribute('aria-pressed',String(saved.includes(i)));b.onclick=()=>{saved=saved.includes(i)?saved.filter(x=>x!==i):[...saved,i];try{localStorage.setItem(store,JSON.stringify(saved))}catch{}b.textContent=saved.includes(i)?'★':'☆';b.setAttribute('aria-pressed',String(saved.includes(i)));render()};c.append(b)});function render(){let n=0;cards.forEach((c,i)=>{const show=c.textContent.toLocaleLowerCase('pt-BR').includes(input.value.trim().toLocaleLowerCase('pt-BR'))&&(active==='all'||(active==='saved'?saved.includes(i):c.dataset.sector===active));c.classList.toggle('hidden',!show);if(show)n++});status.textContent=n+' de '+cards.length+' percursos';let empty=grid.querySelector('.library-empty');if(!n&&!empty){empty=document.createElement('div');empty.className='library-empty';empty.textContent='Nenhum percurso encontrado. Altere a busca ou o filtro.';grid.append(empty)}else if(n&&empty)empty.remove()}input.addEventListener('input',render);render()})();
JS
cat > public/assets/lab-enhancements.js <<'JS'
(()=>{const list=document.querySelector('#glossary-list'),q=document.querySelector('#glossary-q');if(!list||!q)return;const store='avanty.glossary.saved.v1';let saved=[];try{saved=JSON.parse(localStorage.getItem(store)||'[]')}catch{}let mode='all';const bar=document.createElement('div');bar.className='glossary-tools';bar.innerHTML='<div class="glossary-tabs"><button data-mode="all" aria-pressed="true">Todos os termos</button><button data-mode="saved" aria-pressed="false">Minha seleção ★</button></div><span class="library-status">Glossário de estudo</span>';list.parentElement.insertBefore(bar,list);bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;bar.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));decorate()});const observer=new MutationObserver(decorate);observer.observe(list,{childList:true});function decorate(){const cards=[...list.querySelectorAll('.glossary-item')];cards.forEach(card=>{const term=card.querySelector('h3')?.textContent||'',definition=card.querySelector('p')?.textContent||'',id=term.toLocaleLowerCase('pt-BR');let actions=card.querySelector('.glossary-actions');if(!actions){actions=document.createElement('div');actions.className='glossary-actions';card.append(actions)}actions.innerHTML='';const save=document.createElement('button');save.className='glossary-action';save.type='button';save.textContent=saved.includes(id)?'★ SALVO':'☆ SALVAR';save.setAttribute('aria-pressed',String(saved.includes(id)));save.onclick=()=>{saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];try{localStorage.setItem(store,JSON.stringify(saved))}catch{}decorate()};const copy=document.createElement('button');copy.className='glossary-action';copy.type='button';copy.textContent='COPIAR DEFINIÇÃO';copy.onclick=async()=>{try{await navigator.clipboard.writeText(term+' — '+definition);copy.textContent='COPIADO ✓'}catch{copy.textContent='COPIE MANUALMENTE'}};actions.append(save,copy);card.hidden=mode==='saved'&&!saved.includes(id)});bar.querySelector('.library-status').textContent=cards.filter(x=>!x.hidden).length+' termos · '+saved.length+' salvos'}decorate()})();
JS
node <<'NODE'
const fs=require('fs');
const a='public/biblioteca/index.html',b='public/laboratorio/index.html';
if(fs.existsSync(a)){let h=fs.readFileSync(a,'utf8');if(!h.includes('library-enhancements.js'))h=h.replace('<script src="/assets/site.js" defer></script>','<script src="/assets/site.js" defer></script><script src="/assets/library-enhancements.js" defer></script>');fs.writeFileSync(a,h)}
if(fs.existsSync(b)){let h=fs.readFileSync(b,'utf8');if(!h.includes('lab-enhancements.js'))h=h.replace('<script src="/assets/lab.js"></script>','<script src="/assets/lab.js"></script><script src="/assets/lab-enhancements.js" defer></script>');fs.writeFileSync(b,h)}
console.log('AVANTY_INTERACTIVE_EDITORIAL_LAYER=OK');
NODE

# AVANTY HOME — rebuilt as a distinctive, interactive editorial front door.
node <<'NODE'
const fs=require('fs');
const path=require('path');
const p='public/index.html';
let html=fs.readFileSync(p,'utf8');
const heroStart=html.indexOf('<section class="hero">');
const firstSection=html.indexOf('<section class="section">',heroStart);
if(heroStart<0||firstSection<0)throw new Error('Homepage hero/section anchors missing');
const hero=[
'<section class="home-hero" aria-labelledby="home-title">',
'<div class="home-hero-shell">',
'<div class="home-hero-copy">',
'<div class="home-overline"><span class="home-overline-mark"></span> AVANTY · IDEIAS EM PERSPECTIVA</div>',
'<p class="home-kicker">POLÍTICA · ECONOMIA · HISTÓRIA · PENSAMENTO</p>',
'<h1 id="home-title">Leia o mundo<br><em>em profundidade.</em></h1>',
'<p class="home-lead">As ideias que organizam a vida coletiva não existem isoladas. Explore autores, instituições, correntes e documentos para compreender as forças que moldam o presente.</p>',
'<div class="home-hero-actions">',
'<a class="home-primary-link" href="/biblioteca/">Explorar a Biblioteca <span aria-hidden="true">↗</span></a>',
'<a class="home-secondary-link" href="#como-explorar">Descobrir a AVANTY <span aria-hidden="true">↓</span></a>',
'</div>',
'<div class="home-hero-note"><span class="home-note-rule"></span><span>Comece por uma pergunta. Siga as ideias até suas fontes.</span></div>',
'</div>',
'<figure class="home-archive-visual">',
'<div class="home-archive-top"><span>ARQUIVO VISUAL · 01</span><span>LEITURAS EM PERSPECTIVA</span></div>',
'<div class="home-archive-frame">',
'<img src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg/500px-Map_of_the_world_as_known_to_the_ancients.jpg" alt="Mapa histórico do mundo conhecido na Antiguidade." loading="eager" fetchpriority="high" decoding="async" width="1280" height="1005">',
'<span class="home-archive-seal">A<br><small>01</small></span>',
'</div>',
'<figcaption class="home-archive-caption"><span>O mundo como foi imaginado.</span><small>Cartografia histórica · domínio público</small></figcaption>',
'<div class="home-archive-index"><span>CONTEXTO HISTÓRICO</span><i></i><span>VISÃO COMPARATIVA</span></div>',
'</figure>',
'</div>',
'<div class="home-hero-bottomline"><span>CONHECIMENTO PARA IR ALÉM DA SUPERFÍCIE</span><span>01 — 07 CAMPOS DE INVESTIGAÇÃO</span></div>',
'</section>',
'<section class="home-trust-ribbon" aria-label="Princípios editoriais">',
'<div class="home-trust-inner">',
'<div><b>01</b><span>Contexto antes da conclusão</span></div>',
'<div><b>02</b><span>Pluralidade de tradições</span></div>',
'<div><b>03</b><span>Fontes e documentos</span></div>',
'<div><b>04</b><span>Pensamento com método</span></div>',
'<a href="/sobre/">Conheça nossos princípios <span aria-hidden="true">↗</span></a>',
'</div></section>'
].join('');
html=html.slice(0,heroStart)+hero+html.slice(firstSection);
const secStart=html.indexOf('<section class="section">',html.indexOf('</section>',heroStart));
const secNext=html.indexOf('<section class="section">',secStart+1);
if(secStart<0||secNext<0)throw new Error('Homepage topic/next section anchors missing');
const explorer=[
'<section class="home-explorer" id="explorar" aria-labelledby="home-explorer-title">',
'<div class="home-shell">',
'<div class="home-section-heading"><div><span class="home-eyebrow">01 / MAPA DE CONHECIMENTO</span><h2 id="home-explorer-title">Por onde começa<br><em>a sua investigação?</em></h2></div><p>Sete campos conectados. Escolha um tema, encontre uma pergunta e avance por autores, debates e fontes.</p></div>',
'<div class="home-discovery-bar">',
'<label class="home-search-wrap" for="home-topic-search"><span aria-hidden="true">⌕</span><input id="home-topic-search" type="search" placeholder="Pesquise um tema, conceito ou campo..." autocomplete="off"><kbd>/</kbd></label>',
'<div class="home-filter-row" role="group" aria-label="Filtrar campos de conhecimento">',
'<button type="button" data-home-filter="all" aria-pressed="true">Todos</button>',
'<button type="button" data-home-filter="ideas" aria-pressed="false">Ideias</button>',
'<button type="button" data-home-filter="economy" aria-pressed="false">Economia</button>',
'<button type="button" data-home-filter="institutions" aria-pressed="false">Instituições</button>',
'<button type="button" data-home-filter="democracy" aria-pressed="false">Democracia</button>',
'<button type="button" data-home-filter="world" aria-pressed="false">Mundo</button>',
'<button type="button" data-home-filter="brazil" aria-pressed="false">Brasil</button>',
'</div></div>',
'<div class="home-topic-meta"><span>SELECIONE UM CAMPO PARA COMEÇAR</span><span id="home-topic-count" aria-live="polite">07 campos disponíveis</span></div>',
'<div class="home-topic-grid" id="home-topic-grid">',
'<article class="home-topic-card" data-home-topic data-category="ideas"><div class="home-topic-top"><span>01 / FUNDAMENTOS</span><span class="home-topic-glyph">◈</span></div><h3>Filosofia política</h3><p>Justiça, liberdade, autoridade, legitimidade e bem comum: as perguntas que atravessam a vida coletiva.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>O que torna o poder legítimo?</strong></div><a href="/biblioteca/#filosofia">Explorar o campo <span aria-hidden="true">↗</span></a></article>',
'<article class="home-topic-card" data-home-topic data-category="ideas"><div class="home-topic-top"><span>02 / TRADIÇÕES</span><span class="home-topic-glyph">⌘</span></div><h3>Teorias políticas</h3><p>Liberalismos, conservadorismos, socialismos e outras tradições em diálogo e disputa.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>Que sociedade cada corrente procura construir?</strong></div><a href="/biblioteca/teorias-politicas.html">Comparar correntes <span aria-hidden="true">↗</span></a></article>',
'<article class="home-topic-card" data-home-topic data-category="economy"><div class="home-topic-top"><span>03 / PRODUÇÃO E DISTRIBUIÇÃO</span><span class="home-topic-glyph">◫</span></div><h3>Economia política</h3><p>Mercado, Estado, trabalho, capital, desenvolvimento, moeda e desigualdade.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>Como riqueza e poder se distribuem?</strong></div><a href="/biblioteca/#economia">Investigar economia <span aria-hidden="true">↗</span></a></article>',
'<article class="home-topic-card" data-home-topic data-category="institutions"><div class="home-topic-top"><span>04 / ORGANIZAÇÃO DO PODER</span><span class="home-topic-glyph">⌂</span></div><h3>Estado e instituições</h3><p>Soberania, burocracia, constituição, federalismo e desenho institucional.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>Como as instituições limitam e organizam o poder?</strong></div><a href="/biblioteca/#estado">Conhecer instituições <span aria-hidden="true">↗</span></a></article>',
'<article class="home-topic-card" data-home-topic data-category="democracy"><div class="home-topic-top"><span>05 / REGIMES E PARTICIPAÇÃO</span><span class="home-topic-glyph">◎</span></div><h3>Democracia e regimes</h3><p>Representação, participação, partidos, autoritarismo e qualidade democrática.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>O que sustenta uma democracia?</strong></div><a href="/biblioteca/#democracia">Examinar regimes <span aria-hidden="true">↗</span></a></article>',
'<article class="home-topic-card" data-home-topic data-category="world"><div class="home-topic-top"><span>06 / SISTEMA INTERNACIONAL</span><span class="home-topic-glyph">◎</span></div><h3>Relações internacionais</h3><p>Ordem global, diplomacia, segurança, guerra, cooperação e dependência.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>Quem define as regras da ordem mundial?</strong></div><a href="/biblioteca/#ri">Ler o mundo <span aria-hidden="true">↗</span></a></article>',
'<article class="home-topic-card home-topic-card-featured" data-home-topic data-category="brazil"><div class="home-topic-top"><span>07 / PERSPECTIVAS REGIONAIS</span><span class="home-topic-glyph">✳</span></div><h3>Brasil e América Latina</h3><p>Formação do Estado, dependência, desenvolvimento, raça, classe e democracia na experiência regional.</p><div class="home-topic-question"><small>PERGUNTA DE PARTIDA</small><strong>Como a história moldou nossas instituições?</strong></div><a href="/biblioteca/#pensadores-na-biblioteca">Explorar o pensamento regional <span aria-hidden="true">↗</span></a></article>',
'<div class="home-topic-empty" id="home-topic-empty" hidden><strong>Nenhum campo encontrado.</strong><span>Experimente outro termo ou selecione “Todos”.</span></div>',
'</div>',
'<div class="home-explorer-footer"><span>UM CAMPO LEVA A OUTRO.</span><a href="/biblioteca/">Abra o mapa completo da Biblioteca <span aria-hidden="true">↗</span></a></div>',
'</div></section>'
].join('');
const pathways=[
'<section class="home-pathways" id="como-explorar" aria-labelledby="home-pathways-title"><div class="home-shell">',
'<div class="home-section-heading home-pathways-heading"><div><span class="home-eyebrow">02 / UMA EXPERIÊNCIA EM CAMADAS</span><h2 id="home-pathways-title">Conhecimento para<br><em>explorar, estudar e testar.</em></h2></div><p>Entre pelo caminho que combina com sua curiosidade. Você pode começar por uma leitura, seguir uma formação ou investigar com ferramentas próprias.</p></div>',
'<div class="home-path-layout"><div class="home-path-tabs" role="tablist" aria-label="Áreas da AVANTY">',
'<button type="button" role="tab" data-home-path="library" aria-selected="true" aria-controls="home-panel-library"><span>01</span><b>Biblioteca</b><small>Leia e conecte ideias</small><i aria-hidden="true">↗</i></button>',
'<button type="button" role="tab" data-home-path="academy" aria-selected="false" aria-controls="home-panel-academy"><span>02</span><b>Academia</b><small>Avance em formações</small><i aria-hidden="true">↗</i></button>',
'<button type="button" role="tab" data-home-path="lab" aria-selected="false" aria-controls="home-panel-lab"><span>03</span><b>Laboratório</b><small>Compare e investigue</small><i aria-hidden="true">↗</i></button>',
'</div>',
'<div class="home-path-content">',
'<article class="home-path-panel" id="home-panel-library" role="tabpanel" data-home-panel="library"><span class="home-panel-index">CAMPO 01 — LEITURA E REPERTÓRIO</span><h3>Uma biblioteca para pensar por relações.</h3><p>Explore campos de estudo, autores, correntes, conceitos e documentos. Percorra diferentes interpretações e acompanhe cada debate até suas referências.</p><div class="home-panel-tags"><span>Autores</span><span>Teorias</span><span>Fontes primárias</span><span>Documentos</span></div><a href="/biblioteca/" class="home-panel-link">Entrar na Biblioteca <span>↗</span></a></article>',
'<article class="home-path-panel" id="home-panel-academy" role="tabpanel" data-home-panel="academy" hidden><span class="home-panel-index">CAMPO 02 — FORMAÇÃO E ESTUDO</span><h3>Formações para construir uma visão mais ampla.</h3><p>Três percursos estruturados atravessam pensamento humano, ordem mundial, Estado, poder e estratégia, acompanhados pelo e-book da Academia.</p><div class="home-panel-tags"><span>Matrizes do pensamento</span><span>Ordem mundial</span><span>Estado e poder</span></div><a href="/academia/" class="home-panel-link">Conhecer a Academia <span>↗</span></a></article>',
'<article class="home-path-panel" id="home-panel-lab" role="tabpanel" data-home-panel="lab" hidden><span class="home-panel-index">CAMPO 03 — FERRAMENTAS DE INVESTIGAÇÃO</span><h3>Transforme curiosidade em método.</h3><p>Compare tradições políticas, percorra trilhas guiadas, consulte o glossário e organize referências e notas em seu caderno de estudo.</p><div class="home-panel-tags"><span>Comparador</span><span>Trilhas</span><span>Glossário</span><span>Caderno</span></div><a href="/laboratorio/" class="home-panel-link">Abrir o Laboratório <span>↗</span></a></article>',
'</div></div></div></section>'
].join('');
html=html.slice(0,secStart)+explorer+pathways+html.slice(secNext);
const pillarsStart=html.indexOf('<section class="section">',html.indexOf('home-pathways'));
const archiveStart=html.indexOf('<section class="av-archive-section"',pillarsStart);
if(pillarsStart<0||archiveStart<0)throw new Error('Homepage editorial pillar section anchors missing');
let pillars=html.slice(pillarsStart,archiveStart);
pillars=pillars.replace('<section class="section">','<section class="home-pillars">');
pillars=pillars.replace(/class="card"/g,'class="home-pillar"').replace('class="callout"','class="home-editorial-note"');
html=html.slice(0,pillarsStart)+pillars+[
'<section class="home-final-cta"><div class="home-shell home-final-inner"><span class="home-eyebrow">AVANTY / IDEIAS EM PERSPECTIVA</span><h2>A próxima pergunta<br><em>pode ser sua.</em></h2><p>Entre, escolha um tema e siga os caminhos que conectam ideias, instituições e acontecimentos.</p><div class="home-final-actions"><a href="/biblioteca/" class="home-primary-link">Começar pela Biblioteca <span>↗</span></a><a href="/sobre/" class="home-secondary-link">Conhecer a instituição <span>↗</span></a></div></div></section>',
html.slice(archiveStart)
].join('');
html=html.replace('content="AVANTY — biblioteca intelectual de política, filosofia, economia, história e relações internacionais."','content="AVANTY — ideias em perspectiva. Explore política, filosofia, economia, história e relações internacionais por meio de autores, fontes, formações e ferramentas de estudo."');
if(!html.includes('home-hero')||!html.includes('home-topic-search')||!html.includes('home-path-tabs'))throw new Error('Homepage premium components were not inserted');
if(!html.includes('/assets/home-enhancements.js'))html=html.replace('<script src="/assets/site.js" defer></script>','<script src="/assets/site.js" defer></script><script src="/assets/home-enhancements.js" defer></script>');
fs.writeFileSync(p,html);
console.log('AVANTY_HOME_PREMIUM_STRUCTURE=OK');
NODE

cat >> public/assets/site.css <<'CSS'
/* AVANTY / HOME 2026 — a calm, persuasive editorial entry point */
.home-shell{width:min(1240px,90%);margin-inline:auto}
.home-hero{position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 80% 26%,rgba(111,50,70,.24),transparent 34%),linear-gradient(115deg,#111314 0%,#181416 53%,#101314 100%);border-bottom:1px solid rgba(200,170,129,.16)}
.home-hero:before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.17;background-image:linear-gradient(rgba(200,170,129,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(200,170,129,.09) 1px,transparent 1px);background-size:72px 72px;mask-image:linear-gradient(90deg,transparent 22%,#000 72%,transparent)}
.home-hero-shell{width:min(1320px,90%);min-height:660px;margin-inline:auto;display:grid;grid-template-columns:minmax(0,1.04fr) minmax(370px,.86fr);gap:clamp(36px,6vw,92px);align-items:center;padding:74px 0 60px}
.home-hero-copy{position:relative;z-index:2;max-width:700px}
.home-overline,.home-kicker,.home-eyebrow{display:flex;align-items:center;gap:11px;color:#d6b995;font-size:9px;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.home-overline-mark{width:28px;height:1px;background:#c7a77d}
.home-kicker{margin:36px 0 0;color:#bcb0a2;font-size:9px;letter-spacing:.16em}
.home-hero-title,.home-hero h1{margin:20px 0 24px;color:#f5f0e8;font:400 clamp(62px,7.1vw,104px)/.91 var(--serif);letter-spacing:-.052em;text-wrap:balance}
.home-hero h1 em{font-weight:400;color:#d8b3b5;font-style:italic}
.home-lead{max-width:590px;margin:0;color:#c5beb5;font-size:15px;line-height:1.9}
.home-hero-actions,.home-final-actions{display:flex;align-items:center;gap:24px;flex-wrap:wrap;margin-top:34px}
.home-primary-link{display:inline-flex;align-items:center;justify-content:center;gap:26px;min-height:52px;padding:0 19px;background:linear-gradient(120deg,#d8bd97,#b9956e);color:#171514!important;border:1px solid #dec49f;font-size:9px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;transition:transform .2s,filter .2s,box-shadow .2s}
.home-primary-link span,.home-secondary-link span{font-size:17px;transition:transform .2s}
.home-primary-link:hover{transform:translateY(-3px);filter:brightness(1.06);box-shadow:0 13px 34px rgba(0,0,0,.28)}
.home-primary-link:hover span,.home-secondary-link:hover span{transform:translate(3px,-2px)}
.home-secondary-link{display:inline-flex;align-items:center;gap:12px;color:#e1d2c1!important;font-size:9px;font-weight:700;letter-spacing:.13em;text-transform:uppercase}
.home-secondary-link:hover{color:#e4c79f!important}
.home-hero-note{display:flex;align-items:center;gap:12px;margin-top:36px;color:#99938a;font-size:10px;letter-spacing:.045em}
.home-note-rule{width:30px;height:1px;background:#8d6e55}
.home-archive-visual{position:relative;align-self:center;max-width:520px;width:100%;margin:0 auto}
.home-archive-top,.home-archive-index{display:flex;justify-content:space-between;gap:12px;color:#c1a985;font-size:8px;font-weight:700;letter-spacing:.14em}
.home-archive-frame{position:relative;margin:14px 0 0;padding:12px;background:linear-gradient(145deg,rgba(235,223,204,.17),rgba(255,255,255,.025));border:1px solid rgba(204,174,133,.38);box-shadow:0 26px 72px rgba(0,0,0,.43),0 0 55px rgba(103,50,71,.13)}
.home-archive-frame:before{content:"";position:absolute;inset:9px -10px -10px 9px;border:1px solid rgba(204,174,133,.18);z-index:-1;pointer-events:none}
.home-archive-frame img{display:block;width:100%;height:auto;aspect-ratio:1.21;object-fit:cover;object-position:center;filter:sepia(.13) saturate(.78) contrast(1.06);transition:filter .5s,transform .5s}
.home-archive-visual:hover .home-archive-frame img{filter:sepia(.04) saturate(.9) contrast(1.05);transform:scale(1.012)}
.home-archive-seal{position:absolute;right:24px;top:24px;width:56px;height:56px;display:grid;place-content:center;text-align:center;border:1px solid rgba(230,203,163,.64);border-radius:50%;background:rgba(20,17,17,.84);color:#e6cda7;font:italic 24px var(--serif);box-shadow:0 5px 20px rgba(0,0,0,.3)}
.home-archive-seal small{font:700 7px var(--sans);letter-spacing:.15em}
.home-archive-caption{display:flex;justify-content:space-between;align-items:baseline;gap:14px;margin-top:15px;color:#e6ded3;font:italic 19px var(--serif)}
.home-archive-caption small{color:#aaa198;font:8px var(--sans);letter-spacing:.1em;text-transform:uppercase;text-align:right}
.home-archive-index{align-items:center;margin-top:21px;color:#8f867a;font-size:7px}
.home-archive-index i{height:1px;flex:1;background:linear-gradient(90deg,rgba(200,170,129,.5),transparent)}
.home-hero-bottomline{width:min(1320px,90%);margin:0 auto;display:flex;justify-content:space-between;gap:15px;padding:14px 0;border-top:1px solid rgba(200,170,129,.16);color:#8f897f;font-size:8px;letter-spacing:.14em}
.home-trust-ribbon{background:#151617;border-bottom:1px solid rgba(200,170,129,.15)}
.home-trust-inner{width:min(1320px,90%);min-height:91px;margin:0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) auto;align-items:center}
.home-trust-inner>div{display:grid;gap:6px;padding:14px 17px;border-right:1px solid rgba(200,170,129,.13)}
.home-trust-inner b{color:#d5b58d;font:italic 20px var(--serif)}
.home-trust-inner span{color:#bbb2a8;font-size:9px;line-height:1.4}
.home-trust-inner>a{display:inline-flex;align-items:center;gap:11px;padding:14px 16px;color:#dfc19b;font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.home-explorer{position:relative;padding:clamp(75px,8vw,112px) 0 92px;background:linear-gradient(180deg,#101213,#141416 100%);border-bottom:1px solid rgba(200,170,129,.13)}
.home-section-heading{display:flex;align-items:end;justify-content:space-between;gap:36px;margin-bottom:34px}
.home-eyebrow{color:#c7a77e}
.home-section-heading h2,.home-final-inner h2{margin:15px 0 0;color:#f0e9df;font:400 clamp(42px,5vw,66px)/.99 var(--serif);letter-spacing:-.04em}
.home-section-heading h2 em,.home-final-inner h2 em{color:#d6b1b4}
.home-section-heading>p{max-width:455px;margin:0;color:#b6aea5;font-size:13px;line-height:1.9}
.home-discovery-bar{display:grid;gap:15px;margin:0 0 22px;padding:18px;border:1px solid rgba(200,170,129,.17);background:linear-gradient(100deg,rgba(200,170,129,.055),rgba(255,255,255,.012) 70%,rgba(103,50,71,.06))}
.home-search-wrap{display:flex;align-items:center;gap:13px;min-height:50px;padding:0 15px;border:1px solid rgba(200,170,129,.28);background:#101213;color:#d2b68e}
.home-search-wrap>span{font:26px var(--serif)}
.home-search-wrap input{min-width:0;width:100%;min-height:48px;border:0;outline:0;background:transparent;color:#f0ece5;font:13px var(--sans)}
.home-search-wrap input::placeholder{color:#8f8b84}
.home-search-wrap:focus-within{outline:2px solid rgba(200,170,129,.38);outline-offset:2px;border-color:#c5a36a}
.home-search-wrap kbd{display:grid;place-items:center;width:23px;height:23px;border:1px solid rgba(200,170,129,.2);color:#8f867a;font:10px var(--sans)}
.home-filter-row{display:flex;gap:7px;flex-wrap:wrap}
.home-filter-row button{min-height:34px;padding:0 13px;border:1px solid rgba(200,170,129,.2);background:rgba(255,255,255,.015);color:#bbb2a7;font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:background .18s,color .18s,border-color .18s}
.home-filter-row button:hover,.home-filter-row button[aria-pressed=true]{border-color:#c5a36a;background:#c5a36a;color:#171514}
.home-topic-meta{display:flex;justify-content:space-between;gap:12px;margin:22px 0 13px;color:#9b9081;font-size:8px;font-weight:700;letter-spacing:.15em}
.home-topic-meta span:last-child{color:#d3b58e}
.home-topic-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}
.home-topic-card{position:relative;display:flex;flex-direction:column;min-height:310px;padding:22px 22px 19px;border:1px solid rgba(200,170,129,.18);background:linear-gradient(145deg,#1b1b1b,#131516 75%,#1b1418);overflow:hidden;transition:transform .22s,border-color .22s,box-shadow .22s}
.home-topic-card:before{content:"";position:absolute;top:0;left:0;width:45px;height:2px;background:linear-gradient(90deg,#d4b58d,transparent)}
.home-topic-card:after{content:attr(data-index);position:absolute;right:9px;top:5px;color:rgba(200,170,129,.045);font:400 112px/1 var(--serif);pointer-events:none}
.home-topic-card:hover{transform:translateY(-4px);border-color:rgba(200,170,129,.5);box-shadow:0 16px 34px rgba(0,0,0,.25)}
.home-topic-top{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px;color:#b69a77;font-size:8px;font-weight:700;letter-spacing:.12em}
.home-topic-glyph{color:#d8b7b8;font:24px var(--serif)}
.home-topic-card h3{position:relative;z-index:1;margin:27px 0 10px;color:#f0e9df;font:500 28px/1.04 var(--serif);letter-spacing:-.025em}
.home-topic-card>p{position:relative;z-index:1;margin:0;color:#bdb5ac;font-size:11px;line-height:1.8}
.home-topic-question{margin:17px 0 18px;padding:10px 12px;border-left:1px solid rgba(200,170,129,.55);background:rgba(200,170,129,.045)}
.home-topic-question small{display:block;margin-bottom:5px;color:#a78e70;font-size:7px;font-weight:700;letter-spacing:.14em}
.home-topic-question strong{color:#ddd1c2;font:italic 16px/1.25 var(--serif)}
.home-topic-card>a{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:13px;border-top:1px solid rgba(200,170,129,.14);color:#d6b68d;font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.home-topic-card>a span{font-size:15px;transition:transform .2s}
.home-topic-card:hover>a span{transform:translate(3px,-2px)}
.home-topic-empty{grid-column:1/-1;min-height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border:1px dashed rgba(200,170,129,.28);color:#b9afa3;text-align:center}
.home-topic-empty strong{color:#e7dccd;font:500 25px var(--serif)}
.home-topic-empty[hidden]{display:none}
.home-explorer-footer{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:25px;padding-top:15px;border-top:1px solid rgba(200,170,129,.13);color:#948a7e;font-size:8px;font-weight:700;letter-spacing:.12em}
.home-explorer-footer a{color:#d4b58d}
.home-pathways{padding:clamp(75px,8vw,110px) 0;background:#151416;border-bottom:1px solid rgba(200,170,129,.13)}
.home-pathways-heading{margin-bottom:37px}
.home-path-layout{display:grid;grid-template-columns:minmax(240px,.74fr) minmax(0,1.26fr);gap:15px}
.home-path-tabs{display:grid;gap:8px}
.home-path-tabs button{position:relative;display:grid;grid-template-columns:31px 1fr auto;grid-template-rows:auto auto;align-items:center;gap:5px 13px;min-height:94px;padding:17px 18px;border:1px solid rgba(200,170,129,.16);background:rgba(255,255,255,.018);text-align:left;cursor:pointer;transition:background .2s,border-color .2s}
.home-path-tabs button>span{grid-row:1/3;color:#b89b75;font:italic 19px var(--serif)}
.home-path-tabs button>b{color:#eee5d9;font:500 24px var(--serif)}
.home-path-tabs button>small{grid-column:2;color:#a69e94;font-size:9px;letter-spacing:.06em}
.home-path-tabs button>i{grid-column:3;grid-row:1/3;color:#c4a47e;font-style:normal;font-size:17px;transition:transform .2s}
.home-path-tabs button:hover,.home-path-tabs button[aria-selected=true]{border-color:rgba(200,170,129,.48);background:linear-gradient(105deg,rgba(200,170,129,.12),rgba(103,50,71,.08))}
.home-path-tabs button[aria-selected=true]>i{transform:translate(3px,-3px)}
.home-path-content{min-height:300px}
.home-path-panel{height:100%;min-height:300px;padding:clamp(24px,4vw,43px);border:1px solid rgba(200,170,129,.23);background:radial-gradient(ellipse at 90% 5%,rgba(103,50,71,.15),transparent 42%),linear-gradient(140deg,#1b1b1b,#131516);animation:home-panel-in .24s ease both}
.home-path-panel[hidden]{display:none}
.home-panel-index{color:#c2a580;font-size:8px;font-weight:700;letter-spacing:.15em}
.home-path-panel h3{max-width:560px;margin:24px 0 12px;color:#f1e9df;font:500 clamp(28px,3vw,39px)/1.04 var(--serif)}
.home-path-panel>p{max-width:620px;color:#bcb4aa;font-size:12px;line-height:1.9}
.home-panel-tags{display:flex;flex-wrap:wrap;gap:7px;margin:22px 0 25px}
.home-panel-tags span{padding:7px 10px;border:1px solid rgba(200,170,129,.18);color:#c7b7a4;font-size:8px;letter-spacing:.08em}
.home-panel-link{display:inline-flex;align-items:center;gap:17px;padding:13px 0;border-bottom:1px solid rgba(200,170,129,.45);color:#e0c29a;font-size:9px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}
.home-panel-link span{font-size:16px}
.home-pillars{padding:76px 0 82px;background:#101213;border-bottom:1px solid rgba(200,170,129,.13)}
.home-pillars .home-shell,.home-pillars>.wrap{width:min(1240px,90%);margin-inline:auto}
.home-pillars .section-head{display:flex;align-items:end;justify-content:space-between;gap:35px;margin-bottom:30px}
.home-pillars .section-head h2{color:#eee8df;font:400 clamp(38px,4.5vw,59px)/1 var(--serif)}
.home-pillars .section-head h2 em{color:#d2adb1}
.home-pillars .section-head p{max-width:450px;color:#b7aea4;font-size:12px;line-height:1.85}
.home-pillars .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.home-pillar{position:relative;min-height:205px;padding:23px;border:1px solid rgba(200,170,129,.16);background:linear-gradient(145deg,#1a1b1b,#121516);transition:transform .2s,border-color .2s}
.home-pillar:before{content:"";position:absolute;top:0;left:0;width:40px;height:2px;background:#b99a74}
.home-pillar:hover{transform:translateY(-3px);border-color:rgba(200,170,129,.42)}
.home-pillar .num{color:#c7a981;font:italic 20px var(--serif)}
.home-pillar h3{margin:22px 0 8px;color:#f1e9df;font:500 26px/1.05 var(--serif)}
.home-pillar p{color:#b8b1a7;font-size:11px;line-height:1.8}
.home-pillar .more{display:inline-flex;gap:9px;color:#d8b88e;font-size:8px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.home-editorial-note{margin:26px 0 0;padding:17px 20px;border-left:2px solid #bd9e78;background:rgba(200,170,129,.04);color:#c9bfb2;font-size:11px;line-height:1.8}
.home-final-cta{position:relative;overflow:hidden;padding:clamp(64px,8vw,100px) 0;background:radial-gradient(ellipse at 85% 50%,rgba(104,48,68,.22),transparent 44%),linear-gradient(110deg,#181517,#111415);border-bottom:1px solid rgba(200,170,129,.18)}
.home-final-cta:after{content:"A";position:absolute;right:7%;top:50%;transform:translateY(-56%);color:rgba(200,170,129,.045);font:italic 330px/.8 var(--serif);pointer-events:none}
.home-final-inner{position:relative;z-index:1}
.home-final-inner h2{font-size:clamp(48px,6vw,78px)}
.home-final-inner>p{max-width:550px;color:#c2b8ad;font-size:13px;line-height:1.85}
.home-final-actions{margin-top:25px}
.home-final-cta .home-secondary-link{color:#c5b7a8!important}
@keyframes home-panel-in{from{opacity:.45;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:1000px){
 .home-hero-shell{grid-template-columns:minmax(0,1fr) minmax(300px,.82fr);gap:30px;min-height:590px}
 .home-hero h1{font-size:clamp(58px,7vw,78px)}
 .home-trust-inner{grid-template-columns:repeat(2,minmax(0,1fr));padding:8px 0}
 .home-trust-inner>div{min-height:62px}
 .home-trust-inner>div:nth-child(2){border-right:0}
 .home-trust-inner>a{grid-column:1/-1;justify-content:center;border-top:1px solid rgba(200,170,129,.13)}
 .home-topic-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .home-path-layout{grid-template-columns:1fr}
 .home-path-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}
 .home-path-tabs button{min-height:88px;padding:14px 12px;grid-template-columns:25px 1fr;grid-template-rows:auto auto}
 .home-path-tabs button>span{grid-row:1/3}
 .home-path-tabs button>b{font-size:21px}
 .home-path-tabs button>small{font-size:8px}
 .home-path-tabs button>i{display:none}
}
@media(max-width:700px){
 .home-hero-shell{width:90%;grid-template-columns:1fr;gap:20px;min-height:0;padding:55px 0 30px}
 .home-overline,.home-kicker{font-size:8px;letter-spacing:.15em}
 .home-kicker{margin-top:28px}
 .home-hero h1{font-size:clamp(54px,13vw,76px);line-height:.94;margin:17px 0}
 .home-lead{font-size:13px;line-height:1.8}
 .home-hero-actions{align-items:stretch;gap:15px;margin-top:25px}
 .home-primary-link{min-height:48px;justify-content:space-between}
 .home-secondary-link{font-size:8px}
 .home-hero-note{margin-top:23px;font-size:9px}
 .home-archive-visual{width:min(100%,500px);margin:8px auto 0}
 .home-archive-frame{padding:8px}
 .home-archive-frame img{aspect-ratio:1.3}
 .home-archive-caption{font-size:16px}
 .home-archive-caption small{font-size:7px}
 .home-hero-bottomline{font-size:7px;letter-spacing:.08em;flex-wrap:wrap}
 .home-trust-inner{width:90%}
 .home-trust-inner>div{padding:12px 9px}
 .home-trust-inner>div span{font-size:8px}
 .home-section-heading{display:block;margin-bottom:26px}
 .home-section-heading h2{font-size:clamp(39px,10vw,55px)}
 .home-section-heading>p{margin-top:15px;font-size:12px}
 .home-explorer,.home-pathways{padding:58px 0}
 .home-discovery-bar{padding:12px}
 .home-filter-row{gap:5px}
 .home-filter-row button{padding:0 9px;font-size:8px}
 .home-topic-grid{grid-template-columns:1fr}
 .home-topic-card{min-height:0;padding:21px}
 .home-topic-card h3{margin-top:19px}
 .home-topic-question{margin:14px 0}
 .home-explorer-footer{align-items:flex-start;flex-direction:column;font-size:8px}
 .home-path-tabs{grid-template-columns:1fr;gap:6px}
 .home-path-tabs button{min-height:68px;grid-template-columns:28px 1fr auto;grid-template-rows:auto auto}
 .home-path-tabs button>i{display:block;grid-column:3;grid-row:1/3}
 .home-path-tabs button>b{font-size:22px}
 .home-path-panel{min-height:0;padding:22px}
 .home-path-panel h3{font-size:30px;margin:18px 0 10px}
 .home-path-panel>p{font-size:11px}
 .home-pillars{padding:58px 0}
 .home-pillars .section-head{display:block}
 .home-pillars .section-head p{margin-top:15px}
 .home-pillars .grid{grid-template-columns:1fr;gap:9px}
 .home-pillar{min-height:0;padding:20px}
 .home-pillar h3{margin:14px 0 6px}
 .home-final-inner h2{font-size:clamp(48px,12vw,64px)}
 .home-final-cta:after{right:-55px;font-size:230px}
 .home-final-actions{align-items:flex-start;flex-direction:column;gap:18px}
}
@media(prefers-reduced-motion:reduce){.home-path-panel{animation:none}.home-topic-card,.home-primary-link,.home-archive-frame img,.home-path-tabs button{transition:none}}
CSS

cat > public/assets/home-enhancements.js <<'JS'
(()=>{
  const search=document.querySelector('#home-topic-search');
  const cards=[...document.querySelectorAll('[data-home-topic]')];
  const filters=[...document.querySelectorAll('[data-home-filter]')];
  const count=document.querySelector('#home-topic-count');
  const empty=document.querySelector('#home-topic-empty');
  if(search&&cards.length){
    let active='all';
    const render=()=>{
      const q=search.value.trim().toLocaleLowerCase('pt-BR');
      let visible=0;
      cards.forEach(card=>{
        const text=card.textContent.toLocaleLowerCase('pt-BR');
        const category=card.dataset.category||'';
        const show=text.includes(q)&&(active==='all'||category===active);
        card.hidden=!show;
        if(show)visible++;
      });
      if(count)count.textContent=String(visible).padStart(2,'0')+' de 07 campos disponíveis';
      if(empty)empty.hidden=visible!==0;
    };
    search.addEventListener('input',render);
    filters.forEach(button=>button.addEventListener('click',()=>{
      active=button.dataset.homeFilter||'all';
      filters.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      render();
    }));
    document.addEventListener('keydown',event=>{
      if(event.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){
        event.preventDefault();search.focus();
      }
      if(event.key==='Escape'&&document.activeElement===search){search.value='';render();search.blur();}
    });
    render();
  }
  const tabs=[...document.querySelectorAll('[data-home-path]')];
  const panels=[...document.querySelectorAll('[data-home-panel]')];
  tabs.forEach((tab,index)=>tab.addEventListener('click',()=>{
    const target=tab.dataset.homePath;
    tabs.forEach((item,i)=>{
      item.setAttribute('aria-selected',String(item===tab));
      item.tabIndex=item===tab?0:-1;
    });
    panels.forEach(panel=>{panel.hidden=panel.dataset.homePanel!==target;});
  }));
  tabs.forEach((tab,index)=>tab.addEventListener('keydown',event=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
    event.preventDefault();
    const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:
      (index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    tabs[next].focus();tabs[next].click();
  }));
})();
JS
node <<'NODE'
const fs=require('fs');
const p='public/index.html';
const h=fs.readFileSync(p,'utf8');
const checks=[
 ['isolated homepage hero',h.includes('class="home-hero"')],
 ['interactive topic search',h.includes('home-topic-search')&&h.includes('data-home-filter')],
 ['interactive exploration tabs',h.includes('data-home-path')&&h.includes('data-home-panel')],
 ['premium homepage stylesheet',fs.readFileSync('public/assets/site.css','utf8').includes('.home-archive-visual')],
 ['homepage interaction script',fs.existsSync('public/assets/home-enhancements.js')&&h.includes('home-enhancements.js')]
];
for(const [name,ok] of checks){console.log((ok?'OK ':'FAIL ')+name);if(!ok)process.exitCode=1;}
console.log('AVANTY_HOME_EXPERIENCE_QA='+checks.filter(x=>x[1]).length+'/'+checks.length);
NODE

# Final homepage interaction accessibility details.
cat >> public/assets/site.css <<'CSS'
.home-topic-card[hidden]{display:none!important}
CSS
node <<'NODE'
const fs=require('fs');
const p='public/assets/home-enhancements.js';
let s=fs.readFileSync(p,'utf8');
const anchor="  const panels=[...document.querySelectorAll('[data-home-panel]')];";
if(!s.includes(anchor))throw new Error('Homepage tab controller missing');
if(!s.includes('tabIndex=item===tab?0:-1;'))s=s.replace(anchor,anchor+"\n  tabs.forEach(tab=>{tab.tabIndex=tab.getAttribute('aria-selected')==='true'?0:-1;});");
fs.writeFileSync(p,s);
console.log('AVANTY_HOME_HIDDEN_AND_TAB_FOCUS=OK');
NODE


# AVANTY Academy — stable shared navigation and cover source correction.
node <<'NODE'
const fs = require('fs');
const academy = 'public/academia/index.html';
if (!fs.existsSync(academy)) throw new Error('Academy page missing from build output');
let html = fs.readFileSync(academy, 'utf8');
const oldCover = '/academia/assets/ebook-cover-original.jpg?v=avanty-cover-20261215-1';
const newCover = '/academia/assets/ebook-cover-original.jpg?v=avanty-cover-20261216-2';
if (!html.includes(oldCover)) throw new Error('Expected Academy cover reference not found');
html = html.replace(oldCover, newCover);
fs.writeFileSync(academy, html);

const css = 'public/assets/site.css';
fs.appendFileSync(css, `
/* AVANTY — Academy navigation alignment / responsive header correction */
.header{position:sticky!important;top:0!important;z-index:100!important}
.header-inner{
  position:relative!important;display:flex!important;align-items:center!important;
  flex-wrap:nowrap!important;gap:clamp(12px,2.4vw,30px)!important;
  min-height:78px!important;width:min(1400px,92%)!important;
}
.header-inner>.brand{order:0!important;flex:0 0 auto!important;min-width:0!important;margin:0!important}
.header-inner>.menu{order:2!important;flex:0 0 auto!important;margin-left:auto!important}
.header-inner>.nav{
  order:1!important;position:static!important;inset:auto!important;
  display:flex!important;flex:1 1 auto!important;align-items:center!important;
  justify-content:flex-end!important;gap:clamp(2px,.7vw,10px)!important;
  width:auto!important;min-width:0!important;margin:0 0 0 auto!important;
  padding:0!important;background:transparent!important;border:0!important;
  box-shadow:none!important;overflow:visible!important;
}
.header-inner>.nav a{
  display:inline-flex!important;align-items:center!important;justify-content:center!important;
  gap:7px!important;white-space:nowrap!important;min-height:42px!important;
  padding:10px clamp(6px,.8vw,12px)!important;text-align:center!important;
}
.header-inner>.nav .nav-icon{display:inline-flex!important;flex:0 0 auto!important}
@media(max-width:900px){
  .header-inner{min-height:68px!important;gap:12px!important}
  .header-inner>.menu{display:inline-flex!important;align-items:center!important;justify-content:center!important}
  .header-inner>.nav{
    position:absolute!important;top:100%!important;left:0!important;right:0!important;
    display:none!important;grid-template-columns:1fr!important;gap:3px!important;
    width:100%!important;max-height:min(72vh,560px)!important;overflow-y:auto!important;
    margin:0!important;padding:10px!important;
    background:rgba(15,11,14,.985)!important;
    border:1px solid rgba(213,181,139,.24)!important;border-top:0!important;
    box-shadow:0 18px 38px rgba(0,0,0,.48)!important;
  }
  .header-inner>.nav.open{display:grid!important}
  .header-inner>.nav a{
    display:flex!important;justify-content:flex-start!important;
    width:100%!important;min-height:48px!important;padding:12px 14px!important;
    text-align:left!important;border-bottom:1px solid rgba(213,181,139,.09)!important;
  }
  .header-inner>.nav a .nav-icon{width:20px!important;justify-content:center!important}
}
@media(max-width:420px){
  .header-inner{width:calc(100% - 28px)!important}
  .header-inner>.brand{gap:9px!important}
  .header-inner>.brand-copy small{letter-spacing:.12em!important}
  .header-inner>.menu{min-width:68px!important;padding:9px 10px!important}
}
/* Cover: render the repository's WebP source without cropping or artificial filters. */
.academy-page .academy-book-wrap{width:clamp(250px,29vw,360px)!important}
.academy-page img.academy-book-cover{
  display:block!important;width:100%!important;height:auto!important;max-height:none!important;
  object-fit:contain!important;object-position:center!important;filter:none!important;
  image-rendering:auto!important;transform:none!important;
}
@media(max-width:760px){
  .academy-page .academy-book-wrap{width:min(72vw,285px)!important}
}
`);
const links = (html.match(/data-nav=/g)||[]).length;
if (links !== 5) throw new Error('Academy header navigation check failed: expected 5 links, found '+links);
console.log('ACADEMY_NAVIGATION_ALIGNMENT_PATCH=OK');
console.log('ACADEMY_COVER_SOURCE_REFERENCE=OK');
console.log('ACADEMY_NAV_LINKS='+links);
NODE

# Force a fresh shared stylesheet response on every route.
node <<'NODE'
const fs=require('fs'),path=require('path');
let count=0;
function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,ent.name);
  if(ent.isDirectory())walk(p);
  else if(ent.name.endsWith('.html')){
   let s=fs.readFileSync(p,'utf8');
   s=s.replace(/href=(["'])\/assets\/site\.css(?:\?[^"']*)?\1/g,'href="/assets/site.css?v=avanty-academy-nav-20261216-1"');
   fs.writeFileSync(p,s);count++;
  }
 }
}
walk('public');
if(count<5)throw new Error('Expected all five AVANTY routes during cache bust; found '+count);
console.log('AVANTY_STYLESHEET_CACHE_BUST='+count);
NODE



# Ensure Academy styles and the committed original cover are present in the final public tree.
mkdir -p public/academia/assets
cp academy/course.css public/academia/course.css
cp academy/assets/ebook-cover.webp public/academia/assets/ebook-cover.webp
# AVANTY Academy — publish the existing curricular content inside the official site.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = 'public';
const hub = path.join(root, 'academia');
const hubHtmlPath = path.join(hub, 'index.html');
if (!fs.existsSync(hubHtmlPath)) throw new Error('Official Academy hub is missing');

const courses = [
  {
    slug:'pensamento',
    title:'Matrizes do Pensamento Humano',
    source:'academy/formacoes/pensamento/index.html',
    material:'academy/materiais/matrizes-do-pensamento-humano.md',
    materialSlug:'matrizes-do-pensamento-humano',
    image:'https://commons.wikimedia.org/wiki/Special:FilePath/Wealth_of_Nations_title.jpg',
    alt:'Folha de rosto histórica de A Riqueza das Nações, peça de arquivo para o estudo das ideias e da economia política.',
    caption:'IDEIAS · FILOSOFIA · HISTÓRIA'
  },
  {
    slug:'mundo',
    title:'Ordem Mundial',
    source:'academy/formacoes/mundo/index.html',
    material:'academy/materiais/ordem-mundial.md',
    materialSlug:'ordem-mundial',
    image:'https://upload.wikimedia.org/wikipedia/commons/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg',
    alt:'Mapa histórico do mundo conhecido na Antiguidade.',
    caption:'TERRITÓRIO · SISTEMA INTERNACIONAL · PODER'
  },
  {
    slug:'poder',
    title:'Estado, Poder e Estratégia',
    source:'academy/formacoes/poder/index.html',
    material:'academy/materiais/estado-poder-e-estrategia.md',
    materialSlug:'estado-poder-e-estrategia',
    image:'https://commons.wikimedia.org/wiki/Special:FilePath/1911_Britannica-Architecture-Palace_of_Westminster.png',
    alt:'Ilustração arquitetônica histórica do Palácio de Westminster.',
    caption:'ESTADO · INSTITUIÇÕES · DECISÃO'
  }
];

const globalHeader = `
<div class="topline"></div>
<header class="header">
 <div class="header-inner">
  <a class="brand" href="/" aria-label="AVANTY — início">
   <span class="brand-mark"><img src="/assets/avanty-emblem.svg" alt="" width="48" height="44"></span>
   <span class="brand-copy"><strong>AVANTY</strong><small>IDEIAS EM PERSPECTIVA</small></span>
  </a>
  <button class="menu" type="button" aria-label="Abrir navegação" aria-expanded="false" aria-controls="primary-nav">MENU</button>
  <nav class="nav" id="primary-nav" aria-label="Navegação principal">
   <a href="/" data-nav="home"><span>Início</span></a>
   <a href="/biblioteca/" data-nav="library"><span>Biblioteca</span></a>
   <a href="/academia/" data-nav="academy" class="active" aria-current="page"><span>Academia</span></a>
   <a href="/laboratorio/" data-nav="lab"><span>Laboratório</span></a>
   <a href="/sobre/" data-nav="institution"><span>Instituição</span></a>
  </nav>
 </div>
</header>`;

function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function inlineMarkdown(s) {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r/g,'').split('\n');
  const out = [];
  let para = [], list = [], quote = [];
  const flushPara = () => { if (para.length) { out.push('<p>'+inlineMarkdown(para.join(' '))+'</p>'); para=[]; } };
  const flushList = () => { if (list.length) { out.push('<ul>'+list.map(x=>'<li>'+inlineMarkdown(x)+'</li>').join('')+'</ul>'); list=[]; } };
  const flushQuote = () => { if (quote.length) { out.push('<blockquote>'+quote.map(x=>'<p>'+inlineMarkdown(x)+'</p>').join('')+'</blockquote>'); quote=[]; } };
  for (const line of lines) {
    if (!line.trim()) { flushPara(); flushList(); flushQuote(); continue; }
    if (/^---+$/.test(line.trim())) { flushPara(); flushList(); flushQuote(); out.push('<hr>'); continue; }
    if (/^#{1,3}\s/.test(line)) {
      flushPara(); flushList(); flushQuote();
      const depth=(line.match(/^#+/)[0].length);
      if (depth===1) continue; // the title is already presented in the page masthead
      out.push('<h'+depth+'>'+inlineMarkdown(line.replace(/^#{2,3}\s+/,''))+'</h'+depth+'>');
      continue;
    }
    if (/^>\s?/.test(line)) { flushPara(); flushList(); quote.push(line.replace(/^>\s?/,'')); continue; }
    if (/^[-*]\s/.test(line)) { flushPara(); flushQuote(); list.push(line.replace(/^[-*]\s+/,'')); continue; }
    flushList(); flushQuote(); para.push(line.trim());
  }
  flushPara(); flushList(); flushQuote();
  return out.join('\n');
}

for (const course of courses) {
  const sourcePath=course.source;
  if (!fs.existsSync(sourcePath)) throw new Error('Missing course source: '+sourcePath);
  let html=fs.readFileSync(sourcePath,'utf8');
  html=html.replace(/<link rel="stylesheet" href="\/academy\/academy\.css">/,'<link rel="stylesheet" href="/assets/site.css">');
  html=html.replace(/<link rel="stylesheet" href="\/academy\/course\.css">/,'<link rel="stylesheet" href="/academia/course.css">');
  html=html.replace(/<script defer src="\/academy\/academy\.js"><\/script>/,'');
  html=html.replace(/<body class="academy course-page ([^"]+)">/,'<body class="academy course-page $1" data-course-slug="'+course.slug+'">');
  html=html.replace(/<div class="course-hero-art"[^>]*>[\s\S]*?<\/div>/,
    '<figure class="course-visual-art"><img src="'+course.image+'" alt="'+course.alt+'" width="1200" height="800" fetchpriority="high" decoding="async"><figcaption>'+course.caption+'</figcaption></figure>');
  html=html.replace(/<header class="academy-header">[\s\S]*?<\/header>/,globalHeader);
  html=html.replace(/<footer class="academy-footer">[\s\S]*?<\/footer>/,
    '<footer class="footer"><div class="wrap footer-inner"><span>AVANTY · IDEIAS EM PERSPECTIVA</span><span>ACADEMY · PENSAMENTO · MUNDO · PODER</span><a href="/academia/">Voltar à Academia</a></div></footer>');
  html=html.replace(/\/academy\//g,'/academia/');
  html=html.replace(/\/academia\/#formacoes/g,'/academia/#trilogia');
  html=html.replace(/\/academia\/#acervo/g,'/academia/#trilogia');
  html=html.replace(/\/academia\/#metodo/g,'/academia/#faq');
  html=html.replace(/<\/head>/,
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap" rel="stylesheet"></head>');
  html=html.replace('</main>',
    '<section class="section-shell study-workspace" id="caderno" aria-labelledby="study-workspace-title"><div class="study-workspace-heading"><div><p class="eyebrow">CADERNO DE ESTUDO</p><h2 id="study-workspace-title">O pensamento também <i>se registra.</i></h2></div><p>Guarde perguntas, hipóteses e conexões que surgirem durante a leitura. O progresso e as notas ficam apenas neste navegador e dispositivo.</p></div><label class="study-note-label" for="course-notes">Suas anotações</label><textarea id="course-notes" class="study-note" rows="7" placeholder="Registre uma ideia, uma objeção, uma referência ou uma pergunta para retomar..."></textarea><div class="study-note-actions"><button type="button" class="button button-gold" data-export-notes>EXPORTAR ANOTAÇÕES</button><span class="study-note-status" aria-live="polite">Anotações locais deste percurso.</span><button type="button" class="study-mode-toggle" data-reading-mode>Ativar modo leitura</button></div></section></main>');
  html=html.replace(/<script defer src="\/assets\/site\.js"><\/script>/g,'');
  html=html.replace('</body>','<script src="/assets/site.js" defer></script><script src="/academia/course-interactions.js" defer></script></body>');
  const dest=path.join(hub,'formacoes',course.slug,'index.html');
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,html);

  // Keep old course URLs as explicit redirects instead of 404s.
  const alias=path.join(root,'academy','formacoes',course.slug,'index.html');
  fs.mkdirSync(path.dirname(alias),{recursive:true});
  fs.writeFileSync(alias,'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/academia/formacoes/'+course.slug+'/"><link rel="canonical" href="/academia/formacoes/'+course.slug+'/"><title>AVANTY Academy — '+course.title+'</title></head><body><p>Esta formação agora está em <a href="/academia/formacoes/'+course.slug+'/">AVANTY Academy</a>.</p></body></html>');

  const mdPath=course.material;
  if (!fs.existsSync(mdPath)) throw new Error('Missing course material: '+mdPath);
  const markdown=fs.readFileSync(mdPath,'utf8');
  const materialDir=path.join(hub,'materiais',course.materialSlug);
  fs.mkdirSync(materialDir,{recursive:true});
  fs.writeFileSync(path.join(materialDir,'material.md'),markdown);
  const materialHtml='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101112"><meta name="description" content="Caderno didático AVANTY Academy — '+course.title+'."><title>Caderno didático — '+course.title+' | AVANTY</title><link rel="stylesheet" href="/assets/site.css"></head><body><div class="topline"></div>'+globalHeader+'<main class="reading-shell"><div class="reading-masthead"><a class="reading-back" href="/academia/formacoes/'+course.slug+'/">← VOLTAR À FORMAÇÃO</a><p class="eyebrow">AVANTY ACADEMY · MATERIAL DIDÁTICO</p><h1>'+course.title+'</h1><p class="reading-lead">Caderno de estudo · Dez unidades de investigação</p><div class="reading-actions"><button type="button" data-reading-mode>Modo leitura</button><a href="material.md" download>Baixar material (.md)</a></div></div><article class="reading-content">'+markdownToHtml(markdown)+'</article><div class="reading-end"><a class="button button-gold" href="/academia/formacoes/'+course.slug+'/">RETOMAR A FORMAÇÃO <span>↗</span></a></div></main><footer class="footer"><div class="wrap footer-inner"><span>AVANTY · IDEIAS EM PERSPECTIVA</span><span>ACADEMY · CADERNO DIDÁTICO</span><a href="/academia/">Voltar à Academia</a></div></footer><script src="/assets/site.js" defer></script><script src="/academia/course-interactions.js" defer></script></body></html>';
  fs.writeFileSync(path.join(materialDir,'index.html'),materialHtml);
  const oldMaterial=path.join(root,'academy','materiais',course.materialSlug,'index.html');
  fs.mkdirSync(path.dirname(oldMaterial),{recursive:true});
  fs.writeFileSync(oldMaterial,'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/academia/materiais/'+course.materialSlug+'/"><link rel="canonical" href="/academia/materiais/'+course.materialSlug+'/"><title>Caderno AVANTY Academy</title></head><body><a href="/academia/materiais/'+course.materialSlug+'/">Abrir caderno didático</a></body></html>');
}

// Shared Academy course controls: real local progress, lesson completion, notes and a reading mode.
fs.writeFileSync(path.join(hub,'course-interactions.js'), `(()=> {
 const body=document.body;
 const slug=body.dataset.courseSlug||'';
 const isMaterial=body.classList.contains('reading-shell')||!!document.querySelector('.reading-shell');
 const modeButtons=[...document.querySelectorAll('[data-reading-mode]')];
 const toggleMode=()=>{body.classList.toggle('reading-mode');modeButtons.forEach(b=>b.setAttribute('aria-pressed',String(body.classList.contains('reading-mode'))));};
 modeButtons.forEach(b=>b.addEventListener('click',toggleMode));
 if(!slug)return;
 const KEY='avanty.academy.course.'+slug+'.v1';
 let state={completed:[],notes:''};
 try{state=Object.assign(state,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
 const lessons=[...document.querySelectorAll('details.lesson')];
 const hero=document.querySelector('.course-hero');
 const progress=document.createElement('section');
 progress.className='study-progress-strip';
 progress.setAttribute('aria-label','Progresso local da formação');
 progress.innerHTML='<div class="study-progress-inner"><div><span class="eyebrow">SEU PERCURSO</span><strong class="study-progress-number">00%</strong></div><div class="study-progress-track" role="progressbar" aria-label="Unidades concluídas" aria-valuemin="0" aria-valuemax="'+lessons.length+'" aria-valuenow="0"><i></i></div><p class="study-progress-count">0 de '+lessons.length+' unidades concluídas</p><small>Progresso salvo neste navegador</small></div>';
 if(hero)hero.after(progress);
 const bar=progress.querySelector('.study-progress-track');
 const render=()=>{
   const n=lessons.filter((el,i)=>state.completed.includes(i)).length;
   const pct=lessons.length?Math.round(n/lessons.length*100):0;
   progress.querySelector('.study-progress-number').textContent=String(pct).padStart(2,'0')+'%';
   progress.querySelector('.study-progress-count').textContent=n+' de '+lessons.length+' unidades concluídas';
   bar.setAttribute('aria-valuenow',String(n));
   bar.querySelector('i').style.width=pct+'%';
 };
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){noteStatus.textContent='O navegador não permitiu salvar localmente.'}};
 lessons.forEach((lesson,i)=>{
   const controls=document.createElement('div');controls.className='lesson-actions';
   const button=document.createElement('button');button.type='button';button.className='lesson-complete';
   const status=document.createElement('span');status.className='lesson-state';
   const update=()=>{const done=state.completed.includes(i);button.textContent=done?'UNIDADE CONCLUÍDA ✓':'MARCAR COMO CONCLUÍDA';button.setAttribute('aria-pressed',String(done));lesson.classList.toggle('is-complete',done);status.textContent=done?'Registrada no seu percurso':'Ainda não concluída';};
   button.addEventListener('click',()=>{
     if(state.completed.includes(i))state.completed=state.completed.filter(x=>x!==i);else state.completed.push(i);
     save();update();render();
   });
   controls.append(button,status);lesson.append(controls);update();
 });
 render();
 const notes=document.querySelector('#course-notes');
 const noteStatus=document.querySelector('.study-note-status');
 if(notes){
   notes.value=state.notes||'';
   let timer;
   notes.addEventListener('input',()=>{
     state.notes=notes.value;noteStatus.textContent='Salvando neste dispositivo…';
     clearTimeout(timer);
     timer=setTimeout(()=>{save();noteStatus.textContent='Anotações salvas neste dispositivo.'},240);
   });
 }
 document.querySelector('[data-export-notes]')?.addEventListener('click',()=>{
   const title=document.querySelector('.course-hero h1')?.textContent||'AVANTY Academy';
   const text=title+'\\n\\n'+(state.notes||'Nenhuma anotação registrada.')+'\\n\\nProgresso: '+state.completed.length+' de '+lessons.length+' unidades concluídas.';
   const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
   const a=document.createElement('a');a.href=url;a.download='avanty-'+slug+'-caderno.txt';a.click();URL.revokeObjectURL(url);
 });
 document.querySelector('[data-reading-mode]')?.setAttribute('aria-pressed','false');
})();`);

let hubHtml=fs.readFileSync(hubHtmlPath,'utf8');
hubHtml=hubHtml.replace('class="academy-section academy-faq"','class="academy-section academy-faq" id="faq"');
const links=[
 ['Matrizes do Pensamento Humano','pensamento'],
 ['Ordem Mundial','mundo'],
 ['Estado, Poder e Estratégia','poder']
];
const cards=hubHtml.split('<article class="academy-course">');
if(cards.length!==4)throw new Error('Expected exactly three Academy course cards; found '+(cards.length-1));
for(let i=1;i<cards.length;i++){
  const found=links.find(x=>cards[i].includes('<h3>'+x[0]+'</h3>'));
  if(!found)throw new Error('Could not map an Academy course card');
  const link='<a class="academy-course-link" href="/academia/formacoes/'+found[1]+'/">EXPLORAR FORMAÇÃO <span aria-hidden="true">↗</span></a>';
  cards[i]=cards[i].replace('</article>',link+'</article>');
}
hubHtml=cards.join('<article class="academy-course">');
const oldCover=hubHtml.match(/<img class="academy-book-cover"[^>]*src="([^"]+)"/);
if(!oldCover)throw new Error('Academy ebook cover element not found');
hubHtml=hubHtml.replace(oldCover[0],oldCover[0].replace(oldCover[1],'/academia/assets/ebook-cover.webp?v=avanty-course-materials-20261216-1'));
fs.writeFileSync(hubHtmlPath,hubHtml);

// Add art direction and functional feedback without changing the authored curricular text.
fs.appendFileSync(path.join(root,'assets/site.css'), `
/* AVANTY Academy — course atelier, editorial navigation and reading surfaces */
.course-hero{
 display:grid!important;grid-template-columns:minmax(0,1.08fr) minmax(280px,.92fr)!important;
 align-items:center!important;gap:clamp(28px,5vw,76px)!important;
 padding:clamp(66px,8vw,108px) clamp(22px,8vw,120px)!important;
 min-height:620px!important;background:
 linear-gradient(105deg,rgba(12,12,14,.97),rgba(12,12,14,.87) 47%,rgba(12,12,14,.48)),
 radial-gradient(ellipse at 83% 45%,rgba(116,48,68,.2),transparent 48%)!important;
 border-bottom:1px solid rgba(197,163,106,.19)
}
.course-hero:after{display:none!important}
.course-hero-copy{order:1;max-width:690px}
.course-visual-art{
 order:2;position:relative;display:block;align-self:stretch;min-height:340px;
 margin:0;overflow:hidden;border:1px solid rgba(197,163,106,.35);
 background:#171719;box-shadow:0 25px 65px rgba(0,0,0,.34)
}
.course-visual-art:before{content:"";position:absolute;inset:10px;border:1px solid rgba(235,220,196,.12);z-index:1;pointer-events:none}
.course-visual-art img{display:block;width:100%;height:100%;min-height:340px;object-fit:cover;filter:grayscale(.22) sepia(.18) contrast(1.04);transition:transform .7s ease,filter .45s ease}
.course-visual-art:hover img{transform:scale(1.035);filter:grayscale(0) sepia(.08) contrast(1.06)}
.course-visual-art figcaption{position:absolute;z-index:2;left:16px;right:16px;bottom:16px;padding:12px 14px;background:rgba(14,13,14,.82);border-left:2px solid #b89a70;color:#e0cfb9;font-size:8px;letter-spacing:.18em}
.course-hero h1{font-size:clamp(44px,5.3vw,74px)!important;line-height:1.02!important;text-wrap:balance}
.course-lead{font-size:clamp(19px,2vw,25px)!important}
.course-page .header .nav a.active{color:#e0c39b;border-color:#b89a70}
.academy-course-link{
 display:flex;align-items:center;justify-content:space-between;gap:12px;
 margin-top:18px;padding:12px 0 1px;border-top:1px solid rgba(213,181,139,.16);
 color:#e2c49f;font-size:8px;font-weight:700;letter-spacing:.16em;text-transform:uppercase
}
.academy-course-link span{font:18px Georgia,serif;transition:transform .2s}
.academy-course:hover .academy-course-link span{transform:translate(3px,-2px)}
.study-progress-strip{background:#151416;border-bottom:1px solid rgba(197,163,106,.15)}
.study-progress-inner{width:min(1180px,90%);margin:auto;display:grid;grid-template-columns:auto minmax(120px,1fr) auto auto;align-items:center;gap:22px;padding:18px 0}
.study-progress-inner>div:first-child{display:grid;gap:2px}
.study-progress-number{font:500 25px/1 Georgia,serif;color:#dfbd91}
.study-progress-track{height:5px;overflow:hidden;background:rgba(255,255,255,.1)}
.study-progress-track i{display:block;width:0;height:100%;background:linear-gradient(90deg,#7a3548,#c29b6a);transition:width .3s ease}
.study-progress-count{margin:0;color:#d5c8ba;font-size:10px;white-space:nowrap}
.study-progress-inner>small{color:#89827a;font-size:8px;letter-spacing:.08em}
.lesson-actions{display:flex;align-items:center;gap:12px;margin:18px 0 4px 55px}
.lesson-complete{border:1px solid rgba(185,154,112,.46);background:rgba(185,154,112,.06);padding:9px 12px;color:#d8bd99;font-size:8px;font-weight:700;letter-spacing:.1em;cursor:pointer}
.lesson-complete:hover,.lesson.is-complete .lesson-complete{background:#b89a70;color:#171411;border-color:#b89a70}
.lesson-state{color:#948a7d;font-size:9px}
.study-workspace{border:1px solid rgba(197,163,106,.18);background:linear-gradient(145deg,#171719,#111214);padding:clamp(24px,4vw,42px)!important;margin:40px auto}
.study-workspace-heading{display:grid;grid-template-columns:1fr minmax(230px,.8fr);align-items:end;gap:35px;margin-bottom:24px}
.study-workspace-heading h2{font:400 clamp(31px,4vw,46px)/1.05 Georgia,serif;margin:9px 0 0;color:#eee9df}
.study-workspace-heading h2 i{color:#c58b99}
.study-workspace-heading>p{margin:0;color:#aaa39d;font-size:12px;line-height:1.8}
.study-note-label{display:block;margin:0 0 9px;color:#c5a36a;font-size:9px;letter-spacing:.14em;text-transform:uppercase}
.study-note{display:block;width:100%;min-height:150px;padding:17px 18px;border:1px solid rgba(197,163,106,.25);border-radius:0;background:#0d0f10;color:#eee9df;font:14px/1.8 'DM Sans',Arial,sans-serif;resize:vertical;outline:none}
.study-note:focus{border-color:#c5a36a;box-shadow:0 0 0 2px rgba(197,163,106,.12)}
.study-note::placeholder{color:#77726b}
.study-note-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:14px}
.study-note-actions .button{cursor:pointer}
.study-note-status{color:#999189;font-size:10px}
.study-mode-toggle,.reading-actions button,.reading-actions a{border:1px solid rgba(197,163,106,.35);background:transparent;color:#d4bd9e;padding:11px 14px;font-size:9px;letter-spacing:.11em;text-transform:uppercase;cursor:pointer}
.study-mode-toggle:hover,.reading-actions button:hover,.reading-actions a:hover{background:rgba(197,163,106,.1);border-color:#b89a70}
.reading-shell{background:#111214;color:#e9e2d5;padding:0 0 80px}
.reading-masthead{padding:76px 5vw 46px;background:radial-gradient(ellipse at 80% 40%,rgba(116,48,68,.17),transparent 42%),#151416;border-bottom:1px solid rgba(197,163,106,.16)}
.reading-masthead>*{max-width:1050px;margin-left:auto;margin-right:auto}
.reading-back{display:block;margin-bottom:30px;color:#c5a36a;font-size:9px;letter-spacing:.17em}
.reading-masthead h1{font:400 clamp(40px,6vw,70px)/1.02 Georgia,serif;margin-top:16px;margin-bottom:10px;letter-spacing:-.03em}
.reading-lead{color:#b8ada1;font:italic 19px/1.5 Georgia,serif}
.reading-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.reading-actions a{text-decoration:none;display:inline-flex;align-items:center}
.reading-content{width:min(820px,calc(100% - 42px));margin:58px auto 0;font:17px/1.9 'Newsreader',Georgia,serif;color:#e5ded4}
.reading-content h2{margin:55px 0 16px;padding-top:19px;border-top:1px solid rgba(197,163,106,.2);font:400 34px/1.15 Georgia,serif;color:#efeadf}
.reading-content h3{margin:34px 0 12px;color:#d8bd99;font:500 24px/1.2 Georgia,serif}
.reading-content p{margin:0 0 20px;color:#cfc7bc}
.reading-content strong{color:#f2e8d8}
.reading-content a{color:#d9b789;text-decoration:underline;text-decoration-color:rgba(217,183,137,.4);text-underline-offset:3px}
.reading-content ul{padding-left:24px;color:#cfc7bc;margin:12px 0 24px}
.reading-content li{padding:3px 0}
.reading-content blockquote{margin:28px 0;padding:21px 26px;border-left:2px solid #b89a70;background:rgba(197,163,106,.055);color:#e4d5c1}
.reading-content hr{border:0;border-top:1px solid rgba(197,163,106,.22);margin:34px 0}
.reading-end{width:min(820px,calc(100% - 42px));margin:48px auto 0}
.reading-mode{background:#f2ede3!important;color:#25211e!important}
.reading-mode .reading-shell{background:#f2ede3!important;color:#29241f!important}
.reading-mode .reading-masthead{background:#e8dfd2!important;border-color:#c9bca9}
.reading-mode .reading-masthead h1,.reading-mode .reading-content h2{color:#251e1d}
.reading-mode .reading-content,.reading-mode .reading-content p,.reading-mode .reading-content ul{color:#3a3330}
.reading-mode .reading-content strong{color:#1d1917}
.reading-mode .reading-content blockquote{background:#e9dfd2;color:#3b2f2b}
.reading-mode .study-workspace{background:#e8dfd2;color:#2b2521}
.reading-mode .study-workspace-heading h2{color:#2b2521}
@media(max-width:900px){
 .course-hero{grid-template-columns:1fr!important;padding:66px 6vw!important;min-height:0!important}
 .course-hero-copy{order:1}
 .course-visual-art{order:2;min-height:280px}
 .course-visual-art img{min-height:280px}
 .study-progress-inner{grid-template-columns:auto 1fr;gap:10px 15px}
 .study-progress-count{grid-column:1/-1}
 .study-progress-inner>small{grid-column:2;grid-row:1;text-align:right}
}
@media(max-width:600px){
 .course-hero{padding:52px 20px!important;gap:25px!important}
 .course-hero h1{font-size:clamp(40px,11vw,56px)!important}
 .course-visual-art,.course-visual-art img{min-height:230px}
 .study-progress-inner{width:calc(100% - 36px)}
 .study-progress-inner>small{display:none}
 .lesson-actions{margin-left:0;align-items:flex-start;flex-direction:column;gap:7px}
 .study-workspace{margin:25px 18px;padding:22px!important}
 .study-workspace-heading{grid-template-columns:1fr;gap:10px}
 .study-note-actions{align-items:flex-start;flex-direction:column}
 .reading-masthead{padding:55px 20px 34px}
 .reading-content{margin-top:38px;font-size:16px;line-height:1.82}
 .reading-content h2{font-size:29px;margin-top:43px}
}
@media(prefers-reduced-motion:reduce){
 .course-visual-art img,.study-progress-track i{transition:none}
}
`);

// The shared course-interactions.js owns reading-mode toggles for both course and material pages.
const checks=[];
for(const c of courses){
 checks.push(fs.existsSync(path.join(hub,'formacoes',c.slug,'index.html')));
 checks.push(fs.existsSync(path.join(hub,'materiais',c.materialSlug,'index.html')));
}
if(checks.some(v=>!v))throw new Error('Academy route publishing check failed');
const h=fs.readFileSync(hubHtmlPath,'utf8');
if((h.match(/class="academy-course-link"/g)||[]).length!==3)throw new Error('Academy hub does not link all three published courses');
if(!h.includes('ebook-cover.webp?v=avanty-course-materials-20261216-1'))throw new Error('Academy cover version not updated');
console.log('AVANTY_ACADEMY_COURSES='+courses.length+'/'+courses.length);
console.log('AVANTY_ACADEMY_MATERIALS='+courses.length+'/'+courses.length);
console.log('AVANTY_ACADEMY_HUB_COURSE_LINKS=3/3');
console.log('AVANTY_ACADEMY_PROGRESS_NOTES_READ_MODE=OK');
NODE

# Bump shared CSS cache version on all generated pages after the final design system append.
node <<'NODE'
const fs=require('fs'),path=require('path');
let pages=0;
function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,ent.name);
  if(ent.isDirectory())walk(p);
  else if(ent.name.endsWith('.html')){
   let s=fs.readFileSync(p,'utf8');
   s=s.replace(/href=(["'])\/assets\/site\.css(?:\?[^"']*)?\1/g,'href="/assets/site.css?v=avanty-academy-coursework-20261216-1"');
   fs.writeFileSync(p,s);pages++;
  }
 }
}
walk('public');
if(pages<10)throw new Error('Expected Academy course/material routes in stylesheet cache bust; found '+pages);
console.log('AVANTY_COURSEWORK_CACHE_BUST_PAGES='+pages);
NODE



# AVANTY — visual restoration, original cover recovery and responsive art direction.
# Reconstruct the authentic cover image from the committed source JPEG chunks.
mkdir -p public/academia/assets
cat .cover-source/part-*.b64 | tr -d '\r\n' | base64 --decode > public/academia/assets/ebook-cover-original.jpg
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const coverPath = path.join(root, 'academia/assets/ebook-cover-original.jpg');
const cover = fs.readFileSync(coverPath);
if (cover.length < 5000 || cover[0] !== 0xff || cover[1] !== 0xd8 || cover[cover.length-2] !== 0xff || cover[cover.length-1] !== 0xd9) {
  throw new Error('Original Academy cover failed JPEG integrity validation');
}
const academyPath = path.join(root, 'academia/index.html');
if (!fs.existsSync(academyPath)) throw new Error('Academy page missing from generated site');
let academy = fs.readFileSync(academyPath, 'utf8');
const before = academy;
academy = academy.replace(/src=(["'])\/academia\/assets\/ebook-cover\.webp(?:\?[^"']*)?\1/,
  'src="/academia/assets/ebook-cover-original.jpg?v=avanty-cover-original-20261216-2"');
if (academy === before) throw new Error('Academy cover image reference not found');
academy = academy.replace('width="420" height="598"', 'width="280" height="455"');
academy = academy.replace('</head>',
  '<link rel="preload" as="image" href="/academia/assets/ebook-cover-original.jpg?v=avanty-cover-original-20261216-2">' +
  '<link rel="stylesheet" href="/assets/site.css?v=avanty-art-direction-20261216-3"></head>');
fs.writeFileSync(academyPath, academy);
console.log('ORIGINAL_COVER_RESTORED=' + cover.length);
console.log('ACADEMY_COVER_SOURCE_UPDATED=1');
NODE

cat >> public/assets/site.css <<'CSS'

/* ==========================================================
   AVANTY — EDITORIAL ART DIRECTION / DECEMBER 2026
   Dark graphite · oxblood · warm ivory · aged brass
   ========================================================== */
:root{
  --av-bg:#101112;
  --av-panel:#171719;
  --av-panel-raised:#1d1a1b;
  --av-paper:#eee8dd;
  --av-muted:#b6aea3;
  --av-brass:#c2a27a;
  --av-brass-dim:#8c7255;
  --av-oxblood:#542333;
  --av-line:rgba(194,162,122,.20);
  --av-serif:'Newsreader',Georgia,serif;
  --av-sans:'DM Sans',Arial,sans-serif;
}
html{scroll-behavior:smooth;scroll-padding-top:96px}
body{
  color:var(--av-paper);
  font-family:var(--av-sans);
  font-size:14px;
  line-height:1.75;
  letter-spacing:.006em;
  text-rendering:optimizeLegibility;
  -webkit-font-smoothing:antialiased;
}
::selection{background:#754252;color:#fff}
a:focus-visible,button:focus-visible,input:focus-visible,summary:focus-visible{
  outline:2px solid #d0b18a!important;outline-offset:4px;
}
.topline{height:2px;background:linear-gradient(90deg,#321721 0%,#784453 35%,#c2a27a 76%,#2b1b1a 100%)}
.header{
  background:rgba(15,16,17,.94);
  border-bottom:1px solid rgba(194,162,122,.16);
  box-shadow:0 12px 35px rgba(0,0,0,.18);
  backdrop-filter:blur(16px);
}
.header-inner{min-height:78px;gap:clamp(20px,3vw,42px)}
.header .brand{gap:13px;min-width:210px}
.header .brand-copy strong{font-family:'Newsreader',Georgia,serif;font-size:22px;font-weight:500;letter-spacing:.19em}
.header .brand-copy small{color:#c2a27a;font-size:7px;letter-spacing:.25em}
.nav{gap:clamp(4px,.8vw,12px)}
.nav a{
  padding:11px 10px;
  color:#bdb5aa;
  font-size:9px;
  font-weight:600;
  letter-spacing:.13em;
  border-bottom:1px solid transparent;
  transition:color .2s,border-color .2s,background .2s;
}
.nav a:hover,.nav a.active{color:#e2c69e;border-color:#b7956e}
.nav a.active{background:linear-gradient(180deg,transparent,rgba(194,162,122,.045))}
.menu{border-color:rgba(194,162,122,.38);color:#e9ddcb}
.menu:hover{background:rgba(84,35,51,.3);border-color:#c2a27a}

/* Home — first impression */
.home-hero{
  position:relative;
  isolation:isolate;
  overflow:hidden;
  background:
    radial-gradient(ellipse at 82% 28%,rgba(105,47,65,.25),transparent 34%),
    radial-gradient(ellipse at 0% 100%,rgba(126,99,67,.09),transparent 40%),
    linear-gradient(115deg,#101213 0%,#171416 54%,#101314 100%);
  border-bottom:1px solid rgba(194,162,122,.18);
}
.home-hero:before{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  opacity:.18;
  background-image:
    linear-gradient(rgba(210,185,151,.12) 1px,transparent 1px),
    linear-gradient(90deg,rgba(210,185,151,.12) 1px,transparent 1px);
  background-size:84px 84px;
  mask-image:linear-gradient(90deg,transparent 0%,#000 64%,transparent 100%);
}
.home-hero:after{
  content:"";position:absolute;z-index:-1;right:-210px;top:-290px;
  width:680px;height:680px;border:1px solid rgba(194,162,122,.10);
  border-radius:50%;box-shadow:0 0 0 48px rgba(194,162,122,.025),0 0 0 96px rgba(194,162,122,.018);
  pointer-events:none;
}
.home-hero-shell{
  width:min(1320px,90%);min-height:640px;
  grid-template-columns:minmax(0,1.02fr) minmax(360px,.88fr);
  gap:clamp(34px,5.4vw,84px);
  padding:64px 0 54px;
}
.home-hero-copy{max-width:720px}
.home-overline,.home-kicker,.home-eyebrow{color:#d1b38d}
.home-overline{font-size:8px;letter-spacing:.23em}
.home-kicker{margin-top:34px;color:#bdb3a6;font-size:8px;letter-spacing:.2em}
.home-hero h1{
  max-width:760px;
  margin:22px 0 23px;
  font:400 clamp(62px,7vw,98px)/.94 'Newsreader',Georgia,serif;
  letter-spacing:-.045em;
}
.home-hero h1 em{color:#d4b3b3;font-style:italic}
.home-lead{max-width:555px;color:#c3bbb0;font-size:14px;line-height:1.95}
.home-hero-actions{gap:22px;margin-top:30px}
.home-primary-link{
  min-height:50px;padding:0 19px;
  background:linear-gradient(120deg,#d6bb96,#b5936e);
  border:1px solid #ddc5a2;
  color:#171514!important;
  box-shadow:0 12px 30px rgba(0,0,0,.18);
  letter-spacing:.12em;
}
.home-primary-link:hover{transform:translateY(-2px);box-shadow:0 17px 38px rgba(0,0,0,.3)}
.home-secondary-link{color:#d7c9b8!important;font-size:8px;letter-spacing:.16em}
.home-secondary-link:hover{color:#e8cda7!important}
.home-hero-note{margin-top:29px;color:#9d9589;font-size:9px}
.home-note-rule{background:#b08e68;width:36px}
.home-archive-visual{max-width:510px}
.home-archive-top,.home-archive-index{color:#c9ae88;font-size:7px;letter-spacing:.18em}
.home-archive-frame{
  margin-top:13px;padding:13px;
  background:linear-gradient(140deg,rgba(238,226,207,.18),rgba(255,255,255,.025) 48%,rgba(84,35,51,.10));
  border:1px solid rgba(210,183,145,.43);
  box-shadow:0 28px 76px rgba(0,0,0,.42),0 0 58px rgba(84,35,51,.12);
}
.home-archive-frame:before{inset:9px -9px -9px 9px;border-color:rgba(210,183,145,.24)}
.home-archive-frame img{
  width:100%;aspect-ratio:1.2;object-fit:cover;object-position:center;
  filter:sepia(.16) saturate(.78) contrast(1.08) brightness(.91);
}
.home-archive-seal{
  width:61px;height:61px;right:24px;top:24px;
  border-color:rgba(226,199,158,.72);background:rgba(17,15,15,.9);
  color:#e4c99e;
}
.home-archive-caption{margin-top:16px;color:#eee5d8;font-size:18px}
.home-archive-caption small{font-size:7px;letter-spacing:.14em}
.home-archive-index{margin-top:18px}
.home-hero-bottomline{border-color:rgba(194,162,122,.18);color:#a1988b;font-size:7px;letter-spacing:.18em}
.home-trust-ribbon{background:#151516;border-bottom:1px solid rgba(194,162,122,.15)}
.home-trust-inner{min-height:84px}
.home-trust-inner>div{padding:13px 18px;border-color:rgba(194,162,122,.15)}
.home-trust-inner>div>b{color:#c4a47d;font:italic 18px 'Newsreader',Georgia,serif}
.home-trust-inner>div>span{color:#c3b9ac;font-size:10px}
.home-trust-inner>a{color:#dfc49d;font-size:8px;letter-spacing:.12em}

/* Home — discovery becomes a curated index, not a wall of identical boxes */
.home-explorer{
  padding:clamp(72px,7.5vw,104px) 0 82px;
  background:linear-gradient(180deg,#101213 0%,#151416 100%);
}
.home-section-heading{gap:42px;margin-bottom:31px}
.home-section-heading h2,.home-final-inner h2{
  color:#f1ebe2;
  font:400 clamp(42px,5vw,64px)/1 'Newsreader',Georgia,serif;
  letter-spacing:-.04em;
}
.home-section-heading h2 em,.home-final-inner h2 em{color:#d2afb2}
.home-section-heading>p{max-width:440px;color:#bdb4a9;font-size:12px;line-height:1.95}
.home-discovery-bar{
  gap:13px;margin-bottom:20px;padding:15px;
  border:1px solid rgba(194,162,122,.18);
  background:linear-gradient(100deg,rgba(194,162,122,.055),rgba(255,255,255,.012) 68%,rgba(84,35,51,.075));
}
.home-search-wrap{min-height:47px;border-color:rgba(194,162,122,.26);background:#0f1112}
.home-search-wrap input{font-size:12px}
.home-filter-row{gap:6px}
.home-filter-row button{
  min-height:32px;padding:0 12px;
  border-color:rgba(194,162,122,.19);
  color:#c6bcae;font-size:8px;letter-spacing:.1em;
}
.home-filter-row button:hover,.home-filter-row button[aria-pressed=true]{
  border-color:#c2a27a;background:#c2a27a;color:#171514;
}
.home-topic-meta{margin:19px 0 12px;color:#a99c8b;font-size:7px;letter-spacing:.18em}
.home-topic-meta span:last-child{color:#d5b78e}
.home-topic-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.home-topic-card{
  min-height:286px;padding:23px 23px 18px;
  border:1px solid rgba(194,162,122,.18);
  background:linear-gradient(145deg,#1b1b1c 0%,#141617 73%,#1c1518 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.025);
}
.home-topic-card:before{width:58px;background:linear-gradient(90deg,#d3b58e,transparent)}
.home-topic-card:after{top:10px;right:12px;color:rgba(204,176,139,.055);font-size:124px}
.home-topic-card:hover{
  transform:translateY(-3px);
  border-color:rgba(210,180,139,.52);
  box-shadow:0 18px 42px rgba(0,0,0,.28);
}
.home-topic-card:nth-child(1),.home-topic-card:nth-child(7){
  grid-column:span 2;
  min-height:286px;
  background:radial-gradient(ellipse at 85% 6%,rgba(94,43,58,.20),transparent 45%),linear-gradient(135deg,#201a1b,#151718 78%);
}
.home-topic-card:nth-child(1) h3,.home-topic-card:nth-child(7) h3{font-size:34px}
.home-topic-top{color:#c2a27a;font-size:7px;letter-spacing:.16em}
.home-topic-glyph{color:#d5b7b8;font-size:27px}
.home-topic-card h3{margin:23px 0 10px;color:#f1e9de;font-size:27px;line-height:1.06}
.home-topic-card>p{max-width:470px;color:#c0b8ae;font-size:11px;line-height:1.85}
.home-topic-question{
  max-width:470px;margin:15px 0 16px;padding:10px 13px;
  border-left:2px solid rgba(194,162,122,.62);
  background:linear-gradient(90deg,rgba(194,162,122,.08),rgba(194,162,122,.015));
}
.home-topic-question small{color:#b59872;font-size:7px;letter-spacing:.16em}
.home-topic-question strong{color:#e5d8c6;font:italic 16px/1.3 'Newsreader',Georgia,serif}
.home-topic-card>a{
  padding-top:12px;border-color:rgba(194,162,122,.17);
  color:#d4b68e;font-size:7px;letter-spacing:.14em;
}
.home-topic-card>a span{font-size:15px}
.home-topic-empty{border-color:rgba(194,162,122,.28)}
.home-topic-empty strong{color:#eee4d7;font-size:26px}
.home-explorer-footer{border-color:rgba(194,162,122,.18)}
.home-explorer-footer>span{color:#9e9385;font-size:7px;letter-spacing:.18em}
.home-explorer-footer>a{font-size:8px;letter-spacing:.1em}

/* Home — three intentional routes into the platform */
.home-pathways{padding:clamp(72px,7.5vw,104px) 0;background:#151416}
.home-pathways-heading{margin-bottom:34px}
.home-path-layout{grid-template-columns:minmax(240px,.72fr) minmax(0,1.28fr);gap:13px}
.home-path-tabs{gap:7px}
.home-path-tabs button{
  min-height:94px;padding:16px 17px;
  border-color:rgba(194,162,122,.17);
  background:linear-gradient(110deg,rgba(255,255,255,.025),rgba(255,255,255,.006));
}
.home-path-tabs button>b{font-size:23px}
.home-path-tabs button[aria-selected=true]{
  border-color:rgba(207,176,135,.58);
  background:linear-gradient(105deg,rgba(194,162,122,.13),rgba(84,35,51,.12));
}
.home-path-content{min-height:306px}
.home-path-panel{
  min-height:306px;padding:clamp(25px,4vw,44px);
  border-color:rgba(194,162,122,.24);
  background:radial-gradient(ellipse at 95% 0%,rgba(84,35,51,.22),transparent 46%),linear-gradient(140deg,#201b1c,#141617);
}
.home-panel-index{color:#c3a37b;font-size:7px;letter-spacing:.18em}
.home-path-panel h3{font-size:clamp(29px,3vw,40px);line-height:1.06}
.home-path-panel>p{color:#c0b8ad;font-size:12px;line-height:1.95}
.home-panel-tags span{border-color:rgba(194,162,122,.2);color:#d1c1ad}
.home-panel-link{color:#e0c49b;font-size:8px;letter-spacing:.15em}

/* Home — editorial cards and closing invitation */
.home-pillars{padding:78px 0;background:#101213}
.home-pillars .section-head{margin-bottom:30px}
.home-pillar{
  min-height:210px;padding:24px 22px 20px;
  border:0;border-top:1px solid rgba(194,162,122,.36);
  background:linear-gradient(180deg,rgba(194,162,122,.055),transparent 65%);
  transition:background .2s,border-color .2s,transform .2s;
}
.home-pillar:hover{transform:translateY(-3px);border-top-color:#d0b18a;background:linear-gradient(180deg,rgba(194,162,122,.10),transparent 75%)}
.home-pillar .num{color:#c2a27a;font:italic 18px 'Newsreader',Georgia,serif}
.home-pillar h3{color:#eee7dc;font:500 25px/1.12 'Newsreader',Georgia,serif;margin:17px 0 9px}
.home-pillar p{color:#b9b0a5;font-size:11px;line-height:1.85}
.home-pillar .more{color:#d2b38b;font-size:8px;letter-spacing:.14em}
.home-editorial-note{border-left-color:#b99770;background:rgba(194,162,122,.045);color:#c8beb0}
.home-final-cta{
  padding:clamp(70px,8vw,108px) 0;
  background:radial-gradient(ellipse at 83% 48%,rgba(104,47,66,.27),transparent 45%),linear-gradient(110deg,#191517,#111415);
}
.home-final-inner h2{font-size:clamp(50px,6.3vw,82px)}
.home-final-inner>p{color:#c6bdb2;font-size:13px;line-height:1.95}
.home-final-cta:after{right:8%;color:rgba(194,162,122,.045)}
.home-final-cta .home-secondary-link{color:#d4c7b7!important}
.av-archive-section{padding:78px 0 84px;background:#141516}
.av-archive-head{align-items:end;gap:35px;margin-bottom:30px}
.av-archive-head h2{font:400 clamp(36px,4.6vw,56px)/1.05 'Newsreader',Georgia,serif;color:#eee8de}
.av-archive-head p{max-width:440px;color:#b4aca1;font-size:12px;line-height:1.9}

/* Shared page system — Library, Laboratory and Institution */
.page-head{
  position:relative;isolation:isolate;overflow:hidden;
  padding:clamp(72px,8vw,112px) 0 58px;
  background:radial-gradient(ellipse at 82% 25%,rgba(99,44,62,.24),transparent 40%),linear-gradient(115deg,#151718,#181416 68%,#101213);
  border-bottom:1px solid rgba(194,162,122,.19);
}
.page-head:after{
  content:"";position:absolute;z-index:-1;right:7%;top:16%;
  width:280px;height:280px;border:1px solid rgba(194,162,122,.15);
  border-radius:50%;box-shadow:0 0 0 35px rgba(194,162,122,.025),0 0 0 70px rgba(194,162,122,.018);
}
.page-head h1{
  max-width:920px;margin:18px 0;
  color:#f1eade;font:400 clamp(48px,6.6vw,82px)/.98 'Newsreader',Georgia,serif;
  letter-spacing:-.04em;
}
.page-head h1 em{color:#d3b0b4}
.page-head p{max-width:690px;color:#c1b8ad;font-size:14px;line-height:1.95}
.section{padding:clamp(66px,7.5vw,100px) 0;border-color:rgba(194,162,122,.13)}
.section-head{gap:40px;margin-bottom:35px}
.section h2{font:400 clamp(37px,4.8vw,59px)/1.03 'Newsreader',Georgia,serif;letter-spacing:-.035em}
.section h2 em{color:#d3b0b4}
.section-head>p{color:#b8b0a5;font-size:12px;line-height:1.9}
.card,.article,.source,.portrait-card{
  border-color:rgba(194,162,122,.17);
  background:linear-gradient(145deg,rgba(29,28,29,.96),rgba(18,20,21,.98));
  box-shadow:0 14px 38px rgba(0,0,0,.19);
}
.card{transition:transform .22s,border-color .22s,box-shadow .22s}
.card:hover{transform:translateY(-3px);border-color:rgba(194,162,122,.47);box-shadow:0 20px 44px rgba(0,0,0,.28)}
.card h3,.article h2,.article h3,.portrait-card h3{font-family:'Newsreader',Georgia,serif;color:#eee7dc}
.card p,.article p,.article li,.portrait-card p{color:#bcb3a8;line-height:1.85}
.article{border-left:2px solid rgba(194,162,122,.55);padding:24px;margin:14px 0}
.article strong{color:#d9bc96}
.source{transition:border-color .2s,transform .2s}
.source:hover{border-color:#b99770;transform:translateY(-2px)}
.source b{color:#d0b18a}
.callout{border-left-color:#b99770;background:rgba(194,162,122,.055);color:#d0c5b6}
.portrait{border-color:rgba(194,162,122,.36)}
.search{border-color:rgba(194,162,122,.25);background:#111415}
.search:focus{outline:1px solid rgba(194,162,122,.5);border-color:#c2a27a}
.footer{background:#101112;color:#a99f92}
.footer-inner{border-color:rgba(194,162,122,.17)}
.footer a,.breadcrumbs a{color:#d1b18a}

/* Academy — restore the real publication and give the offer a proper stage */
.academy-hero{
  background:
    radial-gradient(ellipse at 78% 38%,rgba(115,48,69,.28),transparent 38%),
    radial-gradient(ellipse at 15% 95%,rgba(157,122,82,.09),transparent 38%),
    linear-gradient(115deg,#120f12 0%,#1b1518 58%,#101314 100%);
  border-bottom:1px solid rgba(194,162,122,.19);
}
.academy-hero-grid{
  width:min(1280px,90%);min-height:690px;
  grid-template-columns:minmax(0,1.12fr) minmax(280px,.78fr);
  gap:clamp(35px,6vw,88px);
  padding-top:76px;padding-bottom:68px;
}
.academy-kicker{color:#d7b78d;font-size:8px;letter-spacing:.22em}
.academy-edition{color:#a99b89;font-size:8px;letter-spacing:.18em}
.academy-copy h1{
  max-width:720px;color:#f3ede3;
  font:400 clamp(53px,6vw,82px)/.98 'Newsreader',Georgia,serif;
  letter-spacing:-.045em;
}
.academy-copy h1 em{display:block;margin-top:7px;color:#d2adb1;font-style:italic}
.academy-hero-copy{max-width:590px;color:#c8beb2;font-size:13px;line-height:1.95}
.academy-includes{gap:8px}
.academy-includes span{
  padding:7px 10px;border:1px solid rgba(194,162,122,.18);
  background:rgba(255,255,255,.018);color:#d3c1a9;font-size:8px;letter-spacing:.07em;
}
.academy-price-panel{
  padding:18px 19px;
  border:1px solid rgba(194,162,122,.30);
  background:linear-gradient(110deg,rgba(194,162,122,.095),rgba(84,35,51,.13));
  box-shadow:0 16px 38px rgba(0,0,0,.17);
}
.academy-price-label{color:#c7a980;font-size:8px;letter-spacing:.17em}
.academy-price strong{color:#f3eadc;font:400 52px/.9 'Newsreader',Georgia,serif}
.academy-price-note{color:#bdb2a4;font-size:9px}
.academy-primary-cta{
  min-height:46px;padding:0 17px;
  background:linear-gradient(120deg,#d6bb96,#b5936e);
  border:1px solid #ddc5a2;color:#171514;
  font-size:8px;letter-spacing:.12em;
}
.academy-primary-cta:hover{background:#e1c9a5;transform:translateY(-2px)}
.academy-price-footnote{color:#9d9285;font-size:9px}
.academy-visual{
  position:relative;min-height:570px;
  display:flex;align-items:center;justify-content:center;
}
.academy-halo{background:radial-gradient(ellipse,rgba(178,137,105,.20),rgba(84,35,51,.10) 34%,transparent 70%)}
.academy-orbit{border-color:rgba(210,180,140,.25)}
.academy-book-wrap{
  width:clamp(245px,24vw,320px);
  transform:translateY(-2px);
}
.academy-book-wrap:before{background:rgba(0,0,0,.78);filter:blur(48px)}
.academy-book-wrap:after{
  inset:2% -3% -2% 8%;
  border-color:rgba(225,195,153,.42);
  background:linear-gradient(125deg,#f0e5d2,#c3b297 47%,#f2e7d6);
  transform:translate(14px,9px) rotate(3deg);
}
.academy-book-cover{
  display:block!important;width:100%!important;height:auto!important;
  max-height:none!important;object-fit:contain!important;
  border:1px solid rgba(245,229,203,.5);
  box-shadow:0 28px 76px rgba(0,0,0,.58),0 0 36px rgba(213,181,139,.13);
  transform:rotateY(-6deg) rotateZ(-1deg);
}
.academy-visual:hover .academy-book-cover{transform:rotateY(-2deg) rotateZ(0) translateY(-4px)}
.academy-book-stamp{width:82px;height:82px;right:-24px;border-color:rgba(224,192,153,.8);font-size:7px}
.academy-book-caption{color:#eee5d8}
.academy-book-caption small{color:#c3a27a;font-size:7px;letter-spacing:.18em}
.academy-book-caption strong{font:500 16px/1.25 'Newsreader',Georgia,serif}
.academy-visual-index{color:#a79784;font-size:7px;letter-spacing:.18em}
.academy-ribbon{background:#141516;border-color:rgba(194,162,122,.17)}
.academy-ribbon-item{color:#c3b8aa;font-size:9px;letter-spacing:.08em}
.academy-ribbon-item b{color:#d1b18a;font:italic 22px 'Newsreader',Georgia,serif}
.academy-section{background:#101213}
.academy-section-head{gap:38px;margin-bottom:34px}
.academy-overline{color:#c3a27a;font-size:8px;letter-spacing:.2em}
.academy-section-head h2{font:400 clamp(40px,4.8vw,60px)/1.02 'Newsreader',Georgia,serif;color:#f0e8dc}
.academy-section-head h2 em{color:#d1adb1}
.academy-section-intro{color:#bdb3a8;font-size:12px;line-height:1.9}
.academy-course-grid{gap:13px}
.academy-course{
  min-height:345px;padding:24px 23px 20px;
  border:1px solid rgba(194,162,122,.18);
  border-top:2px solid rgba(194,162,122,.53);
  background:radial-gradient(ellipse at 90% 0%,rgba(84,35,51,.15),transparent 46%),linear-gradient(145deg,#1c1b1c,#131617);
  box-shadow:0 16px 38px rgba(0,0,0,.18);
  transition:transform .22s,border-color .22s,box-shadow .22s;
}
.academy-course:hover{transform:translateY(-4px);border-color:rgba(206,174,134,.52);box-shadow:0 22px 48px rgba(0,0,0,.3)}
.academy-course-num{color:#d1b18a;font:italic 22px 'Newsreader',Georgia,serif}
.academy-course-symbol{color:#c4a27b}
.academy-course-label{color:#c09f76;font-size:7px;letter-spacing:.17em}
.academy-course h3{color:#f0e8dc;font:500 28px/1.08 'Newsreader',Georgia,serif}
.academy-course>p:not(.academy-course-label){color:#beb5aa;font-size:11px;line-height:1.85}
.academy-course-foot{border-color:rgba(194,162,122,.16);color:#c3b6a6;font-size:8px}
.academy-course-link{color:#dfc39b;font-size:8px;letter-spacing:.14em}
.academy-course-note{color:#a99e91;font-size:10px;line-height:1.8}
.academy-faq{background:#151416}
.academy-faq-list details{border-color:rgba(194,162,122,.18)}
.academy-faq-list summary{color:#eee5d8}
.academy-faq-list p{color:#bbb1a6}
.academy-close{background:radial-gradient(ellipse at 82% 45%,rgba(104,47,66,.24),transparent 45%),#151416}
.academy-close h2{font:400 clamp(38px,5vw,58px)/1.05 'Newsreader',Georgia,serif}
.academy-close-copy{color:#c1b7ab}
.academy-bottom-mobile{background:rgba(17,18,19,.97);border-top:1px solid rgba(194,162,122,.25)}
.academy-bottom-mobile a{background:#c2a27a;color:#171514}

/* Responsive refinements */
@media(max-width:1000px){
  .header-inner{gap:18px}
  .header .brand{min-width:190px}
  .nav a{padding:10px 7px;font-size:8px}
  .home-hero-shell{grid-template-columns:minmax(0,1fr) minmax(300px,.82fr);min-height:590px;gap:28px}
  .home-hero h1{font-size:clamp(56px,7vw,78px)}
  .academy-hero-grid{grid-template-columns:minmax(0,1fr) minmax(250px,.78fr);gap:28px}
  .academy-visual{min-height:500px}
  .academy-course-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:850px){
  .header-inner{min-height:68px}
  .header .nav{
    top:100%;left:0;right:0;width:100%;margin:0;
    max-height:min(76vh,560px);overflow-y:auto;
    padding:12px 5%;
    grid-template-columns:repeat(2,minmax(0,1fr));
    background:rgba(15,16,17,.99);
    border-bottom:1px solid rgba(194,162,122,.2);
  }
  .header .nav.open{display:grid}
  .header .nav a{min-height:46px;display:flex;align-items:center;gap:8px;padding:12px 10px}
  .header .menu{display:block;min-width:74px;min-height:40px;margin-left:auto}
  .home-hero-shell{grid-template-columns:1fr;min-height:0;padding:68px 0 38px}
  .home-hero-copy{max-width:760px}
  .home-hero h1{max-width:740px;font-size:clamp(58px,9vw,82px)}
  .home-archive-visual{max-width:540px;margin:22px auto 5px}
  .home-topic-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .home-topic-card:nth-child(1),.home-topic-card:nth-child(7){grid-column:span 2}
  .home-path-layout{grid-template-columns:1fr}
  .academy-hero-grid{grid-template-columns:1fr;min-height:0;padding-top:60px;padding-bottom:56px}
  .academy-copy{max-width:760px}
  .academy-visual{min-height:480px;margin-top:12px}
  .academy-book-wrap{width:clamp(230px,44vw,300px)}
  .academy-ribbon-inner{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .header .brand{min-width:0;gap:10px}
  .header .brand-copy strong{font-size:18px}
  .header .brand-copy small{font-size:6px;letter-spacing:.18em}
  .home-hero-shell{width:88%;padding:54px 0 31px}
  .home-kicker{margin-top:25px;font-size:7px;letter-spacing:.12em}
  .home-hero h1{font-size:clamp(49px,13vw,68px);line-height:.97;margin:17px 0}
  .home-lead{font-size:12px;line-height:1.85}
  .home-hero-actions{gap:15px;margin-top:24px}
  .home-primary-link{min-height:46px;padding:0 14px;font-size:8px;gap:13px}
  .home-secondary-link{font-size:7px}
  .home-hero-note{font-size:8px;margin-top:22px}
  .home-archive-visual{width:94%}
  .home-archive-caption{font-size:15px;align-items:flex-start;flex-direction:column;gap:4px}
  .home-archive-caption small{text-align:left}
  .home-hero-bottomline{font-size:6px;letter-spacing:.09em}
  .home-trust-inner{grid-template-columns:repeat(2,minmax(0,1fr))}
  .home-trust-inner>div{padding:11px 12px}
  .home-section-heading{display:block;margin-bottom:26px}
  .home-section-heading>p{margin-top:17px}
  .home-section-heading h2{font-size:clamp(37px,10vw,49px)}
  .home-discovery-bar{padding:11px}
  .home-filter-row button{padding:0 9px;font-size:7px}
  .home-topic-grid{grid-template-columns:1fr;gap:9px}
  .home-topic-card,.home-topic-card:nth-child(1),.home-topic-card:nth-child(7){
    grid-column:auto;min-height:0;padding:20px 18px 17px
  }
  .home-topic-card h3,.home-topic-card:nth-child(1) h3,.home-topic-card:nth-child(7) h3{font-size:25px;margin:18px 0 8px}
  .home-topic-question{margin:13px 0}
  .home-explorer-footer{align-items:flex-start;flex-direction:column}
  .home-pathways{padding:62px 0}
  .home-path-tabs button{min-height:78px}
  .home-path-panel{min-height:0;padding:23px}
  .home-pillars{padding:60px 0}
  .home-pillars .grid{grid-template-columns:1fr;gap:10px}
  .home-pillar{min-height:0;padding:20px 17px}
  .home-final-inner h2{font-size:clamp(45px,12vw,61px)}
  .av-archive-head{display:block}
  .av-archive-head p{margin-top:15px}
  .academy-hero-grid{width:88%;padding-top:50px}
  .academy-copy h1{font-size:clamp(47px,12vw,66px)}
  .academy-hero-copy{font-size:12px}
  .academy-price-panel{display:grid;gap:15px}
  .academy-primary-cta{width:100%;justify-content:center}
  .academy-visual{min-height:430px;margin-top:0}
  .academy-book-wrap{width:min(265px,74vw)}
  .academy-book-stamp{right:-17px;width:70px;height:70px;font-size:6px}
  .academy-course-grid{grid-template-columns:1fr}
  .academy-course{min-height:0;padding:22px 19px}
  .academy-section{padding:60px 0}
  .academy-section-head{display:block}
  .academy-section-intro{margin-top:16px}
}
@media(prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
CSS

node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const version = 'avanty-art-direction-20261216-3';
let pages = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (entry.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8');
      html = html.replace(/href=(["'])\/assets\/site\.css(?:\?[^"']*)?\1/g,
        'href="/assets/site.css?v=' + version + '"');
      if (p.endsWith(path.join('academia','index.html'))) {
        if (!html.includes('/academia/assets/ebook-cover-original.jpg')) {
          throw new Error('Academy cover reference was not preserved');
        }
        // The final stylesheet link must follow the Academy's page-local style block.
        html = html.replace('</head>', '<link rel="stylesheet" href="/assets/site.css?v=' + version + '"></head>');
      }
      fs.writeFileSync(p, html);
      pages++;
    }
  }
}
walk(root);
if (pages < 10) throw new Error('Unexpectedly few generated pages found: ' + pages);
const css = fs.readFileSync(path.join(root,'assets/site.css'),'utf8');
for (const marker of ['AVANTY — EDITORIAL ART DIRECTION','Academy — restore the real publication','Home — first impression']) {
  if (!css.includes(marker)) throw new Error('Missing visual system marker: ' + marker);
}
console.log('ART_DIRECTION_APPLIED_TO_PAGES=' + pages);
console.log('COVER_FILE_BYTES=' + fs.statSync(path.join(root,'academia/assets/ebook-cover-original.jpg')).size);
console.log('AVANTY_VISUAL_BUILD_OK');
NODE



# AVANTY Living Atlas — inject the new interactive experiences into the original site.
node experiences/inject.js


# Living Atlas quality gate: verify the new interactive bundle before deployment.
node --check public/assets/av-experiences.js
node - <<'NODE'
const fs = require('fs');
const path = require('path');
const pages = [
  ['index.html', 'home-atlas'],
  ['biblioteca/index.html', 'thinker-constellation'],
  ['biblioteca/index.html', 'global-timeline'],
  ['laboratorio/index.html', 'author-comparison'],
  ['laboratorio/index.html', 'economic-observatory'],
  ['laboratorio/index.html', 'systems-causality'],
  ['academia/index.html', 'academy-trilogy-map'],
  ['academia/index.html', 'academy-simulations'],
  ['sobre/index.html', 'editorial-method']
];
for (const [file, marker] of pages) {
  const html = fs.readFileSync(path.join('public', file), 'utf8');
  if (!html.includes('data-av-experience="' + marker + '"')) throw new Error('Missing experience: ' + marker);
}
for (const asset of ['assets/av-experiences.js', 'assets/av-experiences.css']) {
  if (!fs.existsSync(path.join('public', asset))) throw new Error('Missing asset: ' + asset);
}
console.log('AVANTY_LIVING_ATLAS_SYNTAX=OK');
console.log('AVANTY_LIVING_ATLAS_EXPERIENCES=9/9');
NODE


# AVANTY Editorial Atlas — global art-direction pass, applied after every page is generated.
cat >> public/assets/av-experiences.css <<'AV_EDITORIAL_CSS'

/* AVANTY — THE EDITORIAL ATLAS / visual system */
:root{
 --atlas-graphite:#17191a;
 --atlas-graphite-deep:#101213;
 --atlas-wine:#542536;
 --atlas-wine-dark:#351720;
 --atlas-paper:#e9e0d2;
 --atlas-paper-light:#f2ece2;
 --atlas-paper-shadow:#d8cbbb;
 --atlas-ink:#24211f;
 --atlas-ink-soft:#5f5750;
 --atlas-bronze:#c3a37c;
 --atlas-bronze-deep:#987653;
 --atlas-rule:rgba(79,62,48,.22);
 --atlas-serif:'Newsreader',Georgia,'Times New Roman',serif;
 --atlas-sans:'DM Sans',Arial,Helvetica,sans-serif;
}
html{scroll-padding-top:96px}
body{font-family:var(--atlas-sans);text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
::selection{background:var(--atlas-wine);color:var(--atlas-paper)}
a,button,input,select,textarea{-webkit-tap-highlight-color:transparent}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{
 outline:2px solid var(--atlas-bronze)!important;outline-offset:4px!important
}
.topline{height:2px;background:linear-gradient(90deg,var(--atlas-wine-dark),var(--atlas-wine) 48%,var(--atlas-bronze))}
.header{
 background:rgba(17,19,20,.97)!important;
 border-bottom:1px solid rgba(195,163,124,.24)!important;
 box-shadow:0 8px 28px rgba(0,0,0,.12);
 backdrop-filter:blur(12px);
}
.header-inner{min-height:84px}
.header .brand{gap:16px}
.header .brand-mark{border-right:1px solid rgba(195,163,124,.56)!important}
.header .brand-copy strong{font-family:'Marcellus',var(--atlas-serif)!important;letter-spacing:.2em!important}
.header .brand-copy small{color:#c3a37c!important;letter-spacing:.22em!important}
.header .nav a{
 position:relative;color:#c6bfb4;letter-spacing:.14em;
 transition:color .2s ease,border-color .2s ease,background .2s ease;
}
.header .nav a:hover,.header .nav a.active{color:#eee0c9;border-color:var(--atlas-bronze)}
.header .menu{border-color:rgba(195,163,124,.4);letter-spacing:.15em}
.header .menu:hover{background:rgba(84,37,54,.42);border-color:var(--atlas-bronze)}
.footer{
 background:#0e1011!important;
 border-top:1px solid rgba(195,163,124,.26)!important;
}
.footer-inner{border-color:rgba(195,163,124,.2)!important}
.footer a,.breadcrumbs a{color:#d0b18a}
.footer a:hover{color:#f0e5d5}

/* HOME — monumental entrance and alternating editorial spreads */
.home-hero{
 position:relative;isolation:isolate;overflow:hidden;
 min-height:680px;
 background:
  radial-gradient(ellipse at 82% 48%,rgba(84,37,54,.35),transparent 35%),
  linear-gradient(112deg,#111415 0%,#1a1718 58%,#111415 100%)!important;
 border-bottom:1px solid rgba(195,163,124,.28);
}
.home-hero:before{
 content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.16;
 background-image:linear-gradient(rgba(220,199,168,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(220,199,168,.14) 1px,transparent 1px);
 background-size:92px 92px;
 mask-image:linear-gradient(90deg,transparent 0%,#000 48%,transparent 100%);
}
.home-hero:after{
 content:"";position:absolute;z-index:-1;right:-190px;top:-260px;width:650px;height:650px;
 border:1px solid rgba(195,163,124,.16);border-radius:50%;
 box-shadow:0 0 0 42px rgba(195,163,124,.025),0 0 0 86px rgba(195,163,124,.018),0 0 0 130px rgba(195,163,124,.012);
 pointer-events:none;
}
.home-hero-shell{
 position:relative;z-index:1;min-height:640px;
 align-items:center;gap:clamp(38px,6vw,94px);
 padding:clamp(66px,7vw,104px) 0 clamp(50px,6vw,82px);
}
.home-hero-copy{max-width:720px}
.home-overline,.home-kicker,.home-eyebrow{color:#c8a981}
.home-overline{font-size:8px;letter-spacing:.24em}
.home-overline-mark{background:var(--atlas-bronze)}
.home-kicker{margin-top:31px;color:#d1c5b5;font-size:8px;letter-spacing:.2em}
.home-hero h1{
 max-width:760px;margin:22px 0 24px;
 color:#f0e9df;font:400 clamp(62px,7.5vw,104px)/.92 var(--atlas-serif);
 letter-spacing:-.05em;
}
.home-hero h1 em{color:#d2aeb4;font-style:italic}
.home-lead{max-width:570px;color:#c8c0b6;font-size:14px;line-height:1.95}
.home-primary-link{
 background:var(--atlas-bronze)!important;border-color:var(--atlas-bronze)!important;
 color:#171514!important;letter-spacing:.13em;
 transition:background .2s ease,border-color .2s ease,color .2s ease;
}
.home-primary-link:hover{background:#d8bd98!important;border-color:#d8bd98!important}
.home-secondary-link{color:#e0d1ba!important;letter-spacing:.12em}
.home-hero-note{color:#b9aea0}
.home-note-rule{background:var(--atlas-bronze)}
.home-archive-visual{
 position:relative;max-width:520px;padding:15px;
 border:1px solid rgba(195,163,124,.42);
 background:rgba(14,16,17,.55);
 box-shadow:0 28px 75px rgba(0,0,0,.34);
}
.home-archive-visual:before{
 content:"";position:absolute;inset:7px;border:1px solid rgba(195,163,124,.16);pointer-events:none;
}
.home-archive-top,.home-archive-index{
 color:#c4ad8e;font:600 7px/1.5 var(--atlas-sans);letter-spacing:.17em;
}
.home-archive-frame{position:relative;overflow:hidden;background:#d6c7ae}
.home-archive-frame:after{
 content:"";position:absolute;inset:0;pointer-events:none;
 background:linear-gradient(140deg,rgba(20,18,17,.08),rgba(84,37,54,.08));
 mix-blend-mode:multiply;
}
.home-archive-frame img{
 display:block;width:100%;height:auto;aspect-ratio:1.24;object-fit:cover;
 filter:sepia(.16) saturate(.72) contrast(1.04);
 transition:filter .45s ease,transform .7s cubic-bezier(.2,.7,.2,1);
}
.home-archive-visual:hover .home-archive-frame img{filter:sepia(.04) saturate(.92) contrast(1.03);transform:scale(1.025)}
.home-archive-seal{
 border:1px solid rgba(84,37,54,.55)!important;
 background:rgba(233,224,210,.9)!important;color:var(--atlas-wine)!important;
 box-shadow:0 6px 22px rgba(0,0,0,.18);
}
.home-archive-caption{color:#eee5d8}
.home-archive-caption small{color:#bca98e}
.home-archive-index i{background:rgba(195,163,124,.48)}
.home-hero-bottomline{
 border-top:1px solid rgba(195,163,124,.23);
 color:#b4a795;letter-spacing:.16em;
}
.home-trust-ribbon{
 position:relative;background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-bottom:1px solid rgba(93,71,51,.22);
}
.home-trust-inner{max-width:1320px}
.home-trust-inner>div{
 border-right:1px solid rgba(83,65,49,.18);
}
.home-trust-inner>div b{color:var(--atlas-bronze-deep)!important;font:italic 20px var(--atlas-serif)}
.home-trust-inner>div span{color:#4e4740!important;font-size:10px;letter-spacing:.035em}
.home-trust-inner>a{color:var(--atlas-wine)!important;font-size:8px;letter-spacing:.12em}
.home-explorer{
 position:relative;isolation:isolate;
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-top:1px solid rgba(255,255,255,.4);
}
.home-explorer:before{
 content:"";position:absolute;inset:0;z-index:-1;opacity:.16;pointer-events:none;
 background-image:radial-gradient(rgba(100,77,55,.22) .55px,transparent .7px);
 background-size:5px 5px;
}
.home-section-heading h2{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.home-section-heading h2 em{color:var(--atlas-wine)!important}
.home-section-heading>p{color:#5e554b!important}
.home-discovery-bar{
 border:1px solid rgba(92,69,48,.2)!important;
 background:rgba(255,255,255,.34)!important;
 box-shadow:0 8px 25px rgba(50,37,25,.045);
}
.home-search-wrap{border-color:rgba(92,69,48,.24)!important;background:rgba(255,255,255,.63)!important}
.home-search-wrap input{color:var(--atlas-ink)!important}
.home-filter-row button{
 border-color:rgba(92,69,48,.24)!important;color:#64594d!important;
 background:transparent!important;
}
.home-filter-row button[aria-pressed=true],.home-filter-row button.active{
 border-color:var(--atlas-wine)!important;background:var(--atlas-wine)!important;color:var(--atlas-paper)!important;
}
.home-topic-grid{
 display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px;
}
.home-topic-card{
 position:relative;min-width:0;min-height:215px;
 display:flex;flex-direction:column;align-items:flex-start;
 padding:24px 25px 21px!important;
 border:1px solid rgba(88,67,47,.2)!important;
 border-radius:0!important;
 background:rgba(247,242,234,.76)!important;
 box-shadow:0 8px 24px rgba(46,34,23,.045)!important;
 color:var(--atlas-ink)!important;
 transition:border-color .22s ease,background .22s ease,box-shadow .22s ease!important;
}
.home-topic-card:nth-child(1),.home-topic-card:nth-child(4){grid-column:span 7;min-height:245px}
.home-topic-card:nth-child(2),.home-topic-card:nth-child(3){grid-column:span 5}
.home-topic-card:nth-child(5),.home-topic-card:nth-child(6){grid-column:span 6}
.home-topic-card:nth-child(7){grid-column:span 12;min-height:180px}
.home-topic-card:before{
 content:"";position:absolute;left:0;top:0;bottom:0;width:2px;
 background:var(--atlas-bronze-deep);opacity:.68;
}
.home-topic-card:hover{
 transform:none!important;border-color:rgba(84,37,54,.48)!important;
 background:#f6f0e6!important;box-shadow:0 13px 32px rgba(46,34,23,.09)!important;
}
.home-topic-top{color:#88745c!important;font-size:8px;letter-spacing:.15em}
.home-topic-meta{color:#8b7962!important;font-size:8px;letter-spacing:.13em}
.home-topic-glyph{color:var(--atlas-wine)!important;font-family:var(--atlas-serif)!important}
.home-topic-card h3{
 color:var(--atlas-ink)!important;font:500 clamp(23px,2.8vw,34px)/1.04 var(--atlas-serif)!important;
 letter-spacing:-.02em;
}
.home-topic-card p{max-width:540px;color:#62594f!important;font-size:12px;line-height:1.8}
.home-topic-question{
 border-left:1px solid var(--atlas-bronze-deep)!important;
 color:var(--atlas-wine)!important;
}
.home-topic-card a,.home-topic-card .more{color:var(--atlas-wine)!important}
.home-explorer-footer{border-top:1px solid rgba(88,67,47,.22);color:#776b5c!important}
.home-pathways{
 background:
  radial-gradient(ellipse at 82% 20%,rgba(84,37,54,.38),transparent 40%),
  linear-gradient(130deg,#141718,#21151a 63%,#111415)!important;
 border-top:1px solid rgba(195,163,124,.22);
 border-bottom:1px solid rgba(195,163,124,.22);
}
.home-pathways-heading h2{color:#f0e8dc!important;font-family:var(--atlas-serif)!important}
.home-pathways-heading p{color:#c0b5a7!important}
.home-path-tabs button{
 border-bottom-color:rgba(195,163,124,.25)!important;color:#c5b9aa!important;
}
.home-path-tabs button[aria-selected=true],.home-path-tabs button.active{
 border-color:var(--atlas-bronze)!important;color:#f0dfc5!important;
}
.home-path-panel{
 border:1px solid rgba(195,163,124,.28)!important;
 background:linear-gradient(140deg,#211a1c,#141718)!important;
}
.home-panel-index{color:#c3a37c!important}
.home-path-panel h3{font-family:var(--atlas-serif)!important;color:#f0e8dc!important}
.home-path-panel p{color:#c0b7ac!important}
.home-panel-tags span{border-color:rgba(195,163,124,.24)!important;color:#d0c0ac!important}
.home-panel-link{color:#e0c398!important}
.home-pillars{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-top:1px solid rgba(93,71,51,.15);
}
.home-pillars .home-section-heading h2{color:var(--atlas-ink)!important}
.home-pillar{
 min-height:210px;padding:24px 23px!important;
 border:1px solid rgba(88,67,47,.2)!important;border-radius:0!important;
 background:rgba(247,242,234,.82)!important;box-shadow:none!important;
}
.home-pillar:hover{transform:none!important;border-color:rgba(84,37,54,.5)!important}
.home-pillar>span,.home-pillar .num{color:var(--atlas-bronze-deep)!important}
.home-pillar h3{color:var(--atlas-ink)!important;font:500 24px/1.1 var(--atlas-serif)!important}
.home-pillar p{color:#655a50!important}
.home-editorial-note{color:#776b5c!important;border-top-color:rgba(88,67,47,.2)!important}
.home-final-cta{
 background:linear-gradient(125deg,#32131f,#542536 56%,#26151b)!important;
 border-top:1px solid rgba(195,163,124,.25);
}
.home-final-inner h2{font-family:var(--atlas-serif)!important;color:#f2e9dc!important}
.home-final-inner>p{color:#d1c3b3!important}
.home-final-cta:after{color:rgba(233,224,210,.055)!important}
.home-final-cta .home-primary-link{background:var(--atlas-paper)!important;border-color:var(--atlas-paper)!important;color:var(--atlas-wine)!important}

/* Shared editorial page openings */
.page-head{
 position:relative;isolation:isolate;overflow:hidden;
 padding:clamp(82px,9vw,124px) 0 68px!important;
 background:
  radial-gradient(ellipse at 83% 35%,rgba(84,37,54,.32),transparent 38%),
  linear-gradient(115deg,#131617,#1c1519 70%,#111415)!important;
 border-bottom:1px solid rgba(195,163,124,.26)!important;
}
.page-head:after{
 content:"";position:absolute;z-index:-1;right:7%;top:14%;width:300px;height:300px;
 border:1px solid rgba(195,163,124,.2);border-radius:50%;
 box-shadow:0 0 0 34px rgba(195,163,124,.027),0 0 0 70px rgba(195,163,124,.018);
}
.page-head .eyebrow{color:#c8a981}
.page-head h1{
 color:#f0e8dc!important;font:400 clamp(48px,6.8vw,84px)/.97 var(--atlas-serif)!important;
 letter-spacing:-.045em;
}
.page-head h1 em{color:#d0aeb3!important}
.page-head p{max-width:700px;color:#c5bcb1!important;font-size:14px;line-height:1.95}
.section h2,.section-head h2{font-family:var(--atlas-serif)}
.section h2 em,.section-head h2 em{color:#c69da5}
.article,.card,.portrait-card,.source,.tool-card,.path-card,.compare-panel{
 border-radius:0!important;
}
.article h2,.article h3,.card h3,.portrait-card h3{font-family:var(--atlas-serif)}
.breadcrumbs{color:#9c9183}

/* LIBRARY — archive gallery and reading room */
.av-library-plate,.av-archive-section{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-top:1px solid rgba(88,67,47,.18)!important;
}
.av-archive-head h2,.av-archive-head h2 em{color:var(--atlas-ink)!important}
.av-archive-head h2 em{font-style:italic;color:var(--atlas-wine)!important}
.av-archive-head p{color:#62594f!important}
.av-library-figure figcaption,.av-archive-figure figcaption{color:var(--atlas-ink)!important}
.av-library-figure figcaption small,.av-archive-figure figcaption small{color:#726555!important}
.av-archive-figure .av-image-trigger{
 border:1px solid rgba(88,67,47,.25)!important;
 background:#d7c9b6!important;
}
.av-archive-figure .av-image-trigger img,.av-library-figure img{
 filter:sepia(.1) saturate(.75) contrast(1.04);
}
.library-tools,.library-filters,.library-status{
 border-color:rgba(88,67,47,.2)!important;
}
.library-filter{
 border:1px solid rgba(88,67,47,.23)!important;
 background:transparent!important;color:#5e554b!important;
}
.library-filter[aria-pressed=true],.library-filter.active{
 background:var(--atlas-wine)!important;color:var(--atlas-paper)!important;border-color:var(--atlas-wine)!important;
}
.portrait-card{
 border:1px solid rgba(88,67,47,.2)!important;
 background:rgba(247,242,234,.88)!important;
 box-shadow:0 10px 28px rgba(54,40,25,.06)!important;
}
.portrait-card h3{color:var(--atlas-ink)!important}
.portrait-card p{color:#655a50!important}
.portrait{border-color:rgba(84,37,54,.42)!important}
.library-empty{color:#766958!important}

/* Living Atlas — distinct paper plates, technical dark instruments */
.av-home-atlas{
 border:1px solid rgba(92,69,48,.23)!important;
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 box-shadow:0 18px 42px rgba(50,37,25,.08)!important;
}
.av-atlas-heading h3{color:var(--atlas-ink)!important}
.av-atlas-heading h3 em{color:var(--atlas-wine)!important}
.av-atlas-heading>p{color:#61584e!important}
.av-atlas-map{
 border:1px solid rgba(92,69,48,.28)!important;
 background:
  radial-gradient(ellipse at 50% 48%,rgba(84,37,54,.18),transparent 57%),
  repeating-linear-gradient(0deg,transparent 0 46px,rgba(233,224,210,.07) 47px 48px),
  repeating-linear-gradient(90deg,transparent 0 46px,rgba(233,224,210,.07) 47px 48px),
  #17191a!important;
}
.av-atlas-detail{
 min-height:0!important;
 border:1px solid rgba(92,69,48,.22)!important;
 background:var(--atlas-paper-light)!important;
}
.av-atlas-detail h4{color:var(--atlas-ink)!important}
.av-atlas-detail>p{color:#62594f!important}
.av-detail-index,.av-detail-question small{color:var(--atlas-bronze-deep)!important}
.av-detail-question{background:rgba(84,37,54,.055)!important;border-left-color:var(--atlas-wine)!important}
.av-detail-question strong{color:var(--atlas-wine)!important}
.av-detail-tags span{border-color:rgba(92,69,48,.2)!important;color:#5d5146!important}
.av-atlas-detail>a{color:var(--atlas-wine)!important;border-bottom-color:rgba(84,37,54,.35)!important}
.av-atlas-footer{color:#756858!important}
.av-catalog-toggle{border-color:rgba(92,69,48,.28)!important;color:var(--atlas-wine)!important}
.av-catalog-toggle:hover{background:rgba(84,37,54,.06)!important}
.av-constellation-section{
 background:
  radial-gradient(ellipse at 50% 40%,rgba(84,37,54,.18),transparent 55%),
  #151819!important;
}
.av-constellation-section .av-feature-head h2{color:#f0e8dc!important}
.av-constellation-section .av-feature-head h2 em{color:#d1abb1!important}
.av-constellation-section .av-feature-head>p{color:#c1b7aa!important}
.av-graph-stage,.av-system-stage,.av-economy-chart-wrap{
 border-color:rgba(195,163,124,.27)!important;
 background:#101314!important;
}
.av-graph-detail{
 border:1px solid rgba(92,69,48,.22)!important;
 background:var(--atlas-paper)!important;
}
.av-graph-detail h3{color:var(--atlas-ink)!important}
.av-graph-detail>p{color:#61584e!important}
.av-graph-detail>small,.av-graph-work small,.av-graph-rel-list>small{color:var(--atlas-bronze-deep)!important}
.av-graph-work{background:rgba(84,37,54,.06)!important;border-left-color:var(--atlas-wine)!important}
.av-graph-work strong{color:var(--atlas-wine)!important}
.av-graph-rel-list b{color:var(--atlas-ink)!important}
.av-graph-rel-list i{color:#71665a!important}
.av-graph-detail>a{color:var(--atlas-wine)!important;border-bottom-color:rgba(84,37,54,.3)!important}
.av-timeline-section{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border:1px solid rgba(92,69,48,.22)!important;
 box-shadow:0 15px 36px rgba(41,31,22,.07)!important;
}
.av-timeline-head h2{color:var(--atlas-ink)!important}
.av-timeline-head h2 em{color:var(--atlas-wine)!important}
.av-timeline-head>p{color:#62594f!important}
.av-timeline-controls{border-color:rgba(92,69,48,.22)!important;background:rgba(255,255,255,.38)!important}
.av-timeline-range-label strong{color:var(--atlas-ink)!important}
.av-timeline-range-label span,.av-timeline-context>span{color:var(--atlas-bronze-deep)!important}
.av-timeline-context p{color:#61584e!important}
.av-timeline-filters button{border-color:rgba(92,69,48,.23)!important;background:transparent!important;color:#62584d!important}
.av-timeline-filters button[aria-pressed=true]{background:var(--atlas-wine)!important;color:var(--atlas-paper)!important;border-color:var(--atlas-wine)!important}
.av-era-block-head strong{color:var(--atlas-ink)!important}
.av-era-block-head small{color:var(--atlas-bronze-deep)!important}
.av-era-events article{
 border-color:rgba(84,37,54,.32)!important;
 background:rgba(255,255,255,.38)!important;
}
.av-event-date{color:var(--atlas-wine)!important}
.av-era-events article span{color:var(--atlas-bronze-deep)!important}
.av-era-events h3{color:var(--atlas-ink)!important}
.av-era-events p{color:#63594f!important}
.av-era-events a{color:var(--atlas-wine)!important}
.av-timeline-compare-output>div{border-color:rgba(92,69,48,.22)!important;background:rgba(255,255,255,.36)!important}
.av-timeline-compare-output>div>small{color:var(--atlas-bronze-deep)!important}
.av-timeline-note{border-color:rgba(92,69,48,.2)!important;color:#726758!important}
.av-timeline-note span{color:var(--atlas-wine)!important}

/* LABORATORY — mineral observatory with paper research plates */
.lab-hero{
 background:
  radial-gradient(ellipse at 82% 25%,rgba(84,37,54,.32),transparent 38%),
  linear-gradient(112deg,#111415,#1c1519 66%,#111415)!important;
}
.lab-hero h1{font-family:var(--atlas-serif)!important}
.lab-hero h1 em,.lab-section-head h2 em,.lab-outro p em{color:#d1abb1!important}
.lab-hero p{color:#c8bfb4!important}
.lab-meta span{border-color:rgba(195,163,124,.26)!important;color:#ddcfbd!important}
.lab-content{background:var(--atlas-paper)!important;color:var(--atlas-ink)!important}
.lab-section-head h2{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.lab-section-head h2 em{color:var(--atlas-wine)!important}
.lab-section-head>p{color:#62594f!important}
.compare-panel,.shelf-panel{
 border:1px solid rgba(92,69,48,.23)!important;
 background:rgba(247,242,234,.78)!important;
 box-shadow:0 12px 30px rgba(50,37,25,.06)!important;
}
.compare-selects label,.glossary-search label,.note-area label{color:var(--atlas-bronze-deep)!important}
.compare-selects select,.glossary-search input,.note-area textarea,.custom-reading input{
 border:1px solid rgba(92,69,48,.28)!important;background:#f4eee4!important;color:var(--atlas-ink)!important;
}
.compare-selects select:focus,.glossary-search input:focus,.note-area textarea:focus,.custom-reading input:focus{
 border-color:var(--atlas-wine)!important;box-shadow:0 0 0 3px rgba(84,37,54,.1)!important;
}
.concept-card{
 border:1px solid rgba(92,69,48,.2)!important;
 background:rgba(255,255,255,.42)!important;
}
.concept-card h3{color:var(--atlas-ink)!important}
.concept-card p,.concept-card dd{color:#62594f!important}
.path-card{
 border:1px solid rgba(92,69,48,.22)!important;
 background:linear-gradient(145deg,#f3ede3,#e4d9c9)!important;
 box-shadow:0 8px 22px rgba(50,37,25,.05)!important;
}
.path-card:before{border-color:rgba(84,37,54,.14)!important;box-shadow:0 0 0 22px rgba(84,37,54,.025)!important}
.path-card h3,.path-card h2{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.path-card p{color:#62594f!important}
.path-card:hover{border-color:rgba(84,37,54,.5)!important;transform:none!important}
.av-lab-feature{
 border:1px solid rgba(92,69,48,.22)!important;
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 box-shadow:0 16px 36px rgba(50,37,25,.055)!important;
}
.av-feature-head h2{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.av-feature-head h2 em{color:var(--atlas-wine)!important}
.av-feature-head>p{color:#62594f!important}
.av-eyebrow{color:var(--atlas-bronze-deep)!important}
.av-method-note{
 border-left-color:var(--atlas-wine)!important;
 background:rgba(84,37,54,.055)!important;color:#62594f!important;
}
.av-author-controls,.av-economy-toolbar,.av-system-toolbar,.av-system-builder{
 border-color:rgba(92,69,48,.22)!important;background:rgba(255,255,255,.38)!important;
}
.av-author-controls label,.av-economy-toolbar label,.av-system-toolbar label,.av-system-builder label{
 color:var(--atlas-bronze-deep)!important;
}
.av-author-controls select,.av-economy-toolbar select,.av-economy-toolbar input,.av-system-toolbar select,.av-system-builder input{
 border-color:rgba(92,69,48,.27)!important;background:#f7f1e8!important;color:var(--atlas-ink)!important;
}
.av-versus{color:var(--atlas-wine)!important}
.av-author-modes button,.av-system-layers button,.av-reset{
 border-color:rgba(92,69,48,.25)!important;background:transparent!important;color:#62594f!important;
}
.av-author-modes button[aria-pressed=true],.av-system-layers button[aria-pressed=true]{
 border-color:var(--atlas-wine)!important;background:var(--atlas-wine)!important;color:var(--atlas-paper)!important;
}
.av-author-comparison,.av-system-layout{color:var(--atlas-ink)}
.av-author-pair>article,.av-author-analysis>article{
 border-color:rgba(92,69,48,.22)!important;background:rgba(255,255,255,.45)!important;
}
.av-author-pair h3,.av-author-analysis h3{color:var(--atlas-ink)!important}
.av-author-pair p,.av-author-analysis p{color:#62594f!important}
.av-author-synthesis{background:rgba(84,37,54,.055)!important;color:#62594f!important}
.av-author-synthesis b{color:var(--atlas-wine)!important}
.av-author-sources article p{color:var(--atlas-wine)!important}
.av-author-sources article a{color:var(--atlas-wine)!important}
.av-author-sources article small{color:#71665a!important}
.av-economy-run,.av-system-scenario button{
 background:var(--atlas-wine)!important;border-color:var(--atlas-wine)!important;color:var(--atlas-paper)!important;
}
.av-economy-run:hover,.av-system-scenario button:hover{background:#6b3448!important}
.av-economy-country-list label{color:#62594f!important}
.av-economy-status{color:#62594f!important}
.av-economy-foot{color:#776b5c!important}
.av-economy-foot a{color:var(--atlas-wine)!important}
.av-system-builder button{border-color:rgba(84,37,54,.28)!important;color:var(--atlas-wine)!important;background:rgba(84,37,54,.05)!important}
.av-system-detail{
 border-color:rgba(92,69,48,.23)!important;background:var(--atlas-paper-light)!important;
}
.av-system-detail h3{color:var(--atlas-ink)!important}
.av-system-detail>p{color:#62594f!important}
.av-system-detail>small,.av-system-links>small{color:var(--atlas-bronze-deep)!important}
.av-system-links>span{border-color:rgba(92,69,48,.15)!important;color:#62594f!important}
.av-system-links b{color:var(--atlas-wine)!important}
.av-system-scenario{
 border-color:rgba(92,69,48,.22)!important;background:rgba(255,255,255,.38)!important;
}
.av-system-scenario label{color:var(--atlas-bronze-deep)!important}
.av-system-scenario select{border-color:rgba(92,69,48,.27)!important;background:#f7f1e8!important;color:var(--atlas-ink)!important}
.av-system-scenario p{color:#62594f!important}

/* ACADEMY — a collection of volumes, not a row of generic course cards */
.academy-hero{
 background:
  radial-gradient(ellipse at 78% 43%,rgba(84,37,54,.38),transparent 39%),
  linear-gradient(112deg,#111314,#20151a 62%,#101314)!important;
}
.academy-hero:before{
 opacity:.14!important;
 background-size:92px 92px!important;
}
.academy-hero h1{font-family:var(--atlas-serif)!important}
.academy-hero h1 em{color:#d4b5b2!important}
.academy-hero-copy{color:#d1c5b9!important}
.academy-price-panel{
 border-color:rgba(195,163,124,.48)!important;
 background:linear-gradient(110deg,rgba(84,37,54,.88),rgba(36,19,27,.92))!important;
}
.academy-primary-cta{background:var(--atlas-bronze)!important;color:#171514!important}
.academy-visual{filter:saturate(.8)}
.academy-book-wrap{filter:drop-shadow(0 24px 26px rgba(0,0,0,.28))}
.academy-book-cover{border:1px solid rgba(233,224,210,.28)!important}
.academy-book-stamp{border-color:rgba(195,163,124,.58)!important;background:#21171b!important;color:#e5d3b8!important}
.academy-section{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-top:1px solid rgba(92,69,48,.16)!important;
}
.academy-section-head h2{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.academy-section-head h2 em{color:var(--atlas-wine)!important}
.academy-section-intro{color:#62594f!important}
.academy-course-grid{gap:16px!important}
.academy-course{
 position:relative;min-height:285px!important;padding:26px 25px 22px!important;
 border:1px solid rgba(92,69,48,.22)!important;border-radius:0!important;
 background:linear-gradient(145deg,#f4eee4,#e4d9ca)!important;
 box-shadow:0 10px 26px rgba(54,40,25,.055)!important;
}
.academy-course:before{
 content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--atlas-bronze-deep)
}
.academy-course:hover{transform:none!important;border-color:rgba(84,37,54,.55)!important}
.academy-course-num{color:var(--atlas-bronze-deep)!important;font-family:var(--atlas-serif)!important}
.academy-course h3{color:var(--atlas-ink)!important;font:500 28px/1.06 var(--atlas-serif)!important}
.academy-course p{color:#62594f!important}
.academy-course-label,.academy-course-top{color:var(--atlas-wine)!important}
.academy-course-foot{border-top-color:rgba(92,69,48,.18)!important;color:#74685a!important}
.academy-course a{color:var(--atlas-wine)!important}
.av-academy-map-section{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-bottom:1px solid rgba(92,69,48,.2)!important;
}
.av-academy-feature-head h2{color:var(--atlas-ink)!important}
.av-academy-feature-head h2 em{color:var(--atlas-wine)!important}
.av-academy-feature-head>p{color:#62594f!important}
.av-academy-eyebrow{color:var(--atlas-bronze-deep)!important}
.av-trilogy-track{
 border-color:rgba(92,69,48,.23)!important;
 background:
  radial-gradient(ellipse at 50% 50%,rgba(84,37,54,.1),transparent 62%),
  #e3d8c9!important;
}
.av-trilogy-track>svg path{stroke:rgba(84,37,54,.4)!important}
.av-trilogy-node{
 border-color:rgba(92,69,48,.27)!important;
 background:#f3ede3!important;color:var(--atlas-ink)!important;
}
.av-trilogy-node>small{color:var(--atlas-bronze-deep)!important}
.av-trilogy-node>span{color:var(--atlas-ink)!important}
.av-trilogy-node>i{color:var(--atlas-wine)!important}
.av-trilogy-node.is-active{
 border-color:var(--atlas-wine)!important;
 background:linear-gradient(145deg,#542536,#321720)!important;
}
.av-trilogy-node.is-active>small,.av-trilogy-node.is-active>span,.av-trilogy-node.is-active>i{color:#f0e5d6!important}
.av-trilogy-detail{
 border-color:rgba(84,37,54,.3)!important;
 background:linear-gradient(145deg,#542536,#321720)!important;
}
.av-trilogy-detail h3{color:#f2e7d9!important}
.av-trilogy-detail p{color:#d8c8bd!important}
.av-trilogy-detail>span,.av-trilogy-tags span{color:#e0c39c!important}
.av-trilogy-tags span{border-color:rgba(233,224,210,.2)!important}
.av-trilogy-detail>a{color:#ead0a9!important}
.av-trilogy-note{color:#716658!important}
.av-simulation-section{background:#17191a!important;border-top:1px solid rgba(195,163,124,.2)!important}
.av-simulation-section .av-academy-feature-head h2{color:#f0e8dc!important}
.av-simulation-section .av-academy-feature-head h2 em{color:#d2aeb4!important}
.av-simulation-section .av-academy-feature-head>p{color:#c1b7ab!important}
.av-simulation-list button{
 border-color:rgba(195,163,124,.22)!important;background:rgba(255,255,255,.025)!important;
}
.av-simulation-list button[aria-pressed=true]{
 border-color:var(--atlas-bronze)!important;background:rgba(84,37,54,.42)!important;
}
.av-simulation-stage{
 border-color:rgba(195,163,124,.3)!important;
 background:linear-gradient(145deg,#25181e,#141718)!important;
}
.av-simulation-stage h3{font-family:var(--atlas-serif)!important}
.av-simulation-stage>p{color:#c6bbb0!important}
.av-dilemma-question{border-left-color:var(--atlas-bronze)!important}
.av-dilemma-options button{border-radius:0!important}
.av-dilemma-options button:hover,.av-dilemma-options button.is-selected{
 border-color:var(--atlas-bronze)!important;
}
body.academy .academy-header{
 background:rgba(17,19,20,.97)!important;
 border-bottom:1px solid rgba(195,163,124,.24)!important;
}
body.academy .wordmark strong{font-family:var(--atlas-serif)!important}
body.academy .academy-nav a{letter-spacing:.13em}
body.academy .hero{
 background:
  radial-gradient(ellipse at 76% 38%,rgba(84,37,54,.34),transparent 39%),
  linear-gradient(112deg,#111415,#21171b 64%,#101314)!important;
}
body.academy .hero:after{opacity:.64}
body.academy .hero h1,body.academy .formation h2,body.academy .publication h2,body.academy .method h2{
 font-family:var(--atlas-serif)!important;
}
body.academy .hero-motto{color:#d2b18b!important}
body.academy .manifesto,body.academy .formation,body.academy .publication,body.academy .method{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-color:rgba(92,69,48,.18)!important;
}
body.academy .manifesto h2,body.academy .formation h2,body.academy .publication h2,body.academy .method h2{
 color:var(--atlas-ink)!important;
}
body.academy .manifesto p,body.academy .formation p,body.academy .publication p,body.academy .method p{
 color:#62594f!important;
}
body.academy .manifesto blockquote,body.academy .formation blockquote,body.academy .method blockquote{
 color:var(--atlas-wine)!important;border-color:var(--atlas-wine)!important;
}
body.academy .book-stage{background:#17191a!important}
body.academy .book{box-shadow:0 24px 54px rgba(35,24,18,.24)!important}
body.academy .archive-grid{background:var(--atlas-paper)!important}
body.academy .archive-grid img{filter:sepia(.08) saturate(.8)}
body.academy .academy-footer{
 background:#101213!important;border-top:1px solid rgba(195,163,124,.25)!important;
}
body.academy .academy-footer a{color:#d2b18a!important}
body.academy .academy-header .menu-toggle{border-color:rgba(195,163,124,.38)!important}
.course-hero{
 background:
  radial-gradient(ellipse at 78% 34%,rgba(84,37,54,.3),transparent 40%),
  linear-gradient(112deg,#121516,#1e1719 65%,#101314)!important;
 border-bottom:1px solid rgba(195,163,124,.24)!important;
}
.course-hero h1{font-family:var(--atlas-serif)!important}
.course-hero-copy,.course-lead{color:#c9c0b5!important}
.course-visual-art{filter:saturate(.78)}
.course-page .section,.course-page .course-section{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
}
.course-page h2,.course-page h3{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.course-page p,.course-page li{color:#62594f!important}
.study-note-label{color:var(--atlas-bronze-deep)!important}
.guide-reader{
 color:var(--atlas-ink)!important;
 background:var(--atlas-paper)!important;
 border:1px solid rgba(92,69,48,.2);
 box-shadow:0 16px 42px rgba(54,40,25,.06);
}
.guide-reader h1,.guide-reader h2,.guide-reader h3{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.guide-reader h2{border-bottom:1px solid rgba(92,69,48,.16);padding-bottom:11px}
.guide-reader p,.guide-reader li{color:#62594f!important}
.guide-reader blockquote{border-color:var(--atlas-wine)!important;color:var(--atlas-wine)!important}
.guide-reader .guide-meta{color:var(--atlas-bronze-deep)!important}
.guide-reader .guide-actions a{color:var(--atlas-wine)!important}
.guide-reader .guide-body{border-color:rgba(92,69,48,.22)!important}
.academy-footer{
 background:#101213!important;border-top:1px solid rgba(195,163,124,.22)!important;
}
.academy-footer p{color:#c1b3a0!important}

/* INSTITUTION — architectural restraint and a lighter manifesto spread */
.institution-page{background:var(--atlas-paper)!important;color:var(--atlas-ink)!important}
.institution-hero{
 background:
  radial-gradient(ellipse at 78% 43%,rgba(84,37,54,.32),transparent 36%),
  linear-gradient(112deg,#111415,#1d151a 72%,#111415)!important;
}
.institution-hero h1{font-family:var(--atlas-serif)!important}
.institution-grid{
 background:var(--atlas-paper)!important;
}
.institution-principle{
 border-color:rgba(92,69,48,.2)!important;
 background:rgba(247,242,234,.86)!important;
 box-shadow:0 8px 24px rgba(54,40,25,.055)!important;
}
.institution-principle>span{color:var(--atlas-bronze-deep)!important}
.institution-principle h2{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.institution-principle p{color:#62594f!important}
.institution-principle:hover{transform:none!important;border-color:rgba(84,37,54,.48)!important}
.institution-statement{
 background:linear-gradient(145deg,#f2ece2,#e5dacb)!important;
 border-top:1px solid rgba(92,69,48,.2)!important;
 border-bottom:1px solid rgba(92,69,48,.2)!important;
}
.institution-statement h2,.institution-statement h3{color:var(--atlas-ink)!important;font-family:var(--atlas-serif)!important}
.institution-statement p{color:#62594f!important}
.institution-mark{border-color:rgba(92,69,48,.2)!important}
.institution-cta{
 background:linear-gradient(120deg,#351720,#542536)!important;
 border-top:1px solid rgba(195,163,124,.3)!important;
}
.av-method-section{
 background:var(--atlas-paper)!important;color:var(--atlas-ink)!important;
 border-color:rgba(92,69,48,.2)!important;
}
.av-method-section .av-feature-head h2{color:var(--atlas-ink)!important}
.av-method-section .av-feature-head h2 em{color:var(--atlas-wine)!important}
.av-method-section .av-feature-head>p{color:#62594f!important}
.av-method-rail{background:rgba(92,69,48,.24)!important}
.av-method-progress{background:var(--atlas-wine)!important}
.av-method-steps button{color:#62594f!important}
.av-method-steps button small{
 border-color:rgba(92,69,48,.28)!important;background:#f5efe6!important;color:var(--atlas-wine)!important;
}
.av-method-steps button[aria-pressed=true] small,.av-method-steps button:hover small{
 border-color:var(--atlas-wine)!important;background:var(--atlas-wine)!important;color:var(--atlas-paper)!important;
 box-shadow:0 0 0 5px rgba(84,37,54,.07)!important;
}
.av-method-steps button[aria-pressed=true] span{color:var(--atlas-wine)!important}
.av-method-detail{
 border-color:rgba(92,69,48,.22)!important;background:#f4eee4!important;
}
.av-method-detail h3{color:var(--atlas-ink)!important}
.av-method-detail p{color:#62594f!important}
.av-method-detail>div:first-child>span,.av-method-checks small{color:var(--atlas-bronze-deep)!important}
.av-method-checks{border-color:rgba(92,69,48,.23)!important;background:rgba(84,37,54,.035)!important}
.av-method-checks li{color:#62594f!important}
.av-method-checks li:before{background:var(--atlas-wine)!important}
.av-method-foot{color:#766a5b!important}

/* Image treatment, controls, captions and restrained movement */
.av-image-trigger img,.av-archive-figure img,.portrait img{
 transition:filter .35s ease,transform .55s cubic-bezier(.2,.7,.2,1);
}
.av-image-trigger:hover img,.portrait-card:hover .portrait img{transform:scale(1.018)}
button,.btn,.home-topic-card,.academy-course,.portrait-card,.source,.path-card{
 transition-duration:.2s;
}
@media(max-width:900px){
 .home-hero-shell{grid-template-columns:minmax(0,1fr) minmax(300px,.8fr);gap:30px}
 .home-topic-card:nth-child(n){grid-column:span 6}
 .home-topic-card:nth-child(7){grid-column:span 12}
}
@media(max-width:760px){
 .home-hero{min-height:0}
 .home-hero-shell{grid-template-columns:1fr;min-height:0;padding:68px 0 36px}
 .home-archive-visual{width:min(100%,520px);margin:4px auto 0}
 .home-hero-bottomline{gap:12px;flex-wrap:wrap}
 .home-trust-inner{grid-template-columns:repeat(2,minmax(0,1fr))}
 .home-trust-inner>div{border-bottom:1px solid rgba(83,65,49,.16)}
 .home-topic-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .home-topic-card:nth-child(n){grid-column:span 1;min-height:0;padding:19px 17px!important}
 .home-topic-card:nth-child(1),.home-topic-card:nth-child(7){grid-column:span 2}
 .home-topic-card h3{font-size:25px!important}
 .home-path-panel{padding:22px!important}
 .av-atlas-map{min-height:340px}
 .av-method-steps{grid-template-columns:repeat(4,1fr)}
}
@media(max-width:520px){
 .home-hero h1{font-size:clamp(48px,13vw,68px);line-height:.98}
 .home-lead{font-size:13px}
 .home-trust-inner{grid-template-columns:1fr 1fr}
 .home-trust-inner>a{grid-column:1/-1}
 .home-topic-grid{grid-template-columns:1fr}
 .home-topic-card:nth-child(n){grid-column:1;padding:19px 17px!important}
 .home-topic-card:nth-child(1),.home-topic-card:nth-child(7){grid-column:1}
 .home-archive-caption{align-items:flex-start;flex-direction:column;gap:5px}
 .av-atlas-map{min-height:305px}
 .av-field-node{max-width:120px}
 .av-field-node span{font-size:7px}
 .av-atlas-detail{padding:19px}
 .av-timeline-section{padding:18px!important}
 .av-timeline-controls{padding:13px!important}
 .av-lab-feature{padding:18px!important}
 .av-simulation-stage{padding:18px!important}
 .av-method-detail{padding:18px!important}
 .academy-course-grid{grid-template-columns:1fr!important}
 body.academy .academy-header{padding-inline:18px}
 body.academy .academy-nav{gap:12px}
 .guide-reader{padding:30px 18px 72px!important}
}
@media(prefers-reduced-motion:reduce){
 html{scroll-behavior:auto!important}
 *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
}

/* Preserve semantic hidden states even when a page component has an explicit display rule. */
[hidden]{display:none!important}


/* AVANTY — cohesive graphite system: no full-width paper panels */
:root{
 --atlas-paper:#17191b;
 --atlas-paper-light:#1d2022;
 --atlas-paper-shadow:#101213;
 --atlas-ink:#eee8df;
 --atlas-ink-soft:#b9b0a5;
 --atlas-rule:rgba(195,163,124,.22);
}

/* Major surfaces: one continuous dark institutional environment */
.home-trust-ribbon,.home-explorer,.home-pillars,
.av-library-plate,.av-archive-section,.av-timeline-section,
.lab-content,.av-lab-feature,
.academy-section,.av-academy-map-section,
.av-method-section,.institution-statement{
 background:linear-gradient(145deg,#17191b 0%,#121516 100%)!important;
 color:#eee8df!important;
 border-color:rgba(195,163,124,.2)!important;
 box-shadow:none!important;
}
.home-trust-ribbon{border-top:1px solid rgba(195,163,124,.16)!important}
.home-explorer{border-top:1px solid rgba(195,163,124,.16)!important}
.home-pillars{border-top:1px solid rgba(195,163,124,.16)!important}
.home-trust-inner>div{border-color:rgba(195,163,124,.18)!important}
.home-trust-inner b{color:#c3a37c!important}
.home-trust-inner span,.home-trust-inner>a{color:#d2c8bb!important}

/* Home discovery, map and principles */
.home-explorer .home-section-heading h2,
.home-explorer .home-section-heading h2 em,
.home-explorer .home-topic-meta,
.home-topic-card h3,.home-pillar h3{color:#eee8df!important}
.home-explorer .home-section-heading>p,
.home-topic-card p,.home-pillar p,
.home-topic-card .home-topic-top,.home-topic-card small,
.home-editorial-note{color:#b9b0a5!important}
.home-discovery-bar,.home-search-wrap{
 background:#111416!important;
 border:1px solid rgba(195,163,124,.24)!important;
 box-shadow:none!important;
}
.home-search-wrap input,.home-search-wrap kbd{
 background:transparent!important;color:#eee8df!important;
}
.home-search-wrap input::placeholder{color:#938a80!important}
.home-filter-row button{
 border-color:rgba(195,163,124,.24)!important;
 color:#d0c5b7!important;background:transparent!important;
}
.home-filter-row button[aria-pressed=true],.home-filter-row button.active{
 background:#542536!important;border-color:#987653!important;color:#f0e8dc!important;
}
.home-topic-card,.home-pillar{
 background:linear-gradient(145deg,#1d1f21,#151719)!important;
 color:#eee8df!important;
 border:1px solid rgba(195,163,124,.2)!important;
 box-shadow:0 14px 34px rgba(0,0,0,.18)!important;
}
.home-topic-card:hover,.home-pillar:hover{
 background:linear-gradient(145deg,#282025,#191719)!important;
 border-color:rgba(195,163,124,.46)!important;
}
.home-topic-card .home-topic-question{
 background:rgba(84,37,54,.22)!important;
 border-left:2px solid #987653!important;color:#e5d8ca!important;
}
.home-topic-card a,.home-pillar a{color:#d7b98f!important}
.home-trust-ribbon,.home-explorer,.home-pillars{padding-block:clamp(42px,6vw,78px)!important}

/* Shared research instruments and library plates */
.av-home-atlas{
 background:linear-gradient(145deg,#1c1e20,#131618)!important;
 color:#eee8df!important;border-color:rgba(195,163,124,.24)!important;
 box-shadow:0 18px 42px rgba(0,0,0,.2)!important;
}
.av-atlas-heading h3,.av-atlas-detail h4{color:#eee8df!important}
.av-atlas-heading>p,.av-atlas-detail p,.av-atlas-detail .av-detail-index{color:#b9b0a5!important}
.av-atlas-detail{
 background:linear-gradient(145deg,#202124,#161819)!important;
 border-color:rgba(195,163,124,.24)!important;color:#eee8df!important;
}
.av-detail-question{background:rgba(84,37,54,.24)!important;border-left-color:#b18a62!important}
.av-detail-question small{color:#c3a37c!important}
.av-detail-tags span{background:#1a1c1e!important;border-color:rgba(195,163,124,.24)!important;color:#d7cbbb!important}
.av-atlas-detail>a{color:#dfc39b!important;border-color:rgba(195,163,124,.35)!important}
.av-catalog-toggle{color:#dec49f!important;border-color:rgba(195,163,124,.3)!important}
.av-library-plate,.av-archive-section{color:#eee8df!important}
.library-tools,.library-filters,.library-status{
 background:#151719!important;border-color:rgba(195,163,124,.22)!important;color:#ddd3c6!important;
}
.library-filter{
 background:#17191b!important;color:#c9c0b4!important;border-color:rgba(195,163,124,.24)!important;
}
.library-filter[aria-pressed=true],.library-filter.active{
 background:#542536!important;color:#f0e8dc!important;border-color:#987653!important;
}
.portrait-card{
 background:linear-gradient(145deg,#1d1f21,#141618)!important;
 border-color:rgba(195,163,124,.22)!important;color:#eee8df!important;
}
.portrait-card h3{color:#eee8df!important}
.portrait-card p{color:#b9b0a5!important}

/* Timeline: dark reading surface, readable controls and populated event rows */
.av-timeline-head h2,.av-timeline-head h2 em,
.av-timeline-range-label strong,.av-era-block-head strong,
.av-era-events h3{color:#eee8df!important}
.av-timeline-head>p,.av-timeline-context p,
.av-era-events p,.av-timeline-note{color:#b9b0a5!important}
.av-timeline-controls,.av-timeline-context,
.av-timeline-compare-output>div{
 background:#17191b!important;border-color:rgba(195,163,124,.2)!important;
 color:#e4dbcf!important;box-shadow:none!important;
}
.av-era-events article{
 background:#1d1f21!important;border-color:rgba(195,163,124,.22)!important;
}
.av-era-events article span,.av-era-block-head small,
.av-timeline-context>span,.av-timeline-range-label span{color:#c3a37c!important}
.av-event-date{color:#d7b98f!important}
.av-era-events a,.av-timeline-note span{color:#d7b98f!important}
.av-timeline-filters button{
 background:#17191b!important;color:#d0c5b7!important;
 border-color:rgba(195,163,124,.24)!important;
}
.av-timeline-filters button[aria-pressed=true]{
 background:#542536!important;color:#f0e8dc!important;border-color:#987653!important;
}

/* Laboratory: dark observatory, with dark controls and quiet bronze rules */
.lab-content .lab-section-head h2,.lab-content .lab-section-head h2 em,
.av-lab-feature h2,.av-lab-feature h3,
.av-method-section h2,.av-method-detail h3{color:#eee8df!important}
.lab-content .lab-section-head>p,.av-lab-feature p,
.av-method-section p,.av-method-detail p{color:#b9b0a5!important}
.compare-panel,.shelf-panel,.concept-card,.path-card,
.av-author-controls,.av-economy-toolbar,.av-system-toolbar,.av-system-builder,
.av-author-pair>article,.av-author-analysis>article,
.av-system-detail,.av-system-scenario,.av-graph-detail,
.av-method-detail{
 background:linear-gradient(145deg,#1d1f21,#151719)!important;
 border-color:rgba(195,163,124,.22)!important;
 color:#eee8df!important;box-shadow:0 12px 30px rgba(0,0,0,.16)!important;
}
.concept-card h3,.path-card h2,.path-card h3,
.av-graph-detail h3,.av-system-detail h3{color:#eee8df!important}
.concept-card p,.concept-card dd,.path-card p,
.av-graph-detail>p,.av-system-detail p{color:#b9b0a5!important}
.av-method-steps button{color:#d7cbbb!important}
.av-method-steps button small{
 background:#1b1d1f!important;border-color:rgba(195,163,124,.28)!important;color:#d7b98f!important;
}
.av-method-steps button[aria-pressed=true] small,
.av-method-steps button:hover small{background:#542536!important;color:#f0e8dc!important;border-color:#b18a62!important}
.av-method-steps button[aria-pressed=true] span{color:#e6c99e!important}
.av-method-checks{background:rgba(84,37,54,.2)!important;border-color:rgba(195,163,124,.2)!important}
.av-method-checks li{color:#d2c7ba!important}
.av-method-foot{color:#a9a096!important}

/* Academy: volumes and learning paths stay on the same graphite foundation */
.academy-section,.av-academy-map-section,.av-simulation-section{
 background:linear-gradient(145deg,#17191b,#111415)!important;
 color:#eee8df!important;border-color:rgba(195,163,124,.2)!important;
}
.academy-section h2,.academy-section h3,
.academy-section h2 em,.academy-course h3,
.av-trilogy-detail h3{color:#eee8df!important}
.academy-section-intro,.academy-course p,
.academy-course-foot,.academy-course-note{color:#b9b0a5!important}
.academy-course{
 background:linear-gradient(145deg,#211a1e,#161719)!important;
 border-color:rgba(195,163,124,.25)!important;
 color:#eee8df!important;box-shadow:0 14px 34px rgba(0,0,0,.2)!important;
}
.academy-course:before{opacity:.55}
.academy-course-label,.academy-course-foot span{color:#d7b98f!important}
.academy-course:hover{border-color:#c3a37c!important;background:linear-gradient(145deg,#292026,#18191b)!important}
.av-trilogy-track{
 background:radial-gradient(ellipse at 50% 50%,rgba(84,37,54,.3),transparent 62%),#151719!important;
 border-color:rgba(195,163,124,.24)!important;
}
.av-trilogy-node{
 background:linear-gradient(145deg,#1e2022,#151719)!important;
 border-color:rgba(195,163,124,.24)!important;color:#e8dfd4!important;
}
.av-trilogy-node>span{color:#d8c9b5!important}
.av-trilogy-node.is-active{
 background:linear-gradient(145deg,#542536,#24171d)!important;
 border-color:#c3a37c!important;color:#fff0df!important;
}
.av-trilogy-node.is-active>small,.av-trilogy-node.is-active>span,
.av-trilogy-node.is-active>i{color:#f0e5d6!important}
.av-trilogy-detail{
 background:linear-gradient(145deg,#542536,#321720)!important;
 border-color:rgba(195,163,124,.32)!important;
}
.av-simulation-section .av-simulation-stage,
.av-simulation-section .av-dilemma-result{background:#1b1d1f!important;color:#eee8df!important}

/* Institution page and all remaining editorial paper panels */
.institution-statement{
 background:linear-gradient(145deg,#1d1f21,#141618)!important;
 border-color:rgba(195,163,124,.22)!important;
}
.institution-statement h2,.institution-statement h3{color:#eee8df!important}
.institution-statement p,.institution-principle p{color:#b9b0a5!important}
.institution-principle{background:linear-gradient(145deg,#1b1d1f,#151719)!important;border-color:rgba(195,163,124,.2)!important}
.institution-principle h3{color:#eee8df!important}

/* Every form control uses the site's dark material rather than browser-white defaults */
input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
select,textarea{
 background-color:#151719!important;color:#eee8df!important;
 border-color:rgba(195,163,124,.28)!important;
}
input::placeholder,textarea::placeholder{color:#91887d!important;opacity:1}
input:disabled,select:disabled,textarea:disabled{background:#111314!important;color:#837b73!important;opacity:.8}
select option{background:#17191b!important;color:#eee8df!important}

AV_EDITORIAL_CSS

# Load the final visual layer on every generated page, including course and reading pages.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const href = '/assets/av-experiences.css?v=av-editorial-graphite-20261216-2';
let pages = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.html')) {
      let html = fs.readFileSync(file, 'utf8');
      if (!/<\/head>/i.test(html)) throw new Error('HTML head closing tag missing: ' + file);
      html = html.replace(/<link\b[^>]*href=["']\/assets\/av-experiences\.css(?:\?[^"']*)?["'][^>]*>/gi, '');
      html = html.replace(/<\/head>/i, '<link rel="stylesheet" href="' + href + '"></head>');
      fs.writeFileSync(file, html);
      pages++;
    }
  }
}
walk(root);
if (pages < 10) throw new Error('Unexpected HTML page count after Editorial Atlas pass: ' + pages);
const css = fs.readFileSync(path.join(root, 'assets/av-experiences.css'), 'utf8');
let depth = 0;
for (const ch of css) { if (ch === '{') depth++; else if (ch === '}') depth--; if (depth < 0) throw new Error('Editorial CSS has an unmatched closing brace'); }
if (depth !== 0) throw new Error('Editorial CSS has ' + depth + ' unmatched opening braces');
for (const file of ['index.html','biblioteca/index.html','academia/index.html','laboratorio/index.html','sobre/index.html']) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  if (!html.includes('av-editorial-graphite-20261216-2')) throw new Error('Editorial stylesheet not loaded on ' + file);
}
const cover = path.join(root, 'academia/assets/ebook-cover-original.jpg');
if (!fs.existsSync(cover) || fs.statSync(cover).size !== 10287) throw new Error('Original Academy cover integrity check failed');
console.log('AVANTY_EDITORIAL_ATLAS_CSS=OK');
console.log('AVANTY_EDITORIAL_ATLAS_PAGES=' + pages);
console.log('AVANTY_ORIGINAL_COVER=OK');
NODE


# Remove exact duplicate external assets introduced by historical cache-busting passes.
# This keeps one stylesheet/script reference per URL and preserves every page section.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
let pages = 0;
let removed = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(file); continue; }
    if (!entry.name.endsWith('.html')) continue;
    let html = fs.readFileSync(file, 'utf8');
    const seen = new Set();
    html = html.replace(/<link[^>]*>|<script[^>]*src=["'][^"']+["'][^>]*>/gi, tag => {
      const isLink = tag.toLowerCase().startsWith('<link');
      const target = (tag.match(isLink ? /href=["']([^"']+)["']/i : /src=["']([^"']+)["']/i) || [])[1];
      if (!target) return tag;
      const rel = isLink ? ((tag.match(/rel=["']([^"']+)["']/i) || [,''])[1]).toLowerCase() : 'script';
      const key = rel + '|' + target;
      if (seen.has(key)) { removed++; return ''; }
      seen.add(key);
      return tag;
    });
    fs.writeFileSync(file, html);
    pages++;
    const urls = [...html.matchAll(/<link[^>]*>|<script[^>]*src=["'][^"']+["'][^>]*>/gi)].map(m => {
      const tag = m[0], isLink = tag.toLowerCase().startsWith('<link');
      const target = (tag.match(isLink ? /href=["']([^"']+)["']/i : /src=["']([^"']+)["']/i) || [])[1];
      const rel = isLink ? ((tag.match(/rel=["']([^"']+)["']/i) || [,''])[1]).toLowerCase() : 'script';
      return target ? rel + '|' + target : '';
    }).filter(Boolean);
    if (new Set(urls).size !== urls.length) throw new Error('Duplicate asset references remain in ' + file);
  }
}
walk(root);
if (pages < 10) throw new Error('Asset normalization covered too few pages: ' + pages);
console.log('AVANTY_ASSET_DEDUPLICATION=OK pages=' + pages + ' removed=' + removed);
NODE

# AVANTY regression guards: keep the Laboratory research tools and mount one hero artwork.
node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = path.resolve('public');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const lab = read('laboratorio/index.html');
const globalJs = read('assets/av-experiences.js');
const globalCss = read('assets/av-experiences.css');
const homeJs = read('assets/avanty-home.js');
if (!lab.includes('data-av-experience="study-studio"')) throw new Error('Study Studio markup missing from Laboratory');
if (!globalJs.includes('function initStudyStudio()') || !globalJs.includes('initStudyStudio()')) throw new Error('Study Studio initializer missing');
if (!globalCss.includes('.av-studio-tabs') || !globalCss.includes('.av-studio-focus')) throw new Error('Study Studio styles missing');
if (!lab.includes('id="av-studio-tab-compare"') || !lab.includes('aria-controls="av-studio-panel-focus"')) throw new Error('Accessible tab/panel relationships missing');
if (!globalJs.includes("event.key==='ArrowRight'") || !globalJs.includes("event.key==='ArrowLeft'")) throw new Error('Study Studio keyboard tab navigation missing');
if (globalJs.includes('function initHomeMonument()')) throw new Error('Obsolete homepage monument initializer remains in global JS');
if (globalCss.includes('AVANTY HOME — monumental entrance')) throw new Error('Obsolete homepage monument CSS remains in global CSS');
if (!homeJs.includes("hero.querySelector('.home-archive-visual')?.remove();")) throw new Error('Homepage does not explicitly remove its legacy artwork');
if (!homeJs.includes("artwork.className = 'av-home-artwork'")) throw new Error('Primary homepage artwork is missing');
if ((homeJs.match(/artwork\.className\s*=\s*'av-home-artwork'/g) || []).length !== 1) throw new Error('Homepage should create exactly one primary artwork');
console.log('AVANTY_REGRESSION_GUARDS=OK');
NODE
# Syntax checks for the source scripts and built browser assets.
bash -n build.sh
node --check experiences/inject.js
node --check experiences/av-experiences.js
node --check experiences/homepage.js
node --check public/assets/av-experiences.js
node --check public/assets/avanty-home.js
