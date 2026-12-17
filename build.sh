#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PARTS="$ROOT/.avanty-overlay"
ARCHIVE="$ROOT/.avanty-overlay.tar.gz"
mkdir -p "$PARTS"
cat "$PARTS"/part-* > "$ARCHIVE"
tar -tzf "$ARCHIVE" >/dev/null
tar -xzf "$ARCHIVE" --strip-components=1 -C "$ROOT"

# Inject the reviewed visual corrections into the route-scoped CSS bundles.
node <<'NODE'
const fs=require('fs'),path=require('path');
const file=path.join(process.cwd(),'experiences/build-theme.js');
const qa=path.join(process.cwd(),'experiences/visual-qa.css');
if(!fs.existsSync(qa))throw new Error('Missing AVANTY visual QA stylesheet');
let s=fs.readFileSync(file,'utf8');
if(!s.includes('const visualQaCss =')){
 const marker="const editorialCss = fs.readFileSync(editorialPath, 'utf8');";
 if(!s.includes(marker))throw new Error('Theme builder stylesheet anchor missing');
 s=s.replace(marker,marker+"\nconst visualQaCss = fs.readFileSync(path.join(source, 'visual-qa.css'), 'utf8');");
 s=s.replace("writeBundle('av-experiences-library.css', [av.library, av.timeline])","writeBundle('av-experiences-library.css', [av.library, av.timeline, visualQaCss])");
 s=s.replace("writeBundle('av-experiences-lab.css', [av.authors, av.economy, av.systems, av.controls, av.study])","writeBundle('av-experiences-lab.css', [av.authors, av.economy, av.systems, av.controls, av.study, visualQaCss])");
}
fs.writeFileSync(file,s);
NODE

# Run the original AVANTY build without replacing the original site.
bash "$ROOT/build.sh" "$@"
# Apply the final visual consistency layer after the legacy overlay has rebuilt route CSS.
node <<'NODE'
const fs=require('fs'),path=require('path');
const root=path.resolve('public/assets');
const patches={
 'editorial-core.css': `
/* AVANTY_QA: COMPACT_SHARED_HEADER_V1 — reduce only the shared top navigation footprint. */
.header .header-inner,.header-inner{min-height:66px!important;gap:22px!important}
.header .brand{gap:12px!important;min-width:160px!important}
.header .brand-mark{width:32px!important;height:32px!important;flex:0 0 32px!important}
.header .brand-mark img{width:32px!important;height:30px!important;object-fit:contain!important}
.header .brand-copy strong{font-size:17px!important;line-height:1.05!important;letter-spacing:.17em!important}
.header .brand-copy small{font-size:7px!important;line-height:1.2!important;letter-spacing:.18em!important}
.header .nav{gap:2px!important}
.header .nav a{padding:9px 10px!important;font-size:9px!important}
.header .nav a .nav-icon svg{width:13px!important;height:13px!important}
.header .menu{padding:7px 10px!important;font-size:9px!important}
@media(max-width:760px){
 .header .header-inner,.header-inner{min-height:60px!important}
 .header .brand-mark{width:29px!important;height:29px!important;flex-basis:29px!important}
 .header .brand-mark img{width:29px!important;height:27px!important}
 .header .brand-copy strong{font-size:16px!important}
 .header .menu{padding:7px 9px!important}
}
`,
 'editorial-atlas.css': `
/* AVANTY_QA: TIMELINE_SURFACE_DARK_V1 — one graphite surface across the chronology. */
.av-timeline-section{background:radial-gradient(ellipse at 85% 0%,rgba(84,37,54,.2),transparent 38%),linear-gradient(145deg,#17191b,#111415)!important;color:#eee8df!important;border:1px solid rgba(195,163,124,.22)!important;box-shadow:0 18px 46px rgba(0,0,0,.18)!important}
.av-timeline-head h2,.av-timeline-head h2 em,.av-timeline-range-label strong,.av-era-block-head strong,.av-era-events h3{color:#eee8df!important}
.av-timeline-head>p,.av-timeline-context p,.av-era-events p,.av-timeline-note{color:#b9b0a5!important}
.av-timeline-controls,.av-timeline-context,.av-timeline-compare-output>div{background:#17191b!important;border-color:rgba(195,163,124,.2)!important;color:#e4dbcf!important;box-shadow:none!important}
.av-timeline-filters button{background:#17191b!important;color:#d0c5b7!important;border-color:rgba(195,163,124,.24)!important}
.av-timeline-filters button[aria-pressed=true]{background:#542536!important;color:#f0e8dc!important;border-color:#987653!important}
.av-era-events article{background:#1d1f21!important;border-color:rgba(195,163,124,.22)!important}
.av-era-events article span,.av-era-block-head small,.av-timeline-context>span,.av-timeline-range-label span{color:#c3a37c!important}
.av-event-date,.av-era-events a,.av-timeline-note span{color:#d7b98f!important}
`,
 'editorial-library.css': `
/* AVANTY_QA: LIBRARY_SURFACE_DARK_V1 — remove mixed paper/graphite contrast. */
.av-library-plate,.av-archive-section{background:radial-gradient(ellipse at 88% 0%,rgba(84,37,54,.18),transparent 38%),linear-gradient(145deg,#17191b,#111415)!important;color:#eee8df!important;border-color:rgba(195,163,124,.22)!important;box-shadow:0 16px 38px rgba(0,0,0,.16)!important}
.av-archive-head h2,.av-archive-head h2 em{color:#eee8df!important}
.av-archive-head h2 em{color:#d1abb1!important}
.av-archive-head p{color:#b9b0a5!important}
.av-library-figure figcaption,.av-archive-figure figcaption{color:#e4dbcf!important}
.av-library-figure figcaption small,.av-archive-figure figcaption small{color:#b9b0a5!important}
.av-archive-figure .av-image-trigger{border-color:rgba(195,163,124,.25)!important;background:#151719!important}
.av-library-plate .library-tools,.av-library-plate .library-filters,.av-library-plate .library-status,.av-archive-section .library-tools,.av-archive-section .library-filters,.av-archive-section .library-status{background:#151719!important;border-color:rgba(195,163,124,.22)!important;color:#ddd3c6!important}
.av-library-plate .library-filter,.av-archive-section .library-filter{background:#17191b!important;color:#c9c0b4!important;border-color:rgba(195,163,124,.24)!important}
.av-library-plate .library-filter[aria-pressed=true],.av-library-plate .library-filter.active,.av-archive-section .library-filter[aria-pressed=true],.av-archive-section .library-filter.active{background:#542536!important;color:#f0e8dc!important;border-color:#987653!important}
.av-library-plate .library-empty,.av-archive-section .library-empty{color:#b9b0a5!important}
`,
 'editorial-lab.css': `
/* AVANTY_QA: LAB_FORMS_DARK_V1 — avoid pale form controls inside graphite research panels. */
.lab-content .compare-selects select,.lab-content .glossary-search input,.lab-content .note-area textarea,.lab-content .custom-reading input,.av-lab-feature input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),.av-lab-feature select,.av-lab-feature textarea{background:#111415!important;color:#eee8df!important;border:1px solid rgba(195,163,124,.26)!important;box-shadow:none!important}
.av-lab-feature input::placeholder,.av-lab-feature textarea::placeholder,.lab-content input::placeholder,.lab-content textarea::placeholder{color:#91887d!important}
.av-lab-feature select option{background:#17191b!important;color:#eee8df!important}
.lab-content .compare-selects label,.lab-content .glossary-search label,.lab-content .note-area label,.av-lab-feature label{color:#c3a37c!important}
.av-author-modes button,.av-system-layers button,.av-reset{border-color:rgba(195,163,124,.24)!important;background:#17191b!important;color:#d0c5b7!important}
.av-author-modes button[aria-pressed=true],.av-system-layers button[aria-pressed=true]{background:#542536!important;color:#f0e8dc!important;border-color:#987653!important}
.av-economy-country-list label,.av-economy-status{color:#d0c5b7!important}
.av-economy-foot{color:#a9a096!important}
.av-economy-foot a,.av-system-links b{color:#d7b98f!important}
.av-system-links>span{border-color:rgba(195,163,124,.2)!important;color:#d0c5b7!important}
.av-author-synthesis{background:rgba(84,37,54,.2)!important;color:#d0c5b7!important}
.av-author-synthesis b{color:#d7b98f!important}
.av-author-sources article p,.av-author-sources article a{color:#d7b98f!important}
.av-author-sources article small{color:#a9a096!important}
`
};
for(const [name,css] of Object.entries(patches)){
 const file=path.join(root,name);
 if(!fs.existsSync(file))throw new Error('Required route stylesheet missing: '+name);
 const current=fs.readFileSync(file,'utf8');
 const marker=css.match(/AVANTY_QA: [A-Z0-9_]+/)[0];
 if(!current.includes(marker))fs.appendFileSync(file,'\n'+css+'\n');
 if(!fs.readFileSync(file,'utf8').includes(marker))throw new Error('Could not apply final visual patch to '+name);
 console.log('AVANTY_STYLE_PATCH='+name);
}
console.log('AVANTY_DARK_SURFACE_CONSISTENCY=OK bundles=3');
const coreCss=fs.readFileSync(path.join(root,'editorial-core.css'),'utf8');
if(!coreCss.includes('AVANTY_QA: COMPACT_SHARED_HEADER_V1'))throw new Error('Compact shared header patch missing from editorial-core.css');
console.log('AVANTY_HEADER_COMPACT=OK desktop=66px mobile=60px');
NODE

# Replace redirect-based Commons image paths with verified direct CDN URLs.
node <<'NODE'
const fs=require('fs'),path=require('path');
const root=path.resolve('public');
const manifestPath=path.join(root,'assets/avanty-image-credits.json');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const urlMap=JSON.parse(fs.readFileSync(path.resolve('experiences/image-url-map.json'),'utf8'));
const replacements=[];
for(const item of manifest.items||[]){
 const direct=urlMap[item.id];
 if(!direct||!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(direct))
  throw new Error('Missing verified direct image URL: '+item.id);
 if(item.local_file)replacements.push([item.local_file,direct]);
 if(item.thumbnail_file)replacements.push([item.thumbnail_file,direct]);
 item.local_file=direct;item.thumbnail_file=direct;
 item.format='Wikimedia Commons · CDN direto verificado';
}
manifest.updated=new Date().toISOString().slice(0,10);
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2));
const school=urlMap.school,world=urlMap['world-map'];
replacements.push(
 ['https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/960px-Raphael_School_of_Athens.jpg',school],
 ['https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg',school],
 ['https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1920px-Raphael_School_of_Athens.jpg',school]
);
function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){walk(file);continue;}
  if(!/\.(html|js|css|json|xml)$/i.test(ent.name))continue;
  let source=fs.readFileSync(file,'utf8');
  for(const [from,to] of replacements)source=source.split(from).join(to);
  source=source.replace(/https:\/\/upload\.wikimedia\.org\/[^"'\s]*Raphael_School_of_Athens\.jpg[^"'\s]*/g,school);
  source=source.replace(/https:\/\/upload\.wikimedia\.org\/[^"'\s]*Map_of_the_world_as_known_to_the_ancients\.jpg[^"'\s]*/g,world);
  source=source.replace(/<link\b[^>]*rel=["']preconnect["'][^>]*upload\.wikimedia\.org[^>]*>/gi,'');
  fs.writeFileSync(file,source);
 }
}
walk(root);
// The generated CSS/JS bundles were updated but their URL version was not.
// Vercel serves /assets with a 7-day cache, so force a new cache key.
const assetVersion='avanty-stability-20261217-6';
let cacheBustedPages=0;
function bumpBundleReferences(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){bumpBundleReferences(file);continue;}
  if(!ent.isFile()||!ent.name.endsWith('.html'))continue;
  let html=fs.readFileSync(file,'utf8');
  const before=html;
  for (const staleVersion of [
   'avanty-route-bundles-20261216-1',
   'avanty-visual-qa-20261217-2',
   'avanty-intellectual-house-20261216-1',
   'avanty-art-direction-20261216-3',
   'avanty-stability-20261217-3',
   'avanty-stability-20261217-4',
   'avanty-stability-20261217-5',
   '20261215-avanty-academy-fix2'
  ]) html=html.replaceAll(staleVersion,assetVersion);
  // Normalize every local stylesheet URL, not only the shared editorial bundles.
  // This prevents one route from mixing cached course/lab CSS with current global styles.
  html=html.replace(/(<link\b[^>]*\bhref=["'])([^"']+?\.css)(?:\?[^"']*)?(["'][^>]*>)/gi,
    (_tag,prefix,href,suffix)=>prefix+href+'?v='+assetVersion+suffix);
  if(html!==before){fs.writeFileSync(file,html);cacheBustedPages++;}
 }
}
bumpBundleReferences(root);
if(cacheBustedPages<10)throw new Error('Expected route bundle cache bust on site pages; changed '+cacheBustedPages);
console.log('AVANTY_ASSET_CACHE_BUST='+assetVersion+' PAGES='+cacheBustedPages);
let checkedHtmlPages=0,siteCssCachePages=0,totalCssLinks=0;
function auditCacheKeys(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){auditCacheKeys(file);continue;}
  if(!ent.isFile()||!ent.name.endsWith('.html'))continue;
  const html=fs.readFileSync(file,'utf8');checkedHtmlPages++;
  if(html.includes('avanty-route-bundles-20261216-1') ||
     html.includes('avanty-visual-qa-20261217-2') ||
     html.includes('avanty-intellectual-house-20261216-1') ||
     html.includes('avanty-art-direction-20261216-3') ||
     html.includes('avanty-stability-20261217-3') ||
     html.includes('avanty-stability-20261217-4') ||
     html.includes('avanty-stability-20261217-5') ||
     html.includes('20261215-avanty-academy-fix2'))
    throw new Error('Stale CSS/JS cache key remains in '+path.relative(root,file));
  if(html.includes('/assets/site.css?v='+assetVersion))siteCssCachePages++;
  const cssLinks=[...html.matchAll(/<link\b[^>]*href=["']([^"']+\.css(?:\?[^"']*)?)["'][^>]*>/gi)].map(match=>match[1]);
  totalCssLinks+=cssLinks.length;
  const staleCss=cssLinks.filter(href=>!href.endsWith('?v='+assetVersion));
  if(staleCss.length)throw new Error('Stylesheet cache key mismatch in '+path.relative(root,file)+': '+staleCss.join(', '));
 }
}
auditCacheKeys(root);
if(siteCssCachePages<10)throw new Error('Expected global site.css cache refresh on all routes; found '+siteCssCachePages);
console.log('AVANTY_GLOBAL_SITE_CSS_CACHE_BUST=OK PAGES='+siteCssCachePages);
console.log('AVANTY_ALL_LOCAL_CSS_CACHE_BUST=OK LINKS='+totalCssLinks);
console.log('AVANTY_STALE_CACHE_AUDIT=OK HTML_PAGES='+checkedHtmlPages);
const libraryHtml=fs.readFileSync(path.join(root,'biblioteca/index.html'),'utf8');
const laboratoryHtml=fs.readFileSync(path.join(root,'laboratorio/index.html'),'utf8');
const libraryTimelineCount=(libraryHtml.match(/data-av-experience=["']global-timeline["']/g)||[]).length;
const laboratoryTimelineCount=(laboratoryHtml.match(/data-av-experience=["']global-timeline["']/g)||[]).length;
if(libraryTimelineCount!==1)throw new Error('The Library must contain exactly one global timeline; found '+libraryTimelineCount);
if(laboratoryTimelineCount!==0)throw new Error('The Laboratory must not contain the global timeline; found '+laboratoryTimelineCount);
const timelineCss=fs.readFileSync(path.join(root,'assets/av-experiences-library.css'),'utf8');
if(!timelineCss.includes('max-width:1160px')||!timelineCss.includes('width:calc(100% - 56px)'))throw new Error('Timeline proportion rules missing from the Library CSS bundle.');
console.log('AVANTY_SINGLE_TIMELINE=OK library=1 laboratory=0');
console.log('AVANTY_TIMELINE_PROPORTIONS=OK maxWidth=1160px events=2-column');
const darkSurfaceChecks=[
 ['editorial-atlas.css','AVANTY_QA: TIMELINE_SURFACE_DARK_V1'],
 ['editorial-library.css','AVANTY_QA: LIBRARY_SURFACE_DARK_V1'],
 ['editorial-lab.css','AVANTY_QA: LAB_FORMS_DARK_V1']
];
for(const [name,marker] of darkSurfaceChecks){
 const cssFile=path.join(root,'assets',name);
 if(!fs.existsSync(cssFile)||!fs.readFileSync(cssFile,'utf8').includes(marker))
  throw new Error('Dark surface consistency patch missing from '+name);
}
console.log('AVANTY_DARK_SURFACE_CONSISTENCY=OK bundles=3');
const homeHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
const academyHtml=fs.readFileSync(path.join(root,'academia/index.html'),'utf8');
function openingTag(html,tag){const start=html.toLowerCase().indexOf('<'+tag);if(start<0)return '';const end=html.indexOf('>',start);return end<0?'':html.slice(start,end+1);}
function hasClass(html,tag,name){const open=openingTag(html,tag);const m=open.match(/class=["']([^"']*)["']/i);return !!m&&(' '+m[1]+' ').includes(' '+name+' ');}
if(!hasClass(homeHtml,'html','av-home-editorial')) throw new Error('Homepage editorial class must be present in initial HTML.');
if(!hasClass(homeHtml,'body','av-home-editorial')) throw new Error('Homepage layout class must be present before JavaScript runs.');
if((homeHtml.split('class="av-home-artwork"').length-1)!==1) throw new Error('Homepage must contain exactly one hero image.');
if(academyHtml.includes('<section class="av-academy-map-section"')) throw new Error('Duplicate Academy trilogy map remains in generated HTML.');
if((academyHtml.split('<article class="academy-course"').length-1)!==3) throw new Error('Academy must contain exactly three course cards.');
if((academyHtml.split('id="trilogia"').length-1)!==1) throw new Error('Academy trilogy section must exist exactly once.');
console.log('AVANTY_HOMEPAGE_INITIAL_LAYOUT=OK');
console.log('AVANTY_HOMEPAGE_SINGLE_HERO_IMAGE=OK');
console.log('AVANTY_ACADEMY_SINGLE_TRILOGY=OK courses=3');
const jsPath=path.join(root,'assets/av-experiences-library.js');
if(fs.existsSync(jsPath)){
 let js=fs.readFileSync(jsPath,'utf8');
 const old="function applyView(){\n  const w=900/zoom,h=550/zoom,x=(900-w)/2-panX,y=(550-h)/2-panY;\n  svg.setAttribute('viewBox',x+' '+y+' '+w+' '+h);\n }";
 const fixed="function applyView(){\n  const w=900/zoom,h=550/zoom;\n  const maxPanX=Math.max(0,(900-w)/2),maxPanY=Math.max(0,(550-h)/2);\n  panX=Math.max(-maxPanX,Math.min(maxPanX,panX));\n  panY=Math.max(-maxPanY,Math.min(maxPanY,panY));\n  const x=(900-w)/2-panX,y=(550-h)/2-panY;\n  svg.setAttribute('viewBox',x+' '+y+' '+w+' '+h);\n }";
 if(js.includes(old))js=js.replace(old,fixed);
 else if(!js.includes('const maxPanX=Math.max(0,(900-w)/2)'))throw new Error('Could not locate thinker graph pan handler');
 fs.writeFileSync(jsPath,js);
}
const redirects=[];
function scan(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){scan(file);continue;}
  if(!/\.(html|js|css|json|xml)$/i.test(ent.name))continue;
  const source=fs.readFileSync(file,'utf8');
  if(/Special:FilePath/.test(source))redirects.push(path.relative(root,file));
 }
}
scan(root);
if(redirects.length)throw new Error('Wikimedia redirect image references remain: '+redirects.join(', '));
if(Object.keys(urlMap).length!==(manifest.items||[]).length)throw new Error('Direct image URL count does not match manifest');
console.log('AVANTY_DIRECT_CDN_IMAGES='+Object.keys(urlMap).length+'/'+(manifest.items||[]).length);
console.log('AVANTY_WIKIMEDIA_REDIRECTS=0');
console.log('AVANTY_GRAPH_PAN_BOUNDS=OK');
NODE
