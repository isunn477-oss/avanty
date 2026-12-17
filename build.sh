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
const assetVersion='avanty-stability-20261217-4';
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
