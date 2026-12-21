'use strict';
// AVANTY — capa do e-book "A Política como Eixo Fundante" no amostrador da Academia.
// Roda depois do overlay visual e ANTES da validação da home aprovada.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve('public');
const src=path.resolve('brand/academy-cover-politica.webp');
const dest=path.join(root,'academia/assets/ebook-cover-approved.webp');
if(!fs.existsSync(src))throw new Error('Academy cover source is missing: brand/academy-cover-politica.webp');
if(!fs.existsSync(path.dirname(dest)))throw new Error('Academy assets directory is missing.');
const bytes=fs.readFileSync(src);
fs.writeFileSync(dest,bytes);
const sha=crypto.createHash('sha1').update(bytes).digest('hex');
const page=path.join(root,'academia/index.html');
let html=fs.readFileSync(page,'utf8');
const re=/<img class="academy-book-cover"[^>]*>/;
if(!re.test(html))throw new Error('Academy cover <img> not found.');
html=html.replace(re,'<img class="academy-book-cover" src="/academia/assets/ebook-cover-approved.webp?v=avanty-cover-politica-20261220" alt="Capa do e-book A Política como Eixo Fundante, AVANTY Academy: templo clássico em pintura editorial" width="800" height="1140" fetchpriority="high" decoding="async">');
fs.writeFileSync(page,html);
console.log('AVANTY_ACADEMY_COVER_SAMPLE=OK sha1='+sha+' bytes='+bytes.length);
