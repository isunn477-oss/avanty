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
if(!home.includes('/asset¶»§q«^