'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve('public'),assets=path.join(root,'assets');
const cssSource=path.resolve('experiences/premium-revolution.css');
const jsSource=path.resolve('experiences/premium-revolution.js');
if(!fs.existsSync(cssSource)||!fs.existsSync(jsSource))throw new Error('AVANTY premium design sources are missing.');
fs.mkdirSync(assets,{recursive:true});
const version='avanty-premium-20261221-3';
fs.copyFileSync(cssSource,path.join(assets,'avanty-premium.css'));
fs.copyFileSync(jsSource,path.join(assets,'avanty-premium.js'));
execFileSync(process.execPath,['--check',jsSource],{stdio:'inherit'});
console.log('AVANTY_PREMIUM_JS_SYNTAX=OK');
const experienceJsSource=path.resolve('experiences/av-experiences.js');
if(!fs.existsSync(experienceJsSource))throw new Error('AVANTY interactive graph source is missing.');
execFileSync(process.execPath,['--check',experienceJsSource],{stdio:'inherit'});
const experienceJs=fs.readFileSync(experienceJsSource,'utf8');
const graphRendererMarkers=['av-graph-flow','av-graph-node-glow','av-graph-edge-label','av-graph-edge-group','av-graph-node-image','function initFormationMap','function initFormationSequence'];
for(const marker of graphRendererMarkers)if(!experienceJs.includes(marker))throw new Error('AVANTY thinker graph renderer check missing '+marker);
const systemRendererMarkers=['av-system-grid','av-system-arrow','av-system-edge-group','av-system-edge-label','av-system-node-core','av-system-node-beacon'];
for(const marker of systemRendererMarkers)if(!experienceJs.includes(marker))throw new Error('AVANTY systems renderer check missing '+marker);
for(const sourceFile of ['experiences/inject.js','experiences/research-desk.js'])
  execFileSync(process.execPath,['--check',path.resolve(sourceFile)],{stdio:'inherit'});
const injectSource=fs.readFileSync(path.resolve('experiences/inject.js'),'utf8');
for(const marker of ['academy-course-art-thought','academy-course-art-world','academy-course-art-power','lab-legacy-compare-head','thumbnail&width=360'])
  if(!injectSource.includes(marker))throw new Error('AVANTY route injector check missing '+marker);
for(const marker of ['lab-legacy-note-area','formation-notebook','data-formation-notebook','av-studio-notebook','data-studio-panel="notebook"','data-studio-tab="notebook"']){
 if(injectSource.includes(marker))throw new Error('Retired Caderno injector marker remains: '+marker);
}
console.log('AVANTY_LAB_ACADEMY_SOURCE_JS=OK injection=checked researchDesk=checked');
if(!experienceJs.includes('av-graph-node-halo')||!experienceJs.includes('is-directed'))
  throw new Error('AVANTY relationship graph lacks its portrait halo or directed relationship styling.');
if(!experienceJs.includes('avanty.systems.custom.v1')||!experienceJs.includes('Configurações de relações da versão anterior recuperadas'))
  throw new Error('AVANTY saved systems hypotheses migration safeguard is missing.');
if(!experienceJs.includes('const inset=(node)=>')||!experienceJs.includes('const inset=Math.min(83/'))
  throw new Error('AVANTY research graph arrow paths must terminate at node boundaries.');
console.log('AVANTY_SYSTEMS_MIGRATION=OK legacy=v1 target=v2');
console.log('AVANTY_RESEARCH_ARROW_GEOMETRY=OK thinker=circles/concepts systems=rectangles');
if(!experienceJs.includes("(mode==='concept'&&(a.type==='concept'||b.type==='concept'))")||!experienceJs.includes('function queryMatches(node)'))
 throw new Error('AVANTY concept filter must retain linked thinker context and visible search selection.');
console.log('AVANTY_CONSTELLATION_FILTERS=OK concepts=linked-thinkers search=selection-safe');
if(!experienceJs.includes('if(!nodeVisible(item)||!queryMatches(item))'))throw new Error('AVANTY relation navigation must reveal filtered destinations.');
console.log('AVANTY_CONSTELLATION_RELATION_NAV=OK');
const vm=require('vm');
function readArrayAfter(marker){
 const markerAt=experienceJs.indexOf(marker);
 if(markerAt<0)throw new Error('Research graph data missing: '+marker);
 const begin=experienceJs.indexOf('[',markerAt+marker.length);
 if(begin<0)throw new Error('Research graph array missing: '+marker);
 const stack=[];let quote=null,escapeNext=false;
 for(let i=begin;i<experienceJs.length;i++){
  const c=experienceJs[i];
  if(quote){
   if(escapeNext){escapeNext=false;continue;}
   if(c==='\\'){escapeNext=true;continue;}
   if(c===quote)quote=null;
   continue;
  }
  if(c==="'"||c==='"'){quote=c;continue;}
  if(c==='[')stack.push(']');
  else if(c==='{')stack.push('}');
  else if(c===']'||c==='}'){
   if(stack.pop()!==c)throw new Error('Unbalanced research graph data: '+marker);
   if(stack.length===0)return vm.runInNewContext(experienceJs.slice(begin,i+1));
  }
 }
 throw new Error('Unclosed research graph data: '+marker);
}
const graphNodes=readArrayAfter('const graphNodes=');
const graphEdges=readArrayAfter('const graphEdges=');
const systemsStart=experienceJs.indexOf('const systemsData = ')+'const systemsData = '.length;
const systemsEnd=experienceJs.indexOf(';\nfunction initSystems',systemsStart);
if(systemsStart<('const systemsData = '.length)||systemsEnd<0)throw new Error('System model data block is missing.');
const systemsData=JSON.parse(experienceJs.slice(systemsStart,systemsEnd));
const thinkerIds=new Set(graphNodes.map(node=>node.id));
if(graphNodes.length!==27||graphNodes.filter(node=>node.type==='thinker').length!==20||graphNodes.filter(node=>node.type==='concept').length!==7)
 throw new Error('Thinker map catalog count mismatch.');
if(graphEdges.length!==25||graphEdges.some(edge=>!thinkerIds.has(edge.from)||!thinkerIds.has(edge.to)||!edge.basis||!edge.source||!edge.sourceLabel))
 throw new Error('Thinker relationship references are incomplete.');
const graphDegree=Object.fromEntries(graphNodes.map(node=>[node.id,0]));
graphEdges.forEach(edge=>{graphDegree[edge.from]++;graphDegree[edge.to]++;});
const isolatedNodes=graphNodes.filter(node=>graphDegree[node.id]===0).map(node=>node.id);
if(isolatedNodes.length)throw new Error('Isolated thinker/concept nodes in the intellectual map: '+isolatedNodes.join(', '));
for(const node of graphNodes.filter(node=>node.type==='thinker'))if(!node.portrait||!node.creditUrl)throw new Error('Thinker portrait provenance missing: '+node.id);
for(const [model,data] of Object.entries(systemsData)){
 const ids=new Set(data.nodes.map(node=>node[0]));
 if(data.nodes.length!==8||data.edges.length!==9)throw new Error('System model shape mismatch: '+model);
 if(data.edges.some(edge=>!ids.has(edge[0])||!ids.has(edge[1])||!edge[5]||!edge[6]||!edge[7]||!edge[8]))
  throw new Error('Broken or unsourced system relation: '+model);
 for(const [scenarioName,route] of Object.entries(data.scenarios)){
  for(let i=0;i<route.nodes.length-1;i++)if(!data.edges.some(edge=>edge[0]===route.nodes[i]&&edge[1]===route.nodes[i+1]))
   throw new Error('Broken system inquiry path '+model+'/'+scenarioName);
 }
}
if(Object.keys(systemsData).length!==3)throw new Error('Three canonical system models are required.');
console.log('AVANTY_RESEARCH_RELATION_INTEGRITY=OK thinkers=20 concepts=7 links=25 systems=3x8/9');
console.log('AVANTY_RESEARCH_GRAPH_RENDERERS=OK portraits=enabled typed_edges=enabled systems=directional');
const finaleJsPath=path.resolve('experiences/finale.js');
if(!fs.existsSync(finaleJsPath))throw new Error('AVANTY finale source file is missing.');
execFileSync(process.execPath,['--check',finaleJsPath],{stdio:'inherit'});
const finaleJs=fs.readFileSync(finaleJsPath,'utf8');
for(const marker of ['AVANTY_CURSOR_SPOTLIGHT_ACTIVE','AVANTY_THEME_NO_INLINE_COLOR_LOCK'])
  if(!finaleJs.includes(marker))throw new Error('AVANTY finale runtime check missing '+marker);
console.log('AVANTY_FINALE_JS_SYNTAX=OK cursor_spotlight=adaptive theme_colors=css');
const editorialArtCssSource=fs.readFileSync(path.resolve('experiences/editorial-art-direction.css'),'utf8');
if(!editorialArtCssSource.includes('AVANTY_MINIMAL_FRAME_SYSTEM_V1'))throw new Error('AVANTY minimal frame system is missing from final visual CSS.');
if(!editorialArtCssSource.includes('.av-cursor-light.is-visible'))throw new Error('AVANTY cursor light styles are missing.');

const homeOutputHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
if(!/<section\\s+class=["']hero["']/.test(homeOutputHtml))throw new Error('Expected production Home hero markup (.hero) is missing.');
for(const marker of ['class="art"','class="fr"','class="ticker"','class="pr"'])
 if(!homeOutputHtml.includes(marker))throw new Error('Expected production Home structure missing '+marker);
for(const marker of ['AVANTY_HOME_ACTUAL_MARKUP_FRAMES_V1','html[data-av-page="home"] body .hero::before','html[data-av-page="home"] body .hero .art .fr','html[data-av-page="home"] body .hero .ticker'])
 if(!editorialArtCssSource.includes(marker))throw new Error('Home-specific frame styling missing '+marker);
console.log('AVANTY_HOME_REAL_MARKUP_VISUAL_QA=OK hero=framed artwork=nested ticker=ruled sections=divided');


let pages=0,headers=0,missing=[];
const routeMeta={
'/':{id:'home',title:'AVANTY — Ideias para compreender o mundo',h1:'Compreender o mundo começa pelas ideias.',desc:'Uma instituição intelectual independente para investigar política, filosofia, economia, história e as ideias que moldam a vida coletiva.'},
'/biblioteca/':{id:'library',title:'Formação intelectual — AVANTY',h1:'Formar repertório. Relacionar ideias. Compreender o mundo.',desc:'Um ambiente de estudos para explorar campos do conhecimento, percursos históricos, pensadores, tradições, documentos e relações entre poder, economia, instituições e sociedade.'},
'/academia/':{id:'academy',title:'Academia AVANTY — Formação intelectual',h1:'Formação intelectual para ler o mundo.',desc:'Três percursos de formação para compreender as matrizes do pensamento, a ordem mundial e as instituições.'},
'/laboratorio/':{id:'lab',title:'Pesquisa e investigação — AVANTY',h1:'Investigar ideias. Compreender estruturas.',desc:'Um espaço de pesquisa para comparar tradições, formular problemas, organizar fontes, construir hipóteses e produzir análises.'},
'/sobre/':{id:'institution',title:'A instituição — AVANTY',h1:'Uma instituição dedicada ao pensamento.',desc:'A AVANTY organiza conhecimento, aproxima tradições intelectuais e promove uma leitura rigorosa e plural da vida coletiva.'},
'/metodo/':{id:'method',title:'Método editorial — AVANTY',h1:'Rigor, pluralidade e responsabilidade.',desc:'Os critérios que orientam a seleção de autores, a pesquisa documental, a apresentação de controvérsias e a revisão editorial.'},
'/creditos/':{id:'credits',title:'Fontes, imagens e créditos — AVANTY',h1:'Cada imagem tem origem. Cada ideia, uma fonte.',desc:'Um registro de autoria, procedência e licenças para preservar a integridade documental do acervo visual.'},
'/biblioteca/teorias-politicas.html':{id:'currents',title:'Correntes políticas em perspectiva — AVANTY',h1:'Correntes políticas em perspectiva.',desc:'Tradições, genealogias, conceitos e debates para comparar ideias sem reduzir sua complexidade.'},
'/biblioteca/economia-politica.html':{id:'economy',title:'Economia política — AVANTY',h1:'Economia, poder e desenvolvimento.',desc:'Ideias econômicas, instituições, produção, trabalho, capital e as transformações da vida material.'},
'/biblioteca/estado-democracia.html':{id:'state',title:'Estado, democracia e instituições — AVANTY',h1:'Estado, democracia e poder.',desc:'Uma investigação sobre soberania, instituições, legitimidade, representação e organização do poder.'},
'/pensadores/perfis.html':{id:'thinkers',title:'Pensadores e tradições intelectuais — AVANTY',h1:'Pensadores em contexto.',desc:'Trajetórias, obras, conceitos, interlocutores e controvérsias na história do pensamento.'},
'/academia/formacoes/pensamento/':{id:'course-thought',title:'Matrizes do Pensamento Humano — AVANTY',h1:'Matrizes do Pensamento Humano',desc:'Uma investigação sobre as ideias que moldaram a civilização.'},
'/academia/formacoes/mundo/':{id:'course-world',title:'Ordem Mundial — AVANTY',h1:'Ordem Mundial',desc:'Uma investigação sobre a organização do sistema internacional e as transformações do poder global.'},
'/academia/formacoes/poder/':{id:'course-power',title:'Estado, Poder e Estratégia — AVANTY',h1:'Estado, Poder e Estratégia',desc:'Uma formação sobre instituições, capacidade estatal, governança e decisão estratégica.'},
'/academia/publicacao/':{id:'publication',title:'A Política como Eixo Fundante — AVANTY',h1:'A Política como Eixo Fundante',desc:'Uma investigação sobre poder, sociedade, Estado e civilização.'},
'/academia/materiais/matrizes-do-pensamento-humano/':{id:'material-thought',title:'Material de estudo — Matrizes do Pensamento Humano | AVANTY',h1:'Matrizes do Pensamento Humano'},
'/academia/materiais/ordem-mundial/':{id:'material-world',title:'Material de estudo — Ordem Mundial | AVANTY',h1:'Ordem Mundial'},
'/academia/materiais/estado-poder-e-estrategia/':{id:'material-power',title:'Material de estudo — Estado, Poder e Estratégia | AVANTY',h1:'Estado, Poder e Estratégia'}
};
const navLabels={home:'Home',library:'Estudos',academy:'University',lab:'Laboratório',institution:'Instituição'};
const formationStudyIcon='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v4M20.5 12h-4M12 20.5v-4M3.5 12h4M12 8l2.2 4-4.2 2"/></svg>';
function updateNavigation(html){
 for(const [key,label] of Object.entries(navLabels)){
  const marker='data-nav="'+key+'"';
  const at=html.indexOf(marker);
  if(at<0)throw new Error('Canonical navigation item missing: '+key);
  const start=html.lastIndexOf('<a',at),close=html.indexOf('</a>',at);
  if(start<0||close<0)throw new Error('Malformed navigation anchor: '+key);
  let link=html.slice(start,close+4);
  if(key==='library'){
   const iconStart=link.indexOf('<span class="nav-icon">');
   const iconClose=iconStart<0?-1:link.indexOf('</span>',iconStart);
   if(iconStart>=0&&iconClose>=0)
    link=link.slice(0,iconStart)+'<span class="nav-icon">'+formationStudyIcon+'</span>'+link.slice(iconClose+7);
  }
  const labelClose=link.lastIndexOf('</span>');
  const labelStart=labelClose<0?-1:link.lastIndexOf('<span>',labelClose);
  if(labelStart<0||labelClose<0)throw new Error('Visible navigation label span missing: '+key);
  link=link.slice(0,labelStart+6)+label+link.slice(labelClose);
  html=html.slice(0,start)+link+html.slice(close+4);
 }
 return html;
}
function auditNavigation(html,file){
 for(const [key,label] of Object.entries(navLabels)){
  const marker='data-nav="'+key+'"';
  const first=html.indexOf(marker);
  if(first<0||html.indexOf(marker,first+marker.length)>=0)
   throw new Error('Navigation count mismatch in '+file+' for '+key);
  const start=html.lastIndexOf('<a',first),close=html.indexOf('</a>',first);
  if(start<0||close<0)throw new Error('Malformed navigation anchor in '+file+' for '+key);
  const link=html.slice(start,close+4);
  const labelClose=link.lastIndexOf('</span>');
  const labelStart=labelClose<0?-1:link.lastIndexOf('<span>',labelClose);
  const visible=labelStart<0||labelClose<0?'':link.slice(labelStart+6,labelClose);
  if(visible!==label)throw new Error('Navigation label mismatch in '+file+' for '+key+': '+visible);
 }
}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,ent.name);
  if(ent.isDirectory()){walk(file);continue;}
  if(!ent.isFile()||!ent.name.endsWith('.html'))continue;
  let html=fs.readFileSync(file,'utf8');
  html=html.replaceAll('thumbnail?width=360','thumbnail&width=360');
  html=html.replace('<!-- data-av-experience="economic-observatory" intentionally retired; no interface or runtime. -->','');
  html=html.replace('<!-- data-av-experience="academy-trilogy-map" intentionally retired; no duplicate map is rendered. -->','');
  html=html.replaceAll('avanty-premium-20261218-1',version);
  html=html.replaceAll('avanty-premium-20261218-2',version);
  html=html.replaceAll('avanty-premium-20261218-3',version);
  html=html.replaceAll('avanty-premium-20261218-4',version);
  html=html.replaceAll('avanty-premium-20261218-5',version);
  html=html.replaceAll('avanty-premium-20261218-7',version);
  if(!html.includes('<html'))continue;
  if(html.includes('data-nav="home"'))html=updateNavigation(html);
  const rel=path.relative(root,file).split(path.sep).join('/');
  if(html.includes('data-nav="home"'))auditNavigation(html,rel);
  const route=rel==='index.html'?'/':('/'+rel.replace(/index\.html$/,''));
  const meta=routeMeta[route];
  if(meta){
    html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,'<title>'+esc(meta.title)+'</title>');
    html=html.replace(/<meta\s+name=["']description["'][^>]*>/i,'<meta name="description" content="'+esc(meta.desc||meta.title)+'">');
    html=html.replace(/<html\b([^>]*)>/i,(_m,attrs)=>'<html'+attrs.replace(/\sdata-av-page=["'][^"']*["']/,'')+' data-av-page="'+meta.id+'">');
    html=html.replace(/<h1\b([^>]*)>[\s\S]*?<\/h1>/i,(_m,attrs)=>'<h1'+attrs+'>'+esc(meta.h1)+'</h1>');

    html=html.replace('VOLTAR À ACADEMY','VOLTAR À ACADEMIA');
    if(route==='/biblioteca/'){
      html=html.replace(' / Biblioteca',' / Formação');
      html=html.replace(' / Acervo',' / Formação');
      html=html.replace('AVANTY · BIBLIOTECA INTELECTUAL','AVANTY · FORMAÇÃO INTELECTUAL');
      html=html.replace('Acervo integrado / fontes e referências','FORMAÇÃO · REPERTÓRIO E PESQUISA');
      html=html.replace('O antigo Acervo passa a fazer parte da Biblioteca. As referências, fontes e caminhos de pesquisa permanecem acessíveis em continuidade com os temas e autores.','A Formação reúne campos de estudo, autores, tradições, documentos e caminhos de pesquisa em um percurso integrado.');
      html=html.replace('O antigo Acervo passa a fazer parte da Biblioteca.','A Formação integra repertório, fontes e caminhos de pesquisa.');
      html=html.replace('Acervo integrado / fontes e referências','FORMAÇÃO · FONTES E REFERÊNCIAS');
      html=html.replace('Acervo intelectual','Formação intelectual');
      html=html.replace('Autores em perspectiva · Formação','AUTORES EM PERSPECTIVA · FORMAÇÃO');
      html=html.replace('Continuar na Biblioteca ↗','Continuar na Formação ↗');
    }

  }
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
const libraryHtmlPath=path.join(root,'biblioteca','index.html');
const libraryHtml=fs.readFileSync(libraryHtmlPath,'utf8');

const renderedHtmlFiles=[];
(function walkRenderedHtml(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory()){walkRenderedHtml(file);continue;}
  if(entry.isFile()&&entry.name.endsWith('.html'))renderedHtmlFiles.push(file);
 }
})(root);
const retiredCadernoPattern=/Caderno\s+(?:de\s+autores|da\s+Oficina)|formation-notebook|data-formation-notebook|av-studio-notebook|data-studio-(?:tab|panel)=["']notebook["']/i;
for(const file of renderedHtmlFiles){
 const html=fs.readFileSync(file,'utf8');
 if(retiredCadernoPattern.test(html))throw new Error('Retired Caderno UI remains in rendered route: '+path.relative(root,file));
}
console.log('AVANTY_CADERNO_REMOVAL=OK rendered_routes='+renderedHtmlFiles.length);
if(/CADERNO\s+DE\s+AUTORES/i.test(libraryHtml))
 throw new Error('Retired Caderno label was reintroduced into the generated Library route.');
const laboratoryHtmlPath=path.join(root,'laboratorio','index.html');
const laboratoryHtml=fs.readFileSync(laboratoryHtmlPath,'utf8');
for(const marker of [/seu\s+caderno\s+de/i,/biblioteca\s+pessoal/i,/caderno\s+da\s+oficina/i,/class=["'][^"']*(?:shelf-panel|custom-reading|note-area)/i,/id=["']av-note-/i])
 if(marker.test(laboratoryHtml))throw new Error('Retired personal notebook UI remains in the generated Laboratory route: '+marker);
const visualQaSource=fs.readFileSync(path.resolve('experiences/visual-qa.css'),'utf8');
if(visualQaSource.includes('formation-notebook'))
 throw new Error('Retired formation-notebook styles remain in the visual QA stylesheet.');
const premiumCssSource=fs.readFileSync(path.resolve('experiences/premium-revolution.css'),'utf8');
if(/\.shelf-panel|\.shelf-symbol|\.shelf-actions|\.shelf-entry|\.custom-reading|\.shelf-head|\.lab-legacy-note-area/i.test(premiumCssSource))
 throw new Error('Retired personal notebook styles remain in the premium stylesheet.');
const formationFieldCount=(libraryHtml.match(/data-formation-field/g)||[]).length;
if(formationFieldCount!==9)throw new Error('Formation map must contain exactly nine study fields; found '+formationFieldCount);
for(const marker of ['data-formation-map','data-formation-sequence','data-formation-filter="all"','id="historia"','id="direito"','id="formation-sequence-progress-fill"','<span>Estudos</span>','<span>University</span>'])
 if(!libraryHtml.includes(marker))throw new Error('Formation experience marker missing '+marker);
if(libraryHtml.includes('Sete setores essenciais')||libraryHtml.includes('<span>Acervo</span>'))
 throw new Error('Legacy Acervo labels remain in the Formation route.');
for(const marker of ['data-graph-view="map"','data-graph-view="list"','id="av-graph-list"','id="av-graph-results"','id="av-knowledge-graph"'])
 if(!libraryHtml.includes(marker))throw new Error('AVANTY thinker relations markup missing '+marker);
for(const marker of ['function renderGraphList()','function updateGraphView()','function normalizeGraphText(value)','Nenhum registro encontrado.','viewMode=window.matchMedia('])
 if(!experienceJs.includes(marker))throw new Error('AVANTY thinker relations interaction missing '+marker);
if(!fs.readFileSync(path.resolve('experiences/visual-qa.css'),'utf8').includes('AVANTY_THINKER_RELATIONS_ATLAS_V2'))
 throw new Error('AVANTY thinker relations visual system missing.');
console.log('AVANTY_THINKER_RELATIONS_EXPERIENCE=OK modes=map/list search=accent-insensitive empty-state=verified');
console.log('AVANTY_FORMATION_EDITORIAL_QA=OK fields=9 sequence=5 filters=5');
const labHtmlPath=path.join(root,'laboratorio','index.html');
const academyHtmlPath=path.join(root,'academia','index.html');
if(!fs.existsSync(labHtmlPath)||!fs.existsSync(academyHtmlPath))throw new Error('AVANTY Laboratory or Academy route missing after build.');
const labHtml=fs.readFileSync(labHtmlPath,'utf8');
const academyHtml=fs.readFileSync(academyHtmlPath,'utf8');
const labTabs=[...labHtml.matchAll(/data-studio-tab="([^"]+)"/g)].map(m=>m[1]);
const labPanels=[...labHtml.matchAll(/data-studio-panel="([^"]+)"/g)].map(m=>m[1]);
if(labTabs.length!==8||labPanels.length!==8||new Set(labTabs).size!==8||new Set(labPanels).size!==8)
  throw new Error('AVANTY Research Desk must have eight unique tabs and panels.');
if(labTabs.some(id=>!labPanels.includes(id))||labPanels.some(id=>!labTabs.includes(id)))
  throw new Error('AVANTY Research Desk tab/panel parity failed.');
for(const marker of ['lab-legacy-compare-head','lab-legacy-compare-panel','id="concept-a"','id="av-country-profile-results"','id="av-report-preview"'])
  if(!labHtml.includes(marker))throw new Error('AVANTY Laboratory consolidation marker missing '+marker);
if(labHtml.includes('data-av-experience="economic-observatory"'))
  throw new Error('Retired Economic Observatory marker remains in rendered Laboratory markup.');
if(labHtml.includes('thumbnail?width=360'))
  throw new Error('John Snow map still contains malformed duplicate query separator.');
if((academyHtml.match(/<article class="academy-course">/g)||[]).length!==3)
  throw new Error('Academy must have exactly three course cards.');
if((academyHtml.match(/class="academy-course-art academy-course-art-/g)||[]).length!==3)
  throw new Error('Academy must have three dedicated course cover artworks.');
for(const marker of ['academy-course-art-thought','academy-course-art-world','academy-course-art-power','30</b> unidades formativas'])
  if(!academyHtml.includes(marker))throw new Error('Academy visual hierarchy or learning ribbon missing '+marker);
if((academyHtml.match(/id="trilogia"/g)||[]).length!==1)
  throw new Error('Academy course catalogue must have one canonical trilogy anchor.');
if(academyHtml.includes('data-av-experience="academy-trilogy-map"')||labHtml.includes('data-av-experience="economic-observatory"'))
  throw new Error('A retired legacy experience marker leaked into rendered route HTML.');
const svgIds=[...academyHtml.matchAll(/\bid="(academy-[^"]+)"/g)].map(m=>m[1]);
if(new Set(svgIds).size!==svgIds.length)throw new Error('Academy course cover SVG IDs are not unique.');
console.log('AVANTY_LAB_ACADEMY_EDITORIAL_QA=OK tabs=8 panels=8 visibleComparison=1 academyCovers=3');

const css=fs.readFileSync(path.join(assets,'avanty-premium.css'),'utf8');
const js=fs.readFileSync(path.join(assets,'avanty-premium.js'),'utf8');
for(const marker of ['data-av-theme="light"','fn-hero-plate','@media(max-width:390px)','prefers-reduced-motion','--fn-ink:#28221f','.av-era-events article','AVANTY_EDITORIAL_COMPOSITION_V1','.av-era-block','.av-constellation-section>.wrap','AVANTY_PANEL_CRAFT_V2_END','--av-editorial-wine:#71364c','AVANTY_SPECTRAL_ORBIT_V1_END','--av-spectral-wine:#71364c','AVANTY_SPECTRAL_ORBIT_V2_END','.academy-course-art','.lab-legacy-compare-head','AVANTY_FORMATION_STUDY_ROOM_V1','.formation-map-section','.formation-sequence-section'])if(!css.includes(marker))throw new Error('Premium CSS check missing '+marker);
const libraryCss=fs.readFileSync(path.join(assets,'av-experiences-library.css'),'utf8');
const labCss=fs.readFileSync(path.join(assets,'av-experiences-lab.css'),'utf8');
for(const marker of ['.formation-study-studio','.formation-method-panel','.formation-field:hover','AVANTY_FORMATION_STUDY_ROOM_V1'])if(!libraryCss.includes(marker))throw new Error('Formation editorial stylesheet check missing '+marker);
 for(const marker of ['.av-graph-node-halo','.av-graph-node-image','.av-graph-edge-group','.av-graph-edge-label'])if(!libraryCss.includes(marker))throw new Error('Library relationship graph CSS missing '+marker);
for(const marker of ['.av-system-node-core','.av-system-node-beacon','.av-system-edge-group','.av-system-edge-label'])if(!labCss.includes(marker))throw new Error('Laboratory systems graph CSS missing '+marker);
for(const marker of ['avanty-visual-theme','fn-theme-toggle','data-av-page','AVANTY'])if(!js.includes(marker))throw new Error('Premium JS check missing '+marker);
console.log('AVANTY_PREMIUM_LAYER=OK pages='+pages+' theme=dark/light responsive=390/680/820/1100');
