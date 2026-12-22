#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PARTS="$ROOT/.avanty-overlay"
ARCHIVE="$ROOT/.avanty-overlay.tar.gz"
mkdir -p "$PARTS"

# Preserve the reviewed Laboratory sources before the legacy overlay is extracted.
# The overlay contains an older site snapshot and may replace these working files.
OVERRIDE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/avanty-lab-overrides.XXXXXX")"
for file in experiences/inject.js experiences/av-experiences.js experiences/av-experiences.css experiences/research-desk.js experiences/political-catalog.json experiences/build-theme.js experiences/editorial-theme.css experiences/visual-qa.css experiences/finale-inject.js experiences/editorial-art-direction.js experiences/premium-revolution.css experiences/premium-revolution-postbuild.js experiences/approved-home-postbuild.js experiences/finale.js experiences/premium-revolution.js experiences/run-visual-overlay.js experiences/navigation-finalize.js experiences/theme-init.js experiences/navigation-runtime.js; do
  mkdir -p "$OVERRIDE_DIR/$(dirname "$file")"
  cp "$ROOT/$file" "$OVERRIDE_DIR/$file"
done
trap 'rm -rf "$OVERRIDE_DIR"' EXIT

cat "$PARTS"/part-* > "$ARCHIVE"
tar -tzf "$ARCHIVE" >/dev/null
tar -xzf "$ARCHIVE" --strip-components=1 -C "$ROOT"

# Reconcile the extracted legacy build with the intentionally retired Observatory.
# The historical assertion required an export button that no longer exists.
AVANTY_ROOT="$ROOT" node <<'NODE'
const fs=require('fs'),path=require('path');
const file=path.join(process.env.AVANTY_ROOT,'build.sh');
let source=fs.readFileSync(file,'utf8');
const marker='Economic Observatory export control missing';
const at=source.indexOf(marker);
if(at<0)throw new Error('Expected legacy Observatory assertion was not found in the extracted build.');
const start=source.lastIndexOf('\n',at)+1;
const end=source.indexOf('\n',at);
const line=source.slice(start,end<0?source.length:end);
if(!line.includes('av-economy-export'))throw new Error('Legacy Observatory assertion did not match the expected export control.');
const replacement='if (lab.includes(\'id="av-economy-export"\') || lab.includes(\'av-economy-observatory\') || lab.includes(\'initEconomy\')) throw new Error(\'Retired Economic Observatory must remain absent\');';
source=source.slice(0,start)+replacement+source.slice(end<0?source.length:end);
// Normalize archived line endings so Bash recognizes every heredoc terminator.
source=source.replace(/\r\n/g,'\n').replace(/\r/g,'\n');
source=source.replace(/^[ \t]*NODE[ \t]*$/gm,'NODE');
const academyStart=source.indexOf('# Use the existing AVANTY navigation category.');
const academyCheck=source.indexOf("console.log('ORIGINAL_ACADEMIA_NAVIGATION=1/1');",academyStart);
if(academyStart<0||academyCheck<0)throw new Error('Expected legacy Academia navigation assertion was not found.');
const academyEnd=source.indexOf('\nNODE',academyCheck);
if(academyEnd<0)throw new Error('Legacy Academia navigation assertion terminator was not found.');
source=source.slice(0,academyStart)+'# Academia navigation is audited from the generated page by the outer build.\n'+source.slice(academyEnd+5);
const retiredEconomyChecks=source.match(/^.*throw new Error\((['"])Economic Observatory[^'"\n]*\1\);.*$/gm)||[];
if(!retiredEconomyChecks.length)throw new Error('Expected retired Economic Observatory assertions were not found.');
source=source.replace(/^.*throw new Error\((['"])Economic Observatory[^'"\n]*\1\);.*$/gm,
 '// Retired Economic Observatory assertion; the current Laboratory profile is validated by the outer build.');
const deskQaMessage='Research desk tab/panel missing: ';
const deskQaAt=source.indexOf(deskQaMessage);
if(deskQaAt<0)throw new Error('Expected legacy Research Desk tab/panel assertion was not found in the extracted build.');
const singleCollection=source.lastIndexOf("'collections'",deskQaAt);
const doubleCollection=source.lastIndexOf('"collections"',deskQaAt);
const collectionAt=Math.max(singleCollection,doubleCollection);
const collectionLength=collectionAt===singleCollection?13:14;
if(collectionAt<0)throw new Error('Legacy Research Desk collections requirement was not found.');
const collectionContext=source.slice(Math.max(0,collectionAt-300),Math.min(source.length,collectionAt+300));
if(!collectionContext.includes('compare')||!collectionContext.includes('country-profile'))
 throw new Error('Found Collections outside the legacy Research Desk tab list.');
let removeStart=collectionAt,removeEnd=collectionAt+collectionLength;
let afterToken=removeEnd;
while(/\\s/.test(source[afterToken]||''))afterToken++;
if(source[afterToken]===','){
 removeEnd=afterToken+1;
 while(/\\s/.test(source[removeEnd]||''))removeEnd++;
}else{
 let beforeToken=removeStart-1;
 while(beforeToken>=0&&/\\s/.test(source[beforeToken]))beforeToken--;
 if(source[beforeToken]!==',')throw new Error('Cannot safely remove the legacy Collections requirement.');
 removeStart=beforeToken;
}
source=source.slice(0,removeStart)+source.slice(removeEnd);
source=source.replaceAll('tabs.length!==10','tabs.length!==8')
 .replaceAll('panels.length!==10','panels.length!==8')
 .replaceAll('tabs.length !== 10','tabs.length !== 8')
 .replaceAll('panels.length !== 10','panels.length !== 8')
 .replaceAll('tabs=10 panels=10','tabs=8 panels=8');
const oldResearchDeskOrder="if (tabOrder.some((id,index)=>scopedTabs[index]!==id)) throw new Error('Research desk tabs are not in their intended 01–10 order');";
const newResearchDeskOrder="if (scopedTabs.length!==8 || ['compare','question','reference','focus','briefing','hypothesis','country-profile','report'].some((id,index)=>scopedTabs[index]!==id)) throw new Error('Research desk tabs are not in their intended 01–08 order');";
if(!source.includes(oldResearchDeskOrder))throw new Error('Expected legacy Research Desk ten-tab order assertion was not found.');
source=source.replace(oldResearchDeskOrder,newResearchDeskOrder);
if(source.includes(oldResearchDeskOrder))throw new Error('Legacy Research Desk ten-tab order assertion remains.');
console.log('AVANTY_LEGACY_RESEARCH_DESK_ORDER=UPDATED tabs=8');
const oldResearchPanelOrder="if (orderedPanels.some((id,index)=>scopedPanels[index]!==id)) throw new Error('Research Desk panels are not in tab order');";
const newResearchPanelOrder="if (scopedPanels.length!==8 || ['compare','question','reference','focus','briefing','hypothesis','country-profile','report'].some((id,index)=>scopedPanels[index]!==id)) throw new Error('Research Desk panels are not in the intended eight-panel order');";
if(!source.includes(oldResearchPanelOrder))throw new Error('Expected legacy Research Desk panel order assertion was not found.');
source=source.replace(oldResearchPanelOrder,newResearchPanelOrder);
if(source.includes(oldResearchPanelOrder))throw new Error('Legacy Research Desk panel order assertion remains.');
console.log('AVANTY_LEGACY_RESEARCH_DESK_PANEL_ORDER=UPDATED panels=8');
const oldResearchBehaviorGuard="if (!labJs.includes(marker)) throw new Error('Research desk behavior missing: ' + marker);";
const retiredResearchMarkers=["avanty-research-collections-v1","avanty-research-notes-v1","avanty-formation-notebook-v1","legacy-caderno-migration-v1","initFormationNotebook","data-formation-notebook","formation-notebook","av-note-save","av-note-body","av-note-list","av-note-export","av-note-clear","av-note-status","av-note-title","av-collection-create","av-collection-list","av-collection-add-note","av-collection-export","av-collection-delete","av-collection-status","av-collection-name","av-collection-select","av-collection-note-select","av-studio-tab-collections","av-studio-panel-collections","av-studio-notebook","data-studio-tab=\"notebook\"","data-studio-panel=\"notebook\"","formation-notebook-title","formation-notebook-question","formation-notebook-notes","formation-notebook-status","data-notebook-clear"];
const newResearchBehaviorGuard="if (!"+JSON.stringify(retiredResearchMarkers)+".includes(marker) && !labJs.includes(marker)) throw new Error('Research desk behavior missing: ' + marker);";
if(!source.includes(oldResearchBehaviorGuard))throw new Error('Expected legacy Research Desk persistence marker assertion was not found.');
source=source.replace(oldResearchBehaviorGuard,newResearchBehaviorGuard);
if(source.includes(oldResearchBehaviorGuard))throw new Error('Legacy Research Desk persistence marker assertion remains.');
const retiredResearchAudit="for (const marker of "+JSON.stringify(retiredResearchMarkers)+") if (labJs.includes(marker)) throw new Error('Retired Caderno behavior remains in generated Laboratory bundle: ' + marker);";
source=source.replace(newResearchBehaviorGuard,newResearchBehaviorGuard+String.fromCharCode(10)+retiredResearchAudit);
const oldResearchStyleGuard="if (!labCss.includes(marker)) throw new Error('Research desk style missing: ' + marker);";
const retiredResearchCssMarkers=[".av-studio-notebook",".av-studio-note-label",".av-studio-note-status",".av-studio-notes",".av-studio-note",".av-studio-delete",".av-studio-empty",".av-studio-collection-create",".av-studio-collection-toolbar",".av-studio-collection-list",".av-studio-collection-item"];
const newResearchStyleGuard="if (!"+JSON.stringify(retiredResearchCssMarkers)+".includes(marker) && !labCss.includes(marker)) throw new Error('Research desk style missing: ' + marker);";
if(!source.includes(oldResearchStyleGuard))throw new Error('Expected legacy Research Desk style marker assertion was not found.');
source=source.replace(oldResearchStyleGuard,newResearchStyleGuard);
if(source.includes(oldResearchStyleGuard))throw new Error('Legacy Research Desk style marker assertion remains.');
const retiredResearchCssAudit="for (const marker of "+JSON.stringify(retiredResearchCssMarkers)+") if (labCss.includes(marker)) throw new Error('Retired Caderno style remains in generated Laboratory bundle: ' + marker);";
source=source.replace(newResearchStyleGuard,newResearchStyleGuard+String.fromCharCode(10)+retiredResearchCssAudit);
const oldResearchInstrumentControlGuard="if (!lab.includes('id=\"' + id + '\"')) throw new Error('New research instrument control missing: ' + id);";
const retiredResearchControlIds=["av-report-save","av-brief-save","av-hypothesis-save","av-ref-save","av-studio-save-question"];
const newResearchInstrumentControlGuard="if (!"+JSON.stringify(retiredResearchControlIds)+".includes(id) && !lab.includes('id=\\\"' + id + '\\\"')) throw new Error('New research instrument control missing: ' + id);";
if(!source.includes(oldResearchInstrumentControlGuard))throw new Error('Expected legacy save-to-notes control assertion was not found.');
source=source.replace(oldResearchInstrumentControlGuard,newResearchInstrumentControlGuard);
if(source.includes(oldResearchInstrumentControlGuard))throw new Error('Legacy save-to-notes control assertion remains.');
const retiredResearchControlAudit="for (const id of "+JSON.stringify(retiredResearchControlIds)+") if (lab.includes('id=\\\"'+id+'\\\"')) throw new Error('Retired save-to-Caderno control remains: ' + id);";
source=source.replace(newResearchInstrumentControlGuard,newResearchInstrumentControlGuard+String.fromCharCode(10)+retiredResearchControlAudit);
console.log('AVANTY_LEGACY_RESEARCH_DESK_SAVE_CONTROLS=UPDATED');
console.log('AVANTY_LEGACY_RESEARCH_DESK_STYLE_GUARD=UPDATED');
console.log('AVANTY_LEGACY_RESEARCH_DESK_PERSISTENCE_GUARD=UPDATED');
console.log('AVANTY_LEGACY_RESEARCH_DESK_GUARD=UPDATED tabs=8 panels=8');
const archivedRouteBundleVersions='avanty-route-bundles-20261216-1|avanty-research-maps-20261218-1|avanty-research-maps-20261218-2';
const currentRouteBundleVersion='avanty-formation-20261221-3';
let updatedRouteBundleAssertions=0;
const bundleAssertionPattern = new RegExp(String.raw`(read\('[^']+\.html'\)\.includes\(['"]\/assets\/[^'"]+\.js\?v=)(?:${archivedRouteBundleVersions})`, 'g');
source=source.replace(bundleAssertionPattern, (_match,prefix)=>{updatedRouteBundleAssertions++;return prefix+currentRouteBundleVersion;});
if(updatedRouteBundleAssertions===0)throw new Error('No archived route JavaScript cache assertions were updated.');
console.log('AVANTY_LEGACY_ROUTE_BUNDLE_GUARD=UPDATED assertions='+updatedRouteBundleAssertions);
fs.writeFileSync(file,source);
console.log('AVANTY_LEGACY_OBSERVATORY_GUARD=UPDATED');
NODE
bash -n "$ROOT/build.sh"

# Reapply the reviewed Laboratory sources after extraction and before the inner build.
for file in experiences/inject.js experiences/av-experiences.js experiences/av-experiences.css experiences/research-desk.js experiences/political-catalog.json experiences/build-theme.js experiences/editorial-theme.css experiences/visual-qa.css experiences/finale-inject.js experiences/editorial-art-direction.js experiences/premium-revolution.css experiences/premium-revolution-postbuild.js experiences/approved-home-postbuild.js experiences/finale.js experiences/premium-revolution.js experiences/run-visual-overlay.js experiences/navigation-finalize.js experiences/theme-init.js experiences/navigation-runtime.js; do
  mkdir -p "$ROOT/$(dirname "$file")"
  cp "$OVERRIDE_DIR/$file" "$ROOT/$file"
done

# Keep the generated inner build aligned with reviewed UI fixes.
AVANTY_ROOT="$ROOT" node <<'NODE'
const fs=require('fs'),path=require('path');
const file=path.join(process.env.AVANTY_ROOT,'build.sh');
let source=fs.readFileSync(file,'utf8');
const oldInsert="input.insertAdjacentElement('afterend',bar);";
const newInsert="const toolbar=input.closest('.formation-map-toolbar');if(toolbar)toolbar.insertAdjacentElement('afterend',bar);else input.insertAdjacentElement('afterend',bar);";
if(source.includes(oldInsert))source=source.replace(oldInsert,newInsert);
else if(!source.includes(newInsert))throw new Error('Library filter insertion anchor not found.');
const oldSearchGuard="if(!input||!grid)return;";
const newSearchGuard="if(!input||!grid||input.closest('[data-formation-map]'))return;";
if(source.includes(oldSearchGuard))source=source.replace(oldSearchGuard,newSearchGuard);
else if(!source.includes(newSearchGuard))throw new Error('Legacy library enhancer guard anchor not found.');
const oldAsset='/assets/library-enhancements.js';
const firstAsset=source.indexOf(oldAsset),lastAsset=source.lastIndexOf(oldAsset);
if(firstAsset<0||lastAsset===firstAsset)throw new Error('Legacy library enhancement script URL anchor not found.');
const assetQuery='?v=avanty-library-atlas-20261221-1';
if(!source.slice(lastAsset,lastAsset+oldAsset.length+assetQuery.length).includes(assetQuery))source=source.slice(0,lastAsset+oldAsset.length)+assetQuery+source.slice(lastAsset+oldAsset.length);
source=source.replaceAll('avanty-formation-20261221-1','avanty-formation-20261221-4');
source=source.replaceAll('avanty-formation-20261221-2','avanty-formation-20261221-4');
source=source.replaceAll('avanty-formation-20261221-3','avanty-formation-20261221-4');
fs.writeFileSync(file,source);
NODE

# Fail fast on malformed scripts or shadowed Laboratory initializers.
for file in experiences/inject.js experiences/av-experiences.js experiences/research-desk.js; do
  node --check "$ROOT/$file"
done
AVANTY_ROOT="$ROOT" node <<'NODE'
const fs=require('fs'),path=require('path');
const file=path.join(process.env.AVANTY_ROOT,'experiences/av-experiences.js');
const source=fs.readFileSync(file,'utf8');
const counts={};
for(const match of source.matchAll(/function\s+(init[A-Z]\w*)\s*\(/g))counts[match[1]]=(counts[match[1]]||0)+1;
const duplicates=Object.entries(counts).filter(([,count])=>count!==1);
if(duplicates.length)throw new Error('Duplicate Laboratory initializers: '+JSON.stringify(duplicates));
for(const marker of ['relationLabel','relationSign','profileIndicators','av-country-profile-end'])if(!source.includes(marker))throw new Error('Reviewed Laboratory capability missing: '+marker);
for(const marker of ['profileMaxYear=new Date().getUTCFullYear()','profileStart.max=String(profileMaxYear)','profileEnd.max=String(profileMaxYear)','endYear>profileMaxYear'])if(!source.includes(marker))throw new Error('Country profile dynamic year-bound capability missing: '+marker);
console.log('AVANTY_LAB_SOURCE_INTEGRITY=OK');
NODE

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
AVANTY_ROOT="$ROOT" node <<'NODE'
const fs=require('fs'),path=require('path');
const file=path.join(process.env.AVANTY_ROOT,'public/laboratorio/index.html');
if(!fs.existsSync(file))throw new Error('Generated Laboratory route missing.');
const html=fs.readFileSync(file,'utf8');
const tabs=[...html.matchAll(/data-studio-tab="([^"]+)"/g)].map(m=>m[1]);
const panels=[...html.matchAll(/data-studio-panel="([^"]+)"/g)].map(m=>m[1]);
const unique=a=>new Set(a);
if(tabs.length!==8||panels.length!==8||unique(tabs).size!==8||unique(panels).size!==8)throw new Error('Study Studio must contain exactly 8 unique tabs and 8 unique panels.');
for(const id of tabs)if(!panels.includes(id))throw new Error('Study Studio tab has no matching panel: '+id);
for(const id of panels)if(!tabs.includes(id))throw new Error('Study Studio panel has no matching tab: '+id);
for(const id of ['av-system-relation-label','av-system-relation-sign','av-country-profile-indicators','av-country-profile-end','av-author-lens'])if(!html.includes('id="'+id+'"'))throw new Error('Generated Laboratory control missing: '+id);
if(html.includes('av-economy-observatory')||html.includes('initEconomy'))throw new Error('Retired Economic Observatory was reintroduced.');
console.log('AVANTY_LAB_BUILD_INTEGRITY=OK tabs=8 panels=8');
NODE
node "$ROOT/seo-normalize.js"
# Canonicalize the historical timeline after the base build, regardless of stale injected copies.
node <<'NODE'
const fs=require('fs'),path=require('path');
const root=path.resolve('public');
const libraryPath=path.join(root,'biblioteca/index.html');
const laboratoryPath=path.join(root,'laboratorio/index.html');
if(!fs.existsSync(libraryPath)||!fs.existsSync(laboratoryPath))throw new Error('Library or Laboratory route is missing.');
let library=fs.readFileSync(libraryPath,'utf8');
let laboratory=fs.readFileSync(laboratoryPath,'utf8');
const sectionPattern=/<section\b(?=[^>]*data-av-experience=["']global-timeline["'])[^>]*>[\s\S]*?<\/section>/gi;
const getFirstTimeline=html=>{
 const match=html.match(sectionPattern);
 return match&&match[0]||null;
};
const canonicalTimeline=getFirstTimeline(library)||getFirstTimeline(laboratory);
if(!canonicalTimeline)throw new Error('The source global timeline cannot be found in either route.');
const countTimelines=html=>(html.match(sectionPattern)||[]).length;
const removedLibrary=countTimelines(library),removedLaboratory=countTimelines(laboratory);
library=library.replace(sectionPattern,'');
laboratory=laboratory.replace(sectionPattern,'');
const anchor='<section class="section formation-sequence-section"';
const insertion=library.indexOf(anchor);
if(insertion<0)throw new Error('Library chronology insertion anchor missing.');
library=library.slice(0,insertion)+canonicalTimeline+library.slice(insertion);
const libraryCount=countTimelines(library),laboratoryCount=countTimelines(laboratory);
if(libraryCount!==1||laboratoryCount!==0)throw new Error('Timeline singleton invariant failed: library='+libraryCount+', laboratory='+laboratoryCount);
if(!library.includes('WORLD THROUGH TIME')||!library.includes('id="av-timeline-range"'))throw new Error('Canonical timeline lost its title or interactive period control.');
fs.writeFileSync(libraryPath,library);
fs.writeFileSync(laboratoryPath,laboratory);
console.log('AVANTY_SINGLE_TIMELINE=OK library=1 laboratory=0 removed='+(removedLibrary+removedLaboratory));
NODE
# Apply the final visual consistency layer after the legacy overlay has rebuilt route CSS.
node <<'NODE'
const fs=require('fs'),path=require('path');
const root=path.resolve('public/assets');
const patches={
 'av-experiences-library.css': `
/* AVANTY_QA: TIMELINE_PROPORTIONS_V1 — centred, bounded and responsive chronology. */
.av-timeline-section{
 width:min(1160px,calc(100% - 56px))!important;max-width:1160px!important;box-sizing:border-box!important;
 margin:42px auto 52px!important;padding:clamp(22px,2.6vw,30px)!important;
}
.av-timeline-head{
 display:grid!important;grid-template-columns:minmax(0,1.15fr) minmax(280px,.72fr)!important;
 align-items:end!important;gap:clamp(22px,3vw,40px)!important;margin-bottom:25px!important;
}
.av-timeline-head h2{font-size:clamp(34px,3.5vw,44px)!important;line-height:1.02!important}
.av-timeline-head>p{max-width:390px!important;margin:0 0 2px!important;font-size:12px!important;line-height:1.8!important}
.av-timeline-controls{padding:18px 20px!important}
.av-timeline-range-label strong{font-size:19px!important;line-height:1.2!important}
.av-timeline-range-label span,.av-timeline-range-ends{font-size:8px!important}
.av-timeline-actions{
 display:grid!important;grid-template-columns:auto minmax(190px,230px) minmax(0,1fr)!important;
 align-items:center!important;gap:12px 16px!important;margin-top:18px!important;
}
.av-timeline-check{font-size:10px!important;line-height:1.35!important}
#av-timeline-second{width:100%!important;min-width:0!important;min-height:36px!important;font-size:10px!important}
.av-timeline-filters{display:flex!important;justify-content:flex-end!important;flex-wrap:wrap!important;gap:6px!important}
.av-timeline-filters button{min-height:32px!important;padding:0 11px!important;font-size:8px!important}
.av-timeline-context{grid-template-columns:165px minmax(0,1fr)!important;gap:18px!important;margin:21px 0 23px!important}
.av-timeline-context p{font-size:12px!important;line-height:1.75!important}
.av-era-events{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px 16px!important}
.av-era-events article{grid-template-columns:88px minmax(0,1fr)!important;gap:15px!important;padding:17px!important;min-width:0!important}
.av-era-block-head small{min-width:145px!important}
.av-era-events article span{font-size:8px!important}
.av-era-events h3{font-size:20px!important;line-height:1.18!important}
.av-era-events p{font-size:11.5px!important;line-height:1.75!important}
.av-era-events a{font-size:9px!important}
.av-timeline-note{font-size:10px!important;line-height:1.7!important}
@media(max-width:1000px){
 .av-timeline-section{width:calc(100% - 40px)!important}
 .av-timeline-head{grid-template-columns:1fr!important;gap:12px!important}
 .av-timeline-head>p{max-width:650px!important}
 .av-timeline-actions{grid-template-columns:minmax(0,1fr) minmax(180px,230px)!important}
 .av-timeline-filters{grid-column:1/-1!important;justify-content:flex-start!important}
}
@media(max-width:720px){
 .av-timeline-section{width:calc(100% - 24px)!important;margin:30px auto 40px!important;padding:19px 16px!important}
 .av-timeline-head{display:block!important;margin-bottom:18px!important}
 .av-timeline-head>p{margin-top:12px!important}
 .av-timeline-range-label{align-items:flex-start!important;flex-direction:column!important}
 .av-timeline-range-label strong{text-align:left!important;font-size:18px!important}
 .av-timeline-actions{grid-template-columns:1fr!important;gap:10px!important}
 .av-timeline-filters{grid-column:auto!important;justify-content:flex-start!important}
 .av-timeline-context{grid-template-columns:1fr!important;gap:6px!important}
 .av-era-block-head{align-items:flex-start!important;flex-direction:column!important;gap:4px!important}
 .av-era-events{grid-template-columns:1fr!important}
 .av-era-events article{grid-template-columns:74px minmax(0,1fr)!important;padding:14px 11px!important;gap:12px!important}
 .av-timeline-compare-output{grid-template-columns:1fr!important}
}
`,

 'av-experiences-institution.css': `
/* AVANTY_QA: INSTITUTION_METHOD_STEPPER_V2 — clear stages, readable detail and responsive layout. */
.av-method-flow{margin:30px 0 24px!important}
.av-method-steps{align-items:stretch!important;grid-template-columns:repeat(7,minmax(0,1fr))!important;gap:clamp(6px,.8vw,12px)!important}
.av-method-steps button{
 position:relative!important;z-index:1!important;min-width:0!important;min-height:104px!important;
 justify-content:flex-start!important;gap:9px!important;padding:11px 7px 12px!important;
 border:1px solid rgba(92,69,48,.17)!important;border-radius:8px!important;
 background:rgba(247,242,234,.78)!important;color:#62594f!important;
}
.av-method-steps button small{flex:0 0 38px!important;width:38px!important;height:38px!important;font-size:15px!important}
.av-method-steps button span{
 display:block!important;width:100%!important;min-height:27px!important;
 font-size:clamp(9px,.72vw,10px)!important;line-height:1.35!important;letter-spacing:.055em!important;
 overflow-wrap:normal!important;
}
.av-method-steps button:hover{border-color:rgba(84,37,54,.42)!important;background:#f2e9dd!important}
.av-method-steps button[aria-pressed=true]{
 border-color:rgba(84,37,54,.48)!important;background:rgba(84,37,54,.055)!important;
 box-shadow:0 5px 16px rgba(54,40,25,.055)!important;
}
.av-method-steps button[aria-pressed=true] span{font-weight:800!important}
.av-method-rail{top:30px!important;z-index:0!important}
.av-method-detail{
 grid-template-columns:minmax(0,1.1fr) minmax(260px,.9fr)!important;
 align-items:stretch!important;gap:clamp(18px,2.2vw,30px)!important;
 padding:clamp(20px,2.4vw,28px)!important;border-radius:9px!important;
}
.av-method-detail>div{min-width:0!important}
.av-method-detail h3{font-size:clamp(25px,2.35vw,32px)!important;line-height:1.15!important}
.av-method-detail p{font-size:13px!important;line-height:1.8!important}
.av-method-checks{border-radius:0 6px 6px 0!important}
.av-method-checks li{font-size:12px!important;line-height:1.55!important}
.av-method-foot{
 display:grid!important;grid-template-columns:minmax(0,1fr) minmax(220px,.8fr)!important;
 align-items:start!important;gap:12px 24px!important;margin-top:18px!important;
 padding-top:13px!important;border-top:1px solid rgba(92,69,48,.16)!important;
 font-size:8px!important;line-height:1.65!important;letter-spacing:.09em!important;
}
.av-method-foot span{display:block!important;min-width:0!important}
.av-method-foot span:last-child{text-align:right!important}
@media(max-width:1000px){
 .av-method-steps{grid-template-columns:repeat(4,minmax(0,1fr))!important}
 .av-method-rail{display:none!important}
}
@media(max-width:720px){
 .av-method-steps{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}
 .av-method-steps button{
  min-height:83px!important;padding:10px 9px!important;flex-direction:row!important;
  justify-content:flex-start!important;align-items:center!important;text-align:left!important;gap:11px!important;
 }
 .av-method-steps button small{flex-basis:34px!important;width:34px!important;height:34px!important;font-size:14px!important}
 .av-method-steps button span{min-height:0!important;text-align:left!important;font-size:9px!important;line-height:1.4!important}
 .av-method-detail{grid-template-columns:minmax(0,1fr)!important;gap:14px!important}
 .av-method-checks{
  border-left:0!important;border-top:1px solid rgba(92,69,48,.23)!important;
  border-radius:0!important;padding:17px 0 0!important;
 }
 .av-method-foot{grid-template-columns:minmax(0,1fr)!important;gap:7px!important}
 .av-method-foot span:last-child{text-align:left!important}
}
@media(max-width:380px){
 .av-method-steps button{min-height:76px!important;padding:8px!important}
 .av-method-steps button span{font-size:8.5px!important}
}
`,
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

 'editorial-institution.css': `
/* AVANTY_QA: INSTITUTION_METHOD_PAGE_HARMONY_V2 — same graphite material as the surrounding Institution page; no isolated paper block. */
.av-method-section{
 background:transparent!important;
 color:#eee8df!important;
 border-top:1px solid rgba(200,170,129,.16)!important;
 border-bottom:1px solid rgba(200,170,129,.16)!important;
}
.av-method-section .av-feature-head h2,
.av-method-detail h3{color:#f0e9df!important}
.av-method-section .av-feature-head h2 em{color:#d7aeb4!important}
.av-method-section .av-feature-head>p,
.av-method-detail p{color:#c3bbb3!important}
.av-method-rail{background:rgba(200,170,129,.2)!important}
.av-method-progress{background:#c3a37c!important}
.av-method-steps button{
 border:1px solid rgba(200,170,129,.2)!important;
 background:linear-gradient(145deg,#1b1a1c,#141516)!important;
 color:#c3bbb3!important;
 box-shadow:none!important;
}
.av-method-steps button small{
 border:1px solid rgba(200,170,129,.28)!important;
 background:#17191b!important;
 color:#d5b29a!important;
}
.av-method-steps button span{color:#c3bbb3!important}
.av-method-steps button:hover{
 border-color:rgba(215,174,180,.55)!important;
 background:linear-gradient(145deg,#211a1f,#171518)!important;
}
.av-method-steps button[aria-pressed=true]{
 border-color:rgba(215,174,180,.55)!important;
 background:linear-gradient(145deg,#241a20,#191518)!important;
 box-shadow:inset 0 0 0 1px rgba(215,174,180,.08)!important;
}
.av-method-steps button[aria-pressed=true] small{
 border-color:#987653!important;
 background:#542536!important;
 color:#f0e8dc!important;
}
.av-method-steps button[aria-pressed=true] span{color:#e4c6c9!important}
.av-method-detail{
 border:1px solid rgba(200,170,129,.22)!important;
 background:linear-gradient(145deg,#1b1a1c,#141516)!important;
 box-shadow:none!important;
}
.av-method-detail>div:first-child>span,
.av-method-checks small{color:#d5b29a!important}
.av-method-checks{
 border-left:1px solid rgba(200,170,129,.22)!important;
 background:rgba(255,255,255,.018)!important;
}
.av-method-checks li{color:#c3bbb3!important}
.av-method-checks li:before{background:#c3a37c!important}
.av-method-foot{
 color:#a99d91!important;
 border-top-color:rgba(200,170,129,.16)!important;
}
@media(max-width:720px){
 .av-method-checks{border-left:0!important;border-top:1px solid rgba(200,170,129,.22)!important}
}
`, 'editorial-lab.css': `
/* AVANTY_QA: LAB_FORMS_DARK_V1 — avoid pale form controls inside graphite research panels. */
.lab-content .compare-selects select,.lab-content .glossary-search input,.lab-content .note-area textarea,.lab-content .custom-reading input,.av-lab-feature input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),.av-lab-feature select,.av-lab-feature textarea{background:#111415!important;color:#eee8df!important;border:1px solid rgba(195,163,124,.26)!important;box-shadow:none!important}
.av-lab-feature input::placeholder,.av-lab-feature textarea::placeholder,.lab-content input::placeholder,.lab-content textarea::placeholder{color:#91887d!important}
.av-lab-feature select option{background:#17191b!important;color:#eee8df!important}
.lab-content .compare-selects label,.lab-content .glossary-search label,.lab-content .note-area label,.av-lab-feature label{color:#c3a37c!important}
.av-author-modes button,.av-system-layers button,.av-reset{border-color:rgba(195,163,124,.24)!important;background:#17191b!important;color:#d0c5b7!important}
.av-author-modes button[aria-pressed=true],.av-system-layers button[aria-pressed=true]{background:#542536!important;color:#f0e8dc!important;border-color:#987653!important}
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

const designPath=path.join(process.cwd(),'avanty-visual-evolution.css');
if(!fs.existsSync(designPath))throw new Error('AVANTY visual evolution stylesheet is missing.');
const designSource=fs.readFileSync(designPath,'utf8');
const designTargets=[
 ['CORE','editorial-core.css'],
 ['HOME','avanty-home.css'],
 ['LIBRARY','editorial-atlas.css'],
 ['ATLAS','editorial-atlas.css'],
 ['ACADEMY','editorial-academy.css'],
 ['LAB','editorial-library.css'],
 ['INSTITUTION','editorial-institution.css']
];
for(const [sectionName,assetName] of designTargets){
 const marker='/* AVANTY_DESIGN_'+sectionName+' */';
 const start=designSource.indexOf(marker);
 if(start<0)throw new Error('Missing AVANTY design section: '+sectionName);
 const next=designSource.indexOf('/* AVANTY_DESIGN_',start+marker.length);
 const section=(next<0?designSource.slice(start):designSource.slice(start,next)).trim();
 let depth=0,quote='',comment=false;
 for(let i=0;i<section.length;i++){
  const ch=section[i],next=section[i+1];
  if(comment){if(ch==='*'&&next==='/'){comment=false;i++;}continue;}
  if(quote){if(ch==='\\\\'){i++;continue;}if(ch===quote)quote='';continue;}
  if(ch==='/'&&next==='*'){comment=true;i++;continue;}
  if(ch==='"'||ch==="'"){quote=ch;continue;}
  if(ch==='{')depth++;
  if(ch==='}'){depth--;if(depth<0)throw new Error('Unmatched CSS closing brace in '+sectionName);}
 }
 if(comment||quote||depth!==0)throw new Error('Invalid AVANTY design CSS block: '+sectionName);
 const targetPath=path.join(root,assetName);
 if(!fs.existsSync(targetPath))throw new Error('Visual design target missing: '+assetName);
 let current=fs.readFileSync(targetPath,'utf8');
 if(!current.includes(marker))fs.appendFileSync(targetPath,'\n'+section+'\n');
 current=fs.readFileSync(targetPath,'utf8');
 if(!current.includes(marker))throw new Error('AVANTY design section was not applied: '+sectionName);
 console.log('AVANTY_DESIGN_SECTION='+sectionName+' asset='+assetName);
}
const designAudit=[
 ['editorial-core.css','AVANTY_DESIGN_CORE'],
 ['avanty-home.css','AVANTY_DESIGN_HOME'],
 ['editorial-atlas.css','AVANTY_DESIGN_LIBRARY'],
 ['editorial-atlas.css','AVANTY_DESIGN_ATLAS'],
 ['editorial-academy.css','AVANTY_DESIGN_ACADEMY'],
 ['editorial-library.css','AVANTY_DESIGN_LAB'],
 ['editorial-institution.css','AVANTY_DESIGN_INSTITUTION']
];
for(const [assetName,marker] of designAudit){
 if(!fs.readFileSync(path.join(root,assetName),'utf8').includes(marker))
  throw new Error('AVANTY visual evolution audit failed: '+marker);
}
console.log('AVANTY_VISUAL_EVOLUTION=OK routes=5 sections=7');

console.log('AVANTY_DARK_SURFACE_CONSISTENCY=OK bundles=3');
const timelineCss=fs.readFileSync(path.join(root,'av-experiences-library.css'),'utf8');
if(!timelineCss.includes('AVANTY_QA: TIMELINE_PROPORTIONS_V1'))throw new Error('Timeline proportion patch missing from the Library CSS bundle.');
console.log('AVANTY_TIMELINE_PROPORTIONS=OK maxWidth=1160px');
const coreCss=fs.readFileSync(path.join(root,'editorial-core.css'),'utf8');
if(!coreCss.includes('AVANTY_QA: COMPACT_SHARED_HEADER_V1'))throw new Error('Compact shared header patch missing from editorial-core.css');
console.log('AVANTY_HEADER_COMPACT=OK desktop=66px mobile=60px');
NODE

# Replace redirect-based Commons image paths with verified direct CDN URLs.
AVANTY_SOURCE_OVERRIDE="$OVERRIDE_DIR" node <<'NODE'
const fs=require('fs'),path=require('path'),crypto=require('crypto');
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

// Resolve timeline artwork to direct Wikimedia thumbnail URLs at build time.
// This keeps the browser bundles free of Special:FilePath redirects.
const reviewedExperienceSource=path.join(process.env.AVANTY_SOURCE_OVERRIDE||'','experiences/av-experiences.js');
if(!process.env.AVANTY_SOURCE_OVERRIDE||!fs.existsSync(reviewedExperienceSource))throw new Error('Reviewed Formation source override is missing.');
const commonsSource=fs.readFileSync(reviewedExperienceSource,'utf8');
const commonsFiles=[...commonsSource.matchAll(/commonsVisual\((["'])(.*?)\1/g)].map(match=>match[2]);
if(commonsFiles.length<25)throw new Error('Expected timeline Commons filename inventory is incomplete: '+commonsFiles.length);
function commonsDirectUrl(filename){
 const normalized=String(filename).normalize('NFC').replace(/ /g,'_');
 const digest=crypto.createHash('md5').update(normalized,'utf8').digest('hex');
 const encode=value=>encodeURIComponent(value).replace(/[!'()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase());
 return 'https://upload.wikimedia.org/wikipedia/commons/thumb/'+digest[0]+'/'+digest.slice(0,2)+'/'+encode(normalized)+'/1280px-'+encode(normalized);
}
if(!commonsDirectUrl('Raphael School of Athens.jpg').includes('/c/c3/') ||
   !commonsDirectUrl('Map_of_the_world_as_known_to_the_ancients.jpg').includes('/e/e4/'))
 throw new Error('Wikimedia thumbnail hash derivation failed its known-file checks.');
const commonsDirectImageUrls=Object.fromEntries([...new Set(commonsFiles)].map(file=>[file,commonsDirectUrl(file)]));
const homeJsPath=path.join(root,'assets/av-experiences-home.js');
const libraryJsPath=path.join(root,'assets/av-experiences-library.js');
let homeJs=fs.readFileSync(homeJsPath,'utf8');
const worldRedirect='https://commons.wikimedia.org/wiki/Special:FilePath/16th%20century%20Portuguese%20Spanish%20trade%20routes.png?width=1280';
if(!homeJs.includes(worldRedirect))throw new Error('Expected homepage world-map redirect was not found.');
homeJs=homeJs.replaceAll(worldRedirect,commonsDirectUrl('16th century Portuguese Spanish trade routes.png'));
if(homeJs.includes('Special:FilePath'))throw new Error('Wikimedia redirect remains in homepage JavaScript bundle.');
fs.writeFileSync(homeJsPath,homeJs);
let libraryJs=fs.readFileSync(libraryJsPath,'utf8');
const formationSource=fs.readFileSync(reviewedExperienceSource,'utf8');
// The base bundle is reconstructed from the legacy site archive; replace these
// route functions from the reviewed source before adding the newer interactions.
function extractFormationFunction(source,name){
 const marker='function '+name+'(){';
 const start=source.indexOf(marker);
 const close=start<0?-1:source.indexOf('\n}\n',start);
 if(start<0||close<0)throw new Error('Formation function source is missing or unterminated: '+name);
 return source.slice(start,close+2);
}
function replaceLibraryFormationFunction(name){
 const marker='function '+name+'(){';
 const start=libraryJs.indexOf(marker);
 const close=start<0?-1:libraryJs.indexOf('\n}\n',start);
 if(start<0||close<0)throw new Error('Legacy Library bundle function is missing or unterminated: '+name);
 libraryJs=libraryJs.slice(0,start)+extractFormationFunction(formationSource,name)+libraryJs.slice(close+2);
}
replaceLibraryFormationFunction('initFormationMap');
replaceLibraryFormationFunction('initFormationSequence');
// Remove the retired Formation notebook routine from the legacy snapshot bundle.
const retiredNotebookStart=libraryJs.indexOf('function initFormationNotebook(){');
if(retiredNotebookStart>=0){
 const retiredNotebookEnd=libraryJs.indexOf('\n}\n',retiredNotebookStart);
 if(retiredNotebookEnd<0)throw new Error('Retired Formation notebook function is unterminated.');
 libraryJs=libraryJs.slice(0,retiredNotebookStart)+libraryJs.slice(retiredNotebookEnd+2);
}
libraryJs=libraryJs.replaceAll('initFormationNotebook();','');
if(/initFormationNotebook|formation-notebook|avanty-formation-notebook/.test(libraryJs))
 throw new Error('Retired Formation note code remains in the generated Library bundle.');
// Keep the reviewed Formation method interactions synchronized on incremental builds too.
if(libraryJs.includes('function initFormationStudio(){'))replaceLibraryFormationFunction('initFormationStudio');
const studioStart=formationSource.indexOf('function initFormationStudio(){');
const studioEnd=formationSource.indexOf('function initAll(){',studioStart);
if(studioStart<0||studioEnd<0)throw new Error('Formation interaction source functions are missing.');
const formationInteractions=formationSource.slice(studioStart,studioEnd);
const routeInit='function initRoute(){initConstellation();initTimeline();initFormationMap();initFormationSequence();}';
const routeInitEnhanced='function initRoute(){initConstellation();initTimeline();initFormationMap();initFormationSequence();initFormationStudio();}';
if(!libraryJs.includes(routeInitEnhanced)){
 if(!libraryJs.includes(routeInit))throw new Error('Library route initializer anchor missing.');
 libraryJs=libraryJs.replace(routeInit,formationInteractions+'\n'+routeInitEnhanced);
}
// Apply collection-selector corrections directly to the generated route bundle.
const selectorFixes=[
 ["const cards=$('[data-formation-field]'","const cards=$$('[data-formation-field]'"],
 ["filters=$('[data-formation-filter]'","filters=$$('[data-formation-filter]'"],
 ["const steps=$('[data-formation-step]'","const steps=$$('[data-formation-step]'"],
 ["const tabs=$('[data-method-step]'","const tabs=$$('[data-method-step]'"]
];
for(const [before,after] of selectorFixes){
 const count=libraryJs.split(before).length-1;
 libraryJs=libraryJs.split(before).join(after);
 if(!libraryJs.includes(after))throw new Error('Could not apply Formation selector fix: '+before);
 console.log('FORMATION_SELECTOR_PATCH '+JSON.stringify({before,count,afterPresent:libraryJs.includes(after)}));
}
const formationBundleChecks=[
 ["map collections","const cards=$$('[data-formation-field]',root),filters=$$('[data-formation-filter]',root);"],
 ["sequence collections","const steps=$$('[data-formation-step]',root),number="],
 ["method collections","const tabs=$$('[data-method-step]',root),kicker="],
];
for(const [label,needle] of formationBundleChecks)if(!libraryJs.includes(needle))throw new Error('Formation bundle regression: '+label);
if(!libraryJs.includes('initFormationMap();initFormationSequence();initFormationStudio();'))throw new Error('Formation route initializers are incomplete.');
if(!libraryJs.includes('function initFormationStudio')||!libraryJs.includes('initFormationStudio();'))
 throw new Error('Formation interaction functions were not included in the Library bundle.');
fs.writeFileSync(libraryJsPath,libraryJs);
console.log('AVANTY_FORMATION_INTERACTIONS=OK method=4-steps no-extra-storage');
const commonsVisualMarker="const commonsVisual=(file,alt,credit,license='Licença conforme ficha de origem')=>({";
const commonsVisualRedirect="src:'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file)+'?width=1280',";
const commonsFallback="function imageURL(art){return art?.src||(art?.file?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(art.file)+'?width=1280':'');}";
if(!libraryJs.includes(commonsVisualMarker)||!libraryJs.includes(commonsVisualRedirect)||!libraryJs.includes(commonsFallback))
 throw new Error('Expected dynamic Commons image helpers were not found in the Library bundle.');
libraryJs=libraryJs.replace(commonsVisualMarker,'const commonsDirectImageUrls='+JSON.stringify(commonsDirectImageUrls)+';\n'+commonsVisualMarker);
libraryJs=libraryJs.replace(commonsVisualRedirect,"src:commonsDirectImageUrls[file]||'',");
libraryJs=libraryJs.replace(commonsFallback,"function imageURL(art){return art?.src||(art?.file?commonsDirectImageUrls[art.file]||'':'');}");
if(libraryJs.includes('Special:FilePath'))throw new Error('Wikimedia redirect remains in Library JavaScript bundle.');
fs.writeFileSync(libraryJsPath,libraryJs);
console.log('AVANTY_WIKIMEDIA_DIRECT_THUMBS='+Object.keys(commonsDirectImageUrls).length+' homepage=1 library=dynamic');

// The generated CSS/JS bundles were updated but their URL version was not.
// Vercel serves /assets with a 7-day cache, so force a new cache key.
const assetVersion='avanty-integrity-20261220-3';
const academyCoverVersion='avanty-editorial-cover-20261219-1';
let cacheBustedPages=0;
function bumpBundleReferences(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){bumpBundleReferences(file);continue;}
  if(!ent.isFile()||!ent.name.endsWith('.html'))continue;
  let html=fs.readFileSync(file,'utf8');
  const before=html;
  const relativePage=path.relative(root,file).replace(/\\/g,'/');
  if(relativePage==='academia/index.html'){
    // The live page body must satisfy the cover's final visibility selectors.
    if(!/<style\s+id=["']academy-cover-final["']/.test(html))throw new Error('Academy final cover stylesheet is missing.');
    if(!/<body\b[^>]*class=["'][^"']*\bacademy-page\b/.test(html)){
      const bodyOpen=html.match(/<body\b[^>]*>/);
      if(!bodyOpen)throw new Error('Academy body element is missing.');
      if(/\bclass=["']/.test(bodyOpen[0])){
        html=html.replace(/(<body\b[^>]*\bclass=["'])([^"']*)/,(_match,prefix,classes)=>prefix+(classes?classes+' ':'')+'academy-page');
      }else html=html.replace(/<body\b/,'<body class="academy-page"');
    }
    html=html.replaceAll('body .academy-page','body.academy-page');
    html=html.replaceAll('avanty-editorial-cover-20261217-1',academyCoverVersion);
    const coverUrl='/academia/assets/ebook-cover-editorial.svg?v='+academyCoverVersion;
    const coverFile=path.join(root,'academia/assets/ebook-cover-editorial.svg');
    if(!html.includes('class="academy-book-cover"')||!html.includes(coverUrl)||!html.includes('body.academy-page img.academy-book-cover'))
      throw new Error('Academy e-book cover markup, version or visibility rules are incomplete.');
    if(!fs.existsSync(coverFile)||fs.statSync(coverFile).size<1000)
      throw new Error('Academy e-book cover asset is missing or unexpectedly small.');
    console.log('AVANTY_ACADEMY_EBOOK_COVER=VISIBLE body=academy-page asset='+fs.statSync(coverFile).size);
  }
  for (const staleVersion of [
   'avanty-route-bundles-20261216-1',
   'avanty-visual-qa-20261217-2',
   'avanty-intellectual-house-20261216-1',
   'avanty-art-direction-20261216-3',
   'avanty-stability-20261217-3',
   'avanty-stability-20261217-4',
   'avanty-stability-20261217-5',
   'avanty-stability-20261217-6',
    'avanty-stability-20261217-7',
   'avanty-visual-evolution-20261217-1',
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
     html.includes('avanty-stability-20261217-6') ||
      html.includes('avanty-stability-20261217-7') ||
      html.includes('avanty-visual-evolution-20261217-1') ||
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
const timelineLibraryHtml=fs.readFileSync(path.join(root,'biblioteca/index.html'),'utf8');
const timelineLaboratoryHtml=fs.readFileSync(path.join(root,'laboratorio/index.html'),'utf8');
const libraryTimelineCount=(timelineLibraryHtml.match(/data-av-experience=["']global-timeline["']/g)||[]).length;
const laboratoryTimelineCount=(timelineLaboratoryHtml.match(/data-av-experience=["']global-timeline["']/g)||[]).length;
if(libraryTimelineCount!==1)throw new Error('The Library must contain exactly one global timeline; found '+libraryTimelineCount);
if(laboratoryTimelineCount!==0)throw new Error('The Laboratory must not contain the global timeline; found '+laboratoryTimelineCount);
const timelineCss=fs.readFileSync(path.join(root,'assets/av-experiences-library.css'),'utf8');
if(!timelineCss.includes('AVANTY_QA: TIMELINE_PROPORTIONS_V1'))throw new Error('Timeline proportion rules missing from the Library CSS bundle.');
if(!timelineCss.includes('AVANTY_QA: TIMELINE_FULL_WIDTH_V1'))throw new Error('Full-width timeline correction missing from the Library CSS bundle.');
const authorCss=fs.readFileSync(path.join(root,'assets/av-experiences-lab.css'),'utf8');
if(!authorCss.includes('AVANTY_QA: AUTHOR_COMPARISON_TABLET_V1'))throw new Error('Tablet author comparison correction missing from the Laboratory CSS bundle.');
console.log('AVANTY_SINGLE_TIMELINE=OK library=1 laboratory=0');
console.log('AVANTY_TIMELINE_PROPORTIONS=OK maxWidth=1160px events=2-column');
console.log('AVANTY_RESPONSIVE_LAYOUT_FIXES=OK timeline=full-width authors=tablet');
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
if(!/<body\b[^>]*class=["'][^"']*\bacademy-page\b/.test(academyHtml))throw new Error('Academy body class required by cover visibility rules is missing.');
if(!academyHtml.includes('/academia/assets/ebook-cover-editorial.svg?v='+academyCoverVersion))throw new Error('Academy e-book cover is not referenced with its refreshed asset version.');
if(!academyHtml.includes('body.academy-page img.academy-book-cover'))throw new Error('Academy e-book cover final visibility rule is missing.');
console.log('AVANTY_ACADEMY_COVER_VISIBILITY=OK');
console.log('AVANTY_HOMEPAGE_INITIAL_LAYOUT=OK');
console.log('AVANTY_HOMEPAGE_SINGLE_HERO_IMAGE=OK');
console.log('AVANTY_ACADEMY_SINGLE_TRILOGY=OK courses=3');
const jsPath=path.join(root,'assets/av-experiences-library.js');
if(fs.existsSync(jsPath)){
 let js=fs.readFileSync(jsPath,'utf8');
 const old="function applyView(){\n  const w=900/zoom,h=550/zoom,x=(900-w)/2-panX,y=(550-h)/2-panY;\n  svg.setAttribute('viewBox',x+' '+y+' '+w+' '+h);\n }";
 const fixed="function applyView(){\n  const w=900/zoom,h=550/zoom;\n  const maxPanX=Math.max(0,(900-w)/2),maxPanY=Math.max(0,(550-h)/2);\n  panX=Math.max(-maxPanX,Math.min(maxPanX,panX));\n  panY=Math.max(-maxPanY,Math.min(maxPanY,panY));\n  const x=(900-w)/2-panX,y=(550-h)/2-panY;\n  svg.setAttribute('viewBox',x+' '+y+' '+w+' '+h);\n }";
 if(js.includes(old)){
  js=js.replace(old,fixed);
 }else{
  const currentSpectralGraph=
   js.includes('const baseWidth=1200,baseHeight=760;')&&
   js.includes('const w=baseWidth/zoom,h=baseHeight/zoom;')&&
   js.includes('const maxPanX=Math.max(0,(baseWidth-w)/2),maxPanY=Math.max(0,(baseHeight-h)/2);')&&
   js.includes('panX=Math.max(-maxPanX,Math.min(maxPanX,panX));')&&
   js.includes('panY=Math.max(-maxPanY,Math.min(maxPanY,panY));')&&
   js.includes('svg.setAttribute(\'viewBox\',((baseWidth-w)/2-panX)+\' \'+((baseHeight-h)/2-panY)+\' \'+w+\' \'+h);');
  const previouslyGuardedLegacyGraph=js.includes('const maxPanX=Math.max(0,(900-w)/2)')&&js.includes('const maxPanY=Math.max(0,(550-h)/2)');
  if(!currentSpectralGraph&&!previouslyGuardedLegacyGraph)
   throw new Error('Thinker graph pan bounds are missing or do not match a supported graph layout.');
 }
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

node <<'NODE'
const fs=require('fs');
const c=JSON.parse(fs.readFileSync('public/data/political-catalog.json','utf8'));
const ids=new Set();
for(const side of ['world','brazil'])for(const period of c.timelines[side])for(const item of period.events)ids.add(item.id);
for(const group of ['concepts','theories','thinkers','documents','movements','institutions'])for(const item of c[group])ids.add(item.id);
const sourceIds=new Set(c.sources.map(source=>source.id));
for(const relation of c.relations){
 if(!ids.has(relation.fromId))throw new Error('Unknown relation source entity: '+relation.fromId);
 if(!ids.has(relation.toId))throw new Error('Unknown relation target entity: '+relation.toId);
 for(const source of relation.references||[])if(!sourceIds.has(source))throw new Error('Unknown relation citation: '+source);
}
console.log('AVANTY_POLITICAL_RELATIONS=OK relations='+c.relations.length);
NODE

# AVANTY_POLITICAL_FINAL_AUDIT=OK

node <<'NODE'
const fs=require('fs');
const catalogPath='public/data/political-catalog.json';
if(!fs.existsSync(catalogPath))throw new Error('Political archive JSON missing from public build output.');
const c=JSON.parse(fs.readFileSync(catalogPath,'utf8'));
if(!c.meta?.version)throw new Error('Political archive metadata/version missing.');
const sourceIds=new Set((c.sources||[]).map(x=>x.id));
if(sourceIds.size!==(c.sources||[]).length)throw new Error('Duplicate source identifiers.');
const entityIds=new Set();
let world=0,brazil=0;
for(const side of ['world','brazil']){
 for(const period of c.timelines?.[side]||[]){
  if(!period.id||!period.name||!Array.isArray(period.events))throw new Error('Malformed timeline period.');
  for(const item of period.events){
   if(!item.id||!item.title)throw new Error('Malformed event record.');
   if(entityIds.has(item.id))throw new Error('Duplicate event/entity ID: '+item.id);
   entityIds.add(item.id);
   for(const source of item.references||[])if(!sourceIds.has(source))throw new Error('Unknown source '+source+' in '+item.id);
   if(side==='world')world++;else brazil++;
  }
 }
}
for(const group of ['thinkers','theories','concepts','documents','movements','institutions']){
 const seen=new Set();
 for(const item of c[group]||[]){
  if(!item.id||!item.name&&!item.title)throw new Error('Malformed record in '+group);
  if(seen.has(item.id)||entityIds.has(item.id))throw new Error('Duplicate entity ID in '+group+': '+item.id);
  seen.add(item.id);entityIds.add(item.id);
  for(const source of item.references||[])if(!sourceIds.has(source))throw new Error('Unknown source '+source+' in '+group+'/'+item.id);
 }
}
for(const relation of c.relations||[]){
 if(!entityIds.has(relation.fromId))throw new Error('Unknown relation origin: '+relation.fromId);
 if(!entityIds.has(relation.toId))throw new Error('Unknown relation target: '+relation.toId);
 for(const source of relation.references||[])if(!sourceIds.has(source))throw new Error('Unknown relation source: '+source);
}
const read=p=>fs.readFileSync(p,'utf8');
const library=read('public/biblioteca/index.html');
const lab=read('public/laboratorio/index.html');
const academy=read('public/academia/index.html');
const about=read('public/sobre/index.html');
const count=(s,needle)=>(s.split(needle).length-1);
if(count(library,'data-av-experience="political-archive"')!==1)throw new Error('Library must contain exactly one political archive.');
if(count(lab,'data-av-experience="political-archive"')!==0)throw new Error('Political archive must not be duplicated in Laboratory.');
if(count(library,'data-av-experience="global-timeline"')!==1)throw new Error('Library must retain exactly one global timeline.');
if(count(lab,'data-av-experience="global-timeline"')!==0)throw new Error('Timeline duplicate detected in Laboratory.');
if(!lab.includes('av-source-desk'))throw new Error('Laboratory source-method entry missing.');
if(!academy.includes('av-academy-archive-link'))throw new Error('Academy archive cross-link missing.');
if(!about.includes('av-editorial-standard'))throw new Error('Editorial method/provenance section missing.');
console.log('AVANTY_POLITICAL_CATALOG=OK sources='+sourceIds.size+' world_events='+world+' brazil_events='+brazil);
console.log('AVANTY_POLITICAL_RELATIONS=OK relations='+(c.relations||[]).length);
console.log('AVANTY_POLITICAL_ARCHIVE_SINGLETON=OK library=1 laboratory=0');
console.log('AVANTY_ACADEMY_LAB_EDITORIAL_LINKS=OK academy=1 lab=1 editorial=1');
NODE

# AVANTY_PREMIUM_REVOLUTION_POSTBUILD
node "$ROOT/experiences/premium-revolution-postbuild.js"
AVANTY_ROOT="$ROOT" node "$ROOT/experiences/fix-thinker-index.js"

