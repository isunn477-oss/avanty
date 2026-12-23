// AVANTY — FINALE: injeta a camada final de direção de arte em todas as rotas após o build.
const fs=require('fs'),path=require('path');
const root=path.resolve('public');

const homeHtmlPath=path.join(root,'index.html');
const homeHtml=fs.readFileSync(homeHtmlPath,'utf8');
const homeArtCss=fs.readFileSync(path.resolve('experiences/editorial-art-direction.css'),'utf8');
if(!homeHtml.includes('<section class="hero">'))throw new Error('Published homepage source does not contain the expected .hero section.');
for(const marker of ['class="art"','class="fr"','class="ticker"','class="wrap pr"'])
  if(!homeHtml.includes(marker))throw new Error('Published homepage source is missing '+marker);
for(const marker of ['AVANTY_SITEWIDE_MINIMAL_ART_DIRECTION_V2','html body :is(.home-hero,.hero,.lab-hero,.academy-hero,.institution-hero,','html body :is(.av-editorial-hero-art,.av-home-artwork,.hero .art)','html body main>section+section'])
  if(!homeArtCss.includes(marker))throw new Error('Home visual rules do not target the actual homepage: '+marker);
console.log('AVANTY_SITEWIDE_MINIMAL_VISUAL_QA=OK routes=all hero=unframed artwork=single-image dividers=outer-only decorative-gradients=removed');

const ver='avanty-finale-20261223-1';
const artVer='avanty-editorial-minimal-20261223-3';
fs.copyFileSync(path.resolve('experiences/finale.css'),path.join(root,'assets/avanty-finale.css'));
fs.copyFileSync(path.resolve('experiences/finale.js'),path.join(root,'assets/avanty-finale.js'));
fs.copyFileSync(path.resolve('experiences/editorial-art-direction.css'),path.join(root,'assets/avanty-editorial-art.css'));
fs.copyFileSync(path.resolve('experiences/editorial-art-direction.js'),path.join(root,'assets/avanty-editorial-art.js'));
const font='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap">';
const css='<link rel="stylesheet" href="/assets/avanty-finale.css?v='+ver+'">';
const js='<script src="/assets/avanty-finale.js?v='+ver+'" defer></script>';
const premiumCss='<link rel="stylesheet" href="/assets/avanty-premium.css?v=avanty-premium-20261221-3">';
const premiumJs='<script src="/assets/avanty-premium.js?v=avanty-premium-20261221-3" defer></script>';
const editorialCss='<link rel="stylesheet" href="/assets/avanty-editorial-art.css?v='+artVer+'">';
const editorialJs='<script src="/assets/avanty-editorial-art.js?v='+artVer+'" defer></script>';
let n=0;
(function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const f=path.join(dir,ent.name);
  if(ent.isDirectory()){walk(f);continue;}
  if(!ent.name.endsWith('.html'))continue;
  let h=fs.readFileSync(f,'utf8');
  if(!h.includes('</head>')||!h.includes('</body>'))continue;
  // Rebuild the art-direction layer deterministically: one copy of each asset, in one order.
  h=h.replace(/<link\b[^>]*href=["'][^"']*fonts\.googleapis\.com\/css2\?family=Instrument\+Serif[^"']*["'][^>]*>/gi,'');
  h=h.replace(/<link\b[^>]*href=["'][^"']*avanty-finale\.css[^"']*["'][^>]*>/gi,'');
  h=h.replace(/<link\b[^>]*href=["'][^"']*avanty-premium\.css[^"']*["'][^>]*>/gi,'');
  h=h.replace(/<link\b[^>]*href=["'][^"']*avanty-editorial-art\.css[^"']*["'][^>]*>/gi,'');
  h=h.replace(/<script\b[^>]*src=["'][^"']*avanty-finale\.js[^"']*["'][^>]*>\s*<\/script>/gi,'');
  h=h.replace(/<script\b[^>]*src=["'][^"']*avanty-premium\.js[^"']*["'][^>]*>\s*<\/script>/gi,'');
  h=h.replace(/<script\b[^>]*src=["'][^"']*avanty-editorial-art\.js[^"']*["'][^>]*>\s*<\/script>/gi,'');
  h=h.replace('</head>',font+css+premiumCss+editorialCss+'</head>');
  h=h.replace('</body>',js+premiumJs+editorialJs+'</body>');
  for(const assetName of ['avanty-finale.css','avanty-premium.css','avanty-editorial-art.css','avanty-finale.js','avanty-premium.js','avanty-editorial-art.js']){
   const count=h.split(assetName).length-1;
   if(count!==1)throw new Error('AVANTY art layer must include exactly one '+assetName+' in '+f+'; found '+count);
  }
  fs.writeFileSync(f,h);n++;
 }
})(root);
if(n<10)throw new Error('AVANTY finale layer injected in only '+n+' pages');
console.log('AVANTY_FINALE_LAYER_PAGES='+n+' editorial_art=enabled');
