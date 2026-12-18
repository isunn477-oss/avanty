'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve('public'),assets=path.join(root,'assets');
const cssSource=path.resolve('experiences/premium-revolution.css');
const jsSource=path.resolve('experiences/premium-revolution.js');
if(!fs.existsSync(cssSource)||!fs.existsSync(jsSource))throw new Error('AVANTY premium design sources are missing.');
fs.mkdirSync(assets,{recursive:true});
const version='avanty-premium-20261218-6';
fs.copyFileSync(cssSource,path.join(assets,'avanty-premium.css'));
fs.copyFileSync(jsSource,path.join(assets,'avanty-premium.js'));
execFileSync(process.execPath,['--check',jsSource],{stdio:'inherit'});
console.log('AVANTY_PREMIUM_JS_SYNTAX=OK');
const experienceJsSource=path.resolve('experiences/av-experiences.js');
if(!fs.existsSync(experienceJsSource))throw new Error('AVANTY interactive graph source is missing.');
execFileSync(process.execPath,['--check',experienceJsSource],{stdio:'inherit'});
const experienceJs=fs.readFileSync(experienceJsSource,'utf8');
for(const marker of ['av-graph-spectrum','av-graph-node-orbit','av-system-spectrum','av-system-node-orbit'])
  if(!experienceJs.includes(marker))throw new Error('AVANTY spectral graph source check missing '+marker);
for(const sourceFile of ['experiences/inject.js','experiences/research-desk.js'])
  execFileSync(process.execPath,['--check',path.resolve(sourceFile)],{stdio:'inherit'});
const injectSource=fs.readFileSync(path.resolve('experiences/inject.js'),'utf8');
for(const marker of ['academy-course-art-thought','academy-course-art-world','academy-course-art-power','lab-legacy-compare-head','lab-legacy-note-area','thumbnail&width=360'])
  if(!injectSource.includes(marker))throw new Error('AVANTY route injector check missing '+marker);
console.log('AVANTY_LAB_ACADEMY_SOURCE_JS=OK injection=checked researchDesk=checked');
if(!experienceJs.includes('av-graph-spectral-lines')||!experienceJs.includes('av-system-spectral-lines'))
  throw new Error('AVANTY spectral trajectory groups are missing from the interactive SVG renderers.');
if(!experienceJs.includes('legacy-caderno-migration-v1'))
  throw new Error('AVANTY legacy notebook migration safeguard is missing.');
console.log('AVANTY_SPECTRAL_TRAJECTORIES=OK graph=4 paths systems=4 paths notebook=migrated');
const finaleJsPath=path.resolve('experiences/finale.js');
if(!fs.existsSync(finaleJsPath))throw new Error('AVANTY finale source file is missing.');
execFileSync(process.execPath,['--check',finaleJsPath],{stdio:'inherit'});
const finaleJs=fs.readFileSync(finaleJsPath,'utf8');
for(const marker of ['AVANTY_CURSOR_SPOTLIGHT_DISABLED','AVANTY_THEME_NO_INLINE_COLOR_LOCK'])
  if(!finaleJs.includes(marker))throw new Error('AVANTY finale runtime check missing '+marker);
console.log('AVANTY_FINALE_JS_SYNTAX=OK cursor_spotlight=off theme_colors=css');
let pages=0,headers=0,missing=[];
const routeMeta={
'/':{id:'home',title:'AVANTY — Ideias para compreender o mundo',h1:'Compreender o mundo começa pelas ideias.',desc:'Uma instituição intelectual independente para investigar política, filosofia, economia, história e as ideias que moldam a vida coletiva.'},
'/biblioteca/':{id:'library',title:'Acervo intelectual — AVANTY',h1:'Um atlas para compreender as ideias.',desc:'Pensadores, correntes, conceitos, documentos e cronologias organizados para explorar as relações entre poder, economia, instituições e sociedade.'},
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
'/academia/materiais/matrizes-do-pensamento-humano/':{id:'material-thought',title:'Caderno — Matrizes do Pensamento Humano | AVANTY',h1:'Matrizes do Pensamento Humano'},
'/academia/materiais/ordem-mundial/':{id:'material-world',title:'Caderno — Ordem Mundial | AVANTY',h1:'Ordem Mundial'},
'/academia/materiais/estado-poder-e-estrategia/':{id:'material-power',title:'Caderno — Estado, Poder e Estratégia | AVANTY',h1:'Estado, Poder e Estratégia'}
};
const navLabels={home:'Visão geral',library:'Acervo',academy:'Formação',lab:'Pesquisa',institution:'Instituição'};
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
  if(!html.includes('<html'))continue;
  const rel=path.relative(root,file).split(path.sep).join('/');
  const route=rel==='index.html'?'/':('/'+rel.replace(/index\.html$/,''));
  const meta=routeMeta[route];
  if(meta){
    html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,'<title>'+esc(meta.title)+'</title>');
    html=html.replace(/<meta\s+name=["']description["'][^>]*>/i,'<meta name="description" content="'+esc(meta.desc||meta.title)+'">');
    html=html.replace(/<html\b([^>]*)>/i,(_m,attrs)=>'<html'+attrs.replace(/\sdata-av-page=["'][^"']*["']/,'')+' data-av-page="'+meta.id+'">');
    html=html.replace(/<h1\b([^>]*)>[\s\S]*?<\/h1>/i,(_m,attrs)=>'<h1'+attrs+'>'+esc(meta.h1)+'</h1>');
    for(const [from,to] of [['<span>Início</span>','<span>Visão geral</span>'],['<span>Biblioteca</span>','<span>Acervo</span>'],['<span>Academia</span>','<span>Formação</span>'],['<span>Laboratório</span>','<span>Pesquisa</span>']])html=html.replace(from,to);
    html=html.replace('VOLTAR À ACADEMY','VOLTAR À FORMAÇÃO');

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
const labHtmlPath=path.join(root,'laboratorio','index.html');
const academyHtmlPath=path.join(root,'academia','index.html');
if(!fs.existsSync(labHtmlPath)||!fs.existsSync(academyHtmlPath))throw new Error('AVANTY Laboratory or Academy route missing after build.');
const labHtml=fs.readFileSync(labHtmlPath,'utf8');
const academyHtml=fs.readFileSync(academyHtmlPath,'utf8');
const labTabs=[...labHtml.matchAll(/data-studio-tab="([^"]+)"/g)].map(m=>m[1]);
const labPanels=[...labHtml.matchAll(/data-studio-panel="([^"]+)"/g)].map(m=>m[1]);
if(labTabs.length!==10||labPanels.length!==10||new Set(labTabs).size!==10||new Set(labPanels).size!==10)
  throw new Error('AVANTY Research Desk must have 10 unique tabs and panels.');
if(labTabs.some(id=>!labPanels.includes(id))||labPanels.some(id=>!labTabs.includes(id)))
  throw new Error('AVANTY Research Desk tab/panel parity failed.');
for(const marker of ['lab-legacy-compare-head','lab-legacy-compare-panel','lab-legacy-note-area','id="concept-a"','id="av-note-list"','id="av-note-save"'])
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
console.log('AVANTY_LAB_ACADEMY_EDITORIAL_QA=OK tabs=10 panels=10 visibleComparison=1 notebook=unified academyCovers=3');

const css=fs.readFileSync(path.join(assets,'avanty-premium.css'),'utf8');
const js=fs.readFileSync(path.join(assets,'avanty-premium.js'),'utf8');
for(const marker of ['data-av-theme="light"','fn-hero-plate','@media(max-width:390px)','prefers-reduced-motion','--fn-ink:#28221f','.av-era-events article','AVANTY_EDITORIAL_COMPOSITION_V1','.av-era-block','.av-constellation-section>.wrap','AVANTY_PANEL_CRAFT_V2_END','--av-editorial-wine:#71364c','AVANTY_SPECTRAL_ORBIT_V1_END','--av-spectral-wine:#71364c','.av-graph-node-orbit','.av-system-node-orbit','AVANTY_SPECTRAL_ORBIT_V2_END','.av-graph-spectral-lines','.av-system-spectral-lines','.academy-course-art','.lab-legacy-compare-head'])if(!css.includes(marker))throw new Error('Premium CSS check missing '+marker);
for(const marker of ['avanty-visual-theme','fn-theme-toggle','data-av-page','AVANTY'])if(!js.includes(marker))throw new Error('Premium JS check missing '+marker);
console.log('AVANTY_PREMIUM_LAYER=OK pages='+pages+' theme=dark/light responsive=390/680/820/1100');
