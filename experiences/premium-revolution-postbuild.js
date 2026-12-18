'use strict';
const fs=require('fs'),path=require('path');
const root=path.resolve('public'),assets=path.join(root,'assets');
const cssSource=path.resolve('experiences/premium-revolution.css');
const jsSource=path.resolve('experiences/premium-revolution.js');
if(!fs.existsSync(cssSource)||!fs.existsSync(jsSource))throw new Error('AVANTY premium design sources are missing.');
fs.mkdirSync(assets,{recursive:true});
const version='avanty-premium-20261218-1';
fs.copyFileSync(cssSource,path.join(assets,'avanty-premium.css'));
fs.copyFileSync(jsSource,path.join(assets,'avanty-premium.js'));
let pages=0,headers=0,missing=[];
function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){walk(file);continue;}
  if(!ent.isFile()||!ent.name.endsWith('.html'))continue;
  let html=fs.readFileSync(file,'utf8');
  if(!html.includes('<html'))continue;
  if(!html.includes('avanty-premium.css')){
   html=html.replace('</head>','<link rel="stylesheet" href="/assets/avanty-premium.css?v='+version+'"></head>');
  }
  if(!html.includes('avanty-premium.js')){
   html=html.replace('</body>','<script src="/assets/avanty-premium.js?v='+version+'" defer></script></body>');
  }
  if(!html.includes('avanty-premium.css')||!html.includes('avanty-premium.js'))missing.push(path.relative(root,file));
  if(!html.includes('data-av-premium-version'))html=html.replace('<html','<html data-av-premium-version="'+version+'"');
  fs.writeFileSync(file,html);pages++;
 }
}
walk(root);
if(pages<18)throw new Error('AVANTY premium layer expected on at least 18 HTML routes; found '+pages);
if(missing.length)throw new Error('AVANTY premium assets missing from: '+missing.join(', '));
const css=fs.readFileSync(path.join(assets,'avanty-premium.css'),'utf8');
const js=fs.readFileSync(path.join(assets,'avanty-premium.js'),'utf8');
for(const marker of ['data-av-theme="light"','fn-hero-plate','@media(max-width:390px)','prefers-reduced-motion'])if(!css.includes(marker))throw new Error('Premium CSS check missing '+marker);
for(const marker of ['avanty-visual-theme','fn-theme-toggle','data-av-page','AVANTY'])if(!js.includes(marker))throw new Error('Premium JS check missing '+marker);
console.log('AVANTY_PREMIUM_LAYER=OK pages='+pages+' theme=dark/light responsive=390/680/820/1100');
