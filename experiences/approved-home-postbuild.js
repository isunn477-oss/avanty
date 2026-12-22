'use strict';
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const crypto=require('node:crypto');
const vm=require('node:vm');

const root=path.resolve('public');
const source=path.join(__dirname,'.avanty-visual-layer');
const version='avanty-approved-zip-home-20261220-3';
const readGzip=name=>zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(source,name),'utf8').trim(),'base64')).toString('utf8');
const home=readGzip('home-index.html.gz.b64');
const css=readGzip('home-redesign.css.gz.b64');
const formationHomeCss=['/* AVANTY_FORMATION_HOME_NAV_V1 */','.nav .formation-nav-link{display:inline-flex;align-items:center;gap:7px}','.nav .formation-nav-icon{display:inline-block;width:15px;height:15px;flex:0 0 15px;fill:none;stroke:currentColor;stroke-width:1.45;stroke-linecap:round;stroke-linejoin:round;opacity:.92}','@media(max-width:760px){.nav .formation-nav-link{justify-content:flex-start}.nav .formation-nav-icon{width:16px;height:16px;flex-basis:16px}}'].join('\n');
const enhancedCss=css+formationHomeCss;
const js=readGzip('home-redesign.js.gz.b64');

if(!fs.existsSync(root))throw new Error('Public build output is missing.');
if((home.match(/<h1\b/gi)||[]).length!==1)throw new Error('Approved homepage must have exactly one H1.');
if(!home.includes('id="explorar"')||!home.includes('id="como-explorar"')||!home.includes('id="nav"'))throw new Error('Approved homepage sections/navigation are incomplete.');
if(!home.includes('/assets/avanty-emblem.svg'))throw new Error('Official AVANTY emblem reference is missing.');
if(!css.includes('@media(max-width:980px)')||!css.includes('@media(max-width:760px)'))throw new Error('Responsive breakpoints are missing.');
if((css.match(/{/g)||[]).length!==(css.match(/}/g)||[]).length)throw new Error('Homepage CSS brace balance failed.');
new vm.Script(js,{filename:'home-redesign.js'});

const required=[
 'biblioteca/index.html',
 'biblioteca/teorias-politicas.html',
 'academia/index.html',
 'laboratorio/index.html',
 'sobre/index.html',
 'metodo/index.html',
 'creditos/index.html'
];
for(const p of required)if(!fs.existsSync(path.join(root,p)))throw new Error('Required original route missing: '+p);

const assets=path.join(root,'assets');
fs.mkdirSync(assets,{recursive:true});
fs.writeFileSync(path.join(assets,'home-redesign.css'),enhancedCss);
fs.writeFileSync(path.join(assets,'home-redesign.js'),js);
let html=home.replace('/assets/home-redesign.css','/assets/home-redesign.css?v='+version)
             .replace('/assets/home-redesign.js','/assets/home-redesign.js?v='+version);
const formationBook='<svg class="formation-nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 3.5h13v17H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z"/><path d="M5 7H3.5M5 12H3.5M5 17H3.5M10 8h7M10 12h7M10 16h5"/></svg>';
const primaryNavStart=html.indexOf('<nav class="nav"');
const primaryNavEnd=primaryNavStart<0?-1:html.indexOf('</nav>',primaryNavStart);
if(primaryNavStart<0||primaryNavEnd<0)throw new Error('Homepage primary navigation element is missing.');
let primaryNav=html.slice(primaryNavStart,primaryNavEnd+6);
function setPrimaryNavLink(href,label,content){
 const anchors=[...primaryNav.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>/gi)];
 const matches=anchors.filter(match=>match[1]===href);
 if(matches.length!==1)throw new Error('Homepage navigation link count mismatch for '+href+': '+matches.length);
 const match=matches[0],openEnd=match[0].indexOf('>')+1;
 const updated=match[0].slice(0,openEnd)+content+'</a>';
 primaryNav=primaryNav.slice(0,match.index)+updated+primaryNav.slice(match.index+match[0].length);
}
setPrimaryNavLink('/','Home','Home');
setPrimaryNavLink('/biblioteca/','Estudos',formationBook+'<span>Estudos</span>');
setPrimaryNavLink('/academia/','University','University');
setPrimaryNavLink('/laboratorio/','Laboratório','Laboratório');
setPrimaryNavLink('/sobre/','Instituição','Instituição');
for(const label of ['Home','Estudos','University','Laboratório','Instituição'])
 if(!primaryNav.includes('>'+label+'</a>') && !(label==='Estudos'&&primaryNav.includes('<span>Estudos</span>')))
  throw new Error('Homepage navigation label audit failed: '+label);
html=html.slice(0,primaryNavStart)+primaryNav+html.slice(primaryNavEnd+6);
html=html.replaceAll('SETE CAMPOS DE INVESTIGAÇÃO','NOVE CAMPOS DE ESTUDO');
if(!html.includes('NOVE CAMPOS DE ESTUDO')||!html.includes('<span>Estudos</span>')||!html.includes('>University</a>'))
 throw new Error('Homepage official navigation or nine-field ticker update failed.');

// The Academy keeps its e-book as part of the trilogy offer. Remove only the
// standalone e-book promotion from the homepage, where it duplicated that offer.
const homepageEbookPattern=/<section class="sec lanc"[\s\S]*?<\/section>/i;
const homepageEbookWasPresent=homepageEbookPattern.test(html);
html=html.replace(homepageEbookPattern,'');
if(/id=["']lanc-t["']|class=["'][^"']*\blanc-cover\b|ebook-cover-approved/.test(html))
 throw new Error('Standalone e-book promotion remains on the homepage.');
if(homepageEbookWasPresent)console.log('AVANTY_HOME_EBOOK_PROMO=REMOVED');
const emblem=path.join(assets,'avanty-emblem.svg');
if(!fs.existsSync(emblem)){
 const brand=path.resolve('brand/avanty-emblem.svg');
 if(!fs.existsSync(brand))throw new Error('Official emblem asset is unavailable.');
 fs.copyFileSync(brand,emblem);
}

const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
if(new Set(ids).size!==ids.length)throw new Error('Duplicate IDs in approved homepage.');
const localLinks=[...html.matchAll(/\bhref=["'](\/[^"'#?]*)(?:#[^"']*)?["']/g)].map(m=>m[1]);
for(const href of localLinks){
 let rel=href==='/'?'index.html':href.replace(/^\//,'');
 if(rel.endsWith('/'))rel+='index.html';
 if(!fs.existsSync(path.join(root,rel)))throw new Error('Broken local homepage link: '+href);
}

fs.writeFileSync(path.join(root,'index.html'),html);

// The visual overlay must have installed the approved Academy cover before this step.
const cover=path.join(root,'academia/assets/ebook-cover-approved.webp');
if(!fs.existsSync(cover))throw new Error('Approved Academy cover was not emitted by the visual overlay.');
const coverBytes=fs.readFileSync(cover);
const coverSha=crypto.createHash('sha1').update(coverBytes).digest('hex');
if(coverSha!=='80c05a2e697662bcda052ba7a862a1a5eff315e4'||coverBytes.length<20000)
 throw new Error('Academy cover checksum/size mismatch: '+coverSha+'/'+coverBytes.length);
const academyPath=path.join(root,'academia/index.html');
let academy=fs.readFileSync(academyPath,'utf8');
if(!academy.includes('academy-book-cover')||!academy.includes('ebook-cover-approved.webp'))
 throw new Error('Academy page is not referencing the approved cover.');
if(!/<style[^>]*id=["']academy-cover-final["']/.test(academy))
 throw new Error('Academy cover visibility stylesheet is missing.');

const htmlFiles=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(e.isFile()&&e.name.endsWith('.html'))htmlFiles.push(f);}}
walk(root);
if(htmlFiles.length<20)throw new Error('Unexpectedly few original site pages: '+htmlFiles.length);
for(const p of required)if(!fs.existsSync(path.join(root,p)))throw new Error('Route was lost during homepage replacement: '+p);
console.log('AVANTY_APPROVED_ZIP_HOME=OK html=1 css=1 js=1 responsive=980/760 local_links='+localLinks.length);
console.log('AVANTY_APPROVED_ACADEMY_COVER=OK sha1='+coverSha+' bytes='+coverBytes.length);
console.log('AVANTY_ORIGINAL_SITE_PRESERVATION=OK internal_html_pages='+htmlFiles.length+' required_routes='+required.length);
