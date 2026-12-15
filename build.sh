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
