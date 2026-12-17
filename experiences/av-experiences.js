(()=> {
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svgNS='http://www.w3.org/2000/svg';

/* 01 — Seven-field interactive atlas */
function initHomeAtlas(){
 const root=$('[data-av-experience="home-atlas"]'); if(!root)return;
 const fields=[
  {id:'philosophy',n:'01',k:'FUNDAMENTOS',name:'Filosofia política',desc:'Justiça, liberdade, autoridade, legitimidade e bem comum: as perguntas que atravessam a vida coletiva.',question:'O que torna o poder legítimo?',tags:['Justiça','Liberdade','Legitimidade'],url:'/biblioteca/#filosofia',cat:'ideas'},
  {id:'theories',n:'02',k:'TRADIÇÕES',name:'Teorias políticas',desc:'Liberalismos, conservadorismos, socialismos, republicanismos e teorias críticas em diálogo e disputa.',question:'Que sociedade cada tradição procura construir?',tags:['Liberalismo','Socialismo','Republicanismo'],url:'/biblioteca/teorias-politicas.html',cat:'ideas'},
  {id:'economy',n:'03',k:'PRODUÇÃO E DISTRIBUIÇÃO',name:'Economia política',desc:'Mercado, Estado, trabalho, capital, moeda, desenvolvimento e desigualdade.',question:'Como riqueza e poder se distribuem?',tags:['Capital','Trabalho','Desenvolvimento'],url:'/biblioteca/economia-politica.html',cat:'economy'},
  {id:'institutions',n:'04',k:'ORGANIZAÇÃO DO PODER',name:'Estado e instituições',desc:'Soberania, constituição, burocracia, federalismo, separação de poderes e políticas públicas.',question:'Como as instituições limitam e organizam o poder?',tags:['Soberania','Burocracia','Constituição'],url:'/biblioteca/estado-democracia.html',cat:'institutions'},
  {id:'democracy',n:'05',k:'REGIMES E PARTICIPAÇÃO',name:'Democracia e regimes',desc:'Representação, participação, pluralismo, partidos, autoritarismo e qualidade democrática.',question:'O que sustenta uma democracia?',tags:['Representação','Pluralismo','Eleições'],url:'/biblioteca/#democracia',cat:'democracy'},
  {id:'world',n:'06',k:'SISTEMA INTERNACIONAL',name:'Relações internacionais',desc:'Ordem global, diplomacia, guerra, segurança, cooperação e dependência.',question:'Quem define as regras da ordem mundial?',tags:['Geopolítica','Diplomacia','Segurança'],url:'/biblioteca/#ri',cat:'world'},
  {id:'brazil',n:'07',k:'PERSPECTIVAS REGIONAIS',name:'Brasil e América Latina',desc:'Formação do Estado, dependência, desenvolvimento, raça, classe e democracia na experiência regional.',question:'Como a história moldou nossas instituições?',tags:['Formação estatal','Dependência','Democracia'],url:'/biblioteca/#pensadores-na-biblioteca',cat:'brazil'}
 ];
 const nodes=$$('[data-atlas-field]',root),name=$('#av-atlas-name'),desc=$('#av-atlas-description'),question=$('#av-atlas-question'),index=$('#av-atlas-index'),tags=$('#av-atlas-tags'),link=$('#av-atlas-link');
 let selected='philosophy',active='all',query='';
 function update(){
  const item=fields.find(x=>x.id===selected)||fields[0];
  nodes.forEach(node=>{
   const f=fields.find(x=>x.id===node.dataset.atlasField);
   const visible=f&&(!query||(f.name+' '+f.desc+' '+f.tags.join(' ')).toLocaleLowerCase('pt-BR').includes(query))&&(active==='all'||f.cat===active);
   node.hidden=!visible;node.classList.toggle('is-active',node.dataset.atlasField===selected);
   node.setAttribute('aria-pressed',String(node.dataset.atlasField===selected));
  });
  if(name)name.textContent=item.name;if(desc)desc.textContent=item.desc;if(question)question.textContent=item.question;
  if(index)index.textContent='CAMPO '+item.n+' / '+item.k;
  if(tags)tags.innerHTML=item.tags.map(t=>'<span>'+esc(t)+'</span>').join('');
  if(link){link.href=item.url;link.innerHTML='Abrir percurso de estudo <span>↗</span>';}
  const visible=nodes.filter(n=>!n.hidden);
  root.classList.toggle('has-filter',visible.length!==nodes.length);
 }
 nodes.forEach(n=>{n.addEventListener('click',()=>{selected=n.dataset.atlasField;update()});n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selected=n.dataset.atlasField;update()}})});
 const search=$('#home-topic-search');if(search)search.addEventListener('input',()=>{query=search.value.trim().toLocaleLowerCase('pt-BR');update()});
 $$('[data-home-filter]').forEach(b=>b.addEventListener('click',()=>{active=b.dataset.homeFilter||'all';update()}));
 const toggle=$('[data-atlas-catalog-toggle]'),catalog=$('#home-topic-grid');
 if(toggle&&catalog){toggle.addEventListener('click',()=>{catalog.hidden=!catalog.hidden;toggle.setAttribute('aria-expanded',String(!catalog.hidden));toggle.innerHTML=(catalog.hidden?'Abrir':'Fechar')+' índice detalhado dos sete campos <span>'+(catalog.hidden?'＋':'−')+'</span>';});}
 update();
}

/* 02 — Curated knowledge constellation. Edges describe thematic dialogue, not automatic causation. */
const graphNodes=[
 {id:'plato',type:'thinker',name:'Platão',x:100,y:90,area:'Antiguidade',summary:'A justiça, a organização da pólis e a relação entre conhecimento e governo atravessam a investigação política platônica.',url:'/biblioteca/#pensadores-na-biblioteca',work:'A República'},
 {id:'aristotle',type:'thinker',name:'Aristóteles',x:112,y:260,area:'Antiguidade',summary:'Examina constituições, regimes, cidadania e a finalidade da comunidade política a partir da observação comparativa.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Política'},
 {id:'machiavelli',type:'thinker',name:'Maquiavel',x:300,y:82,area:'Renascimento',summary:'Analisa conflito, fundação, manutenção do poder e a autonomia relativa da ação política.',url:'/biblioteca/#pensadores-na-biblioteca',work:'O Príncipe'},
 {id:'hobbes',type:'thinker',name:'Hobbes',x:390,y:205,area:'Século XVII',summary:'Investiga como autoridade soberana e pacto podem produzir ordem diante da insegurança.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Leviatã'},
 {id:'locke',type:'thinker',name:'Locke',x:575,y:115,area:'Século XVII',summary:'Relaciona governo limitado, direitos, consentimento e proteção da propriedade.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Segundo tratado sobre o governo'},
 {id:'rousseau',type:'thinker',name:'Rousseau',x:575,y:300,area:'Século XVIII',summary:'Interroga soberania popular, vontade geral, liberdade civil e os fundamentos da associação política.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Do contrato social'},
 {id:'smith',type:'thinker',name:'Adam Smith',x:785,y:82,area:'Século XVIII',summary:'Investiga divisão do trabalho, mercados, comércio, riqueza e instituições morais.',url:'/biblioteca/#pensadores-na-biblioteca',work:'A riqueza das nações'},
 {id:'marx',type:'thinker',name:'Karl Marx',x:785,y:225,area:'Século XIX',summary:'Analisa capital, trabalho, classes sociais, produção e transformação histórica.',url:'/biblioteca/#pensadores-na-biblioteca',work:'O capital'},
 {id:'weber',type:'thinker',name:'Max Weber',x:310,y:425,area:'Séculos XIX–XX',summary:'Estuda dominação, legitimidade, burocracia, Estado e formas de organização social.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Economia e sociedade'},
 {id:'arendt',type:'thinker',name:'Hannah Arendt',x:555,y:445,area:'Século XX',summary:'Investiga poder, ação, pluralidade, autoridade e as condições da vida política.',url:'/biblioteca/#pensadores-na-biblioteca',work:'A condição humana'},
 {id:'dahl',type:'thinker',name:'Robert Dahl',x:785,y:410,area:'Século XX',summary:'Examina pluralismo, competição, participação e instituições democráticas.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Poliarquia'},
 {id:'state',type:'concept',name:'Estado',x:220,y:185,area:'Instituições',summary:'Forma histórica de organização do poder político, da autoridade e da administração territorial.',url:'/biblioteca/#estado',work:'Conceito transversal'},
 {id:'sovereignty',type:'concept',name:'Soberania',x:470,y:340,area:'Autoridade',summary:'Problema da autoridade política suprema, de seus limites e de seu reconhecimento.',url:'/biblioteca/#estado',work:'Conceito transversal'},
 {id:'economy',type:'concept',name:'Economia política',x:705,y:160,area:'Produção e distribuição',summary:'Campo que investiga relações entre produção, riqueza, trabalho, mercados e poder.',url:'/biblioteca/economia-politica.html',work:'Campo de estudo'},
 {id:'democracy',type:'concept',name:'Democracia',x:690,y:390,area:'Regimes',summary:'Regime e prática política que envolvem participação, competição, direitos e responsabilização.',url:'/biblioteca/#democracia',work:'Conceito transversal'}
];
const graphEdges=[
 ['plato','aristotle','tradição clássica'],['plato','state','formas de governo'],['aristotle','state','constituições e cidadania'],
 ['machiavelli','state','fundação e manutenção do poder'],['machiavelli','hobbes','ordem e conflito'],
 ['hobbes','locke','debate sobre contrato e autoridade'],['locke','rousseau','consentimento e soberania popular'],['hobbes','sovereignty','autoridade soberana'],['rousseau','sovereignty','soberania popular'],
 ['smith','economy','mercados e riqueza'],['marx','economy','capital e trabalho'],['smith','marx','debates de economia política'],
 ['weber','state','Estado e burocracia'],['weber','arendt','poder e legitimidade: problemas distintos'],['arendt','democracy','pluralidade e ação política'],['dahl','democracy','pluralismo e competição']
];
function initConstellation(){
 const svg=$('#av-knowledge-graph');if(!svg)return;
 const filter='[data-graph-filter]',search=$('#av-graph-search'),detail=$('#av-graph-detail'),relations=$('#av-graph-relations'),open=$('#av-graph-open');
 let mode='all',query='',selected='plato',zoom=1,panX=0,panY=0,drag=null;
 const ns=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 function nodeBy(id){return graphNodes.find(n=>n.id===id);}
 function applyView(){
  const w=900/zoom,h=550/zoom,x=(900-w)/2-panX,y=(550-h)/2-panY;
  svg.setAttribute('viewBox',x+' '+y+' '+w+' '+h);
 }
 function selectNode(id){
  const item=nodeBy(id);if(!item)return;selected=id;
  $$('[data-graph-node]',svg).forEach(g=>g.classList.toggle('is-active',g.dataset.graphNode===id));
  const links=graphEdges.filter(e=>e[0]===id||e[1]===id);
  if(detail){detail.querySelector('small').textContent=(item.type==='thinker'?'PENSADOR':'CONCEITO')+' · '+item.area;detail.querySelector('h3').textContent=item.name;detail.querySelector('p').textContent=item.summary;
   relations.innerHTML='<div class="av-graph-work"><small>OBRA / REFERÊNCIA DE LEITURA</small><strong>'+esc(item.work)+'</strong></div><div class="av-graph-rel-list"><small>RELAÇÕES NO MAPA</small>'+links.map(e=>{const other=nodeBy(e[0]===id?e[1]:e[0]);return '<span><b>'+esc(other.name)+'</b><i>'+esc(e[2])+'</i></span>'}).join('')+'</div>';
   open.href=item.url;open.textContent='Continuar na Biblioteca ↗';
  }
 }
 function render(){
  svg.replaceChildren();
  graphEdges.forEach((edge,i)=>{const a=nodeBy(edge[0]),b=nodeBy(edge[1]);if(!a||!b)return;const line=ns('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'av-graph-edge','data-edge':i});svg.append(line);});
  graphNodes.forEach(n=>{
   const visible=(mode==='all'||n.type===mode)&&(!query||(n.name+' '+n.summary+' '+n.area).toLocaleLowerCase('pt-BR').includes(query));
   const g=ns('g',{class:'av-graph-node '+n.type+(visible?'':' is-filtered'),'data-graph-node':n.id,role:'button',tabindex:visible?'0':'-1','aria-label':n.name+', '+(n.type==='thinker'?'pensador':'conceito')});
   g.append(ns('circle',{cx:n.x,cy:n.y,r:n.type==='thinker'?22:18}));
   const t=ns('text',{x:n.x,y:n.y+(n.type==='thinker'?39:34),'text-anchor':'middle'});t.textContent=n.name;g.append(t);
   g.addEventListener('click',()=>selectNode(n.id));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(n.id)}});
   svg.append(g);
  });
  $$('[data-edge]',svg).forEach(line=>{const e=graphEdges[+line.dataset.edge];const a=nodeBy(e[0]),b=nodeBy(e[1]);const vis=[a,b].every(n=>(mode==='all'||n.type===mode)&&(!query||(n.name+' '+n.summary).toLocaleLowerCase('pt-BR').includes(query)));line.classList.toggle('is-muted',!vis);});
  applyView();selectNode(selected);
 }
 $$(filter).forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.graphFilter;$$ (filter).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));
 if(search)search.addEventListener('input',()=>{query=search.value.trim().toLocaleLowerCase('pt-BR');render()});
 $$('[data-graph-zoom]').forEach(btn=>btn.addEventListener('click',()=>{zoom=Math.max(.85,Math.min(2.15,zoom+(Number(btn.dataset.graphZoom)||0)*.18));applyView()}));
 $('[data-graph-reset]')?.addEventListener('click',()=>{zoom=1;panX=0;panY=0;applyView()});
 svg.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.85,Math.min(2.15,zoom*(e.deltaY<0?1.12:.89)));applyView()},{passive:false});
 svg.addEventListener('pointerdown',e=>{if(e.target.closest('[data-graph-node]'))return;if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,panX,panY};svg.classList.add('is-panning');svg.setPointerCapture(e.pointerId)});
 svg.addEventListener('pointermove',e=>{if(!drag)return;const rect=svg.getBoundingClientRect(),w=900/zoom,h=550/zoom;panX=drag.panX-(e.clientX-drag.x)*w/rect.width;panY=drag.panY-(e.clientY-drag.y)*h/rect.height;applyView()});
 const stopDrag=()=>{drag=null;svg.classList.remove('is-panning')};
 svg.addEventListener('pointerup',stopDrag);svg.addEventListener('pointercancel',stopDrag);svg.addEventListener('lostpointercapture',stopDrag);
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)&&rootContains()){e.preventDefault();search?.focus()}});
 function rootContains(){return !!svg.closest('[data-av-experience="thinker-constellation"]')?.isConnected;}
 render();
}

/* 03 — Global timeline, with regional simultaneity and an explicit comparison mode */
const timelinePeriods=[
 {name:'Atenas, cidadania e mundo antigo',range:'c. 508 a.C. – século V',context:'A experiência da pólis, a expansão de Roma e diferentes formas de autoridade ajudam a situar as perguntas clássicas sobre cidadania, constituição e vida política.',events:[
  {date:'c. 508–507 a.C.',title:'Reformas de Clístenes em Atenas',region:'Europa',text:'Reorganização da participação cívica ateniense, frequentemente associada a uma etapa decisiva da formação democrática.',source:'https://www.britannica.com/biography/Cleisthenes',label:'Contexto histórico'}
 ]},
 {name:'Cartas, direitos e limites do poder',range:'séculos XIII–XV',context:'Conflitos entre monarquias, elites e comunidades produziram documentos e arranjos que passaram a integrar debates sobre limites jurídicos da autoridade.',events:[
  {date:'1215',title:'Magna Carta',region:'Europa',text:'Documento inglês que estabeleceu compromissos entre o rei e barões; sua recepção posterior tornou-se importante para a história dos limites do poder.',source:'https://www.bl.uk/magna-carta/articles/magna-carta-1215',label:'Documento histórico'}
 ]},
 {name:'Soberania e Estado moderno',range:'séculos XVI–XVII',context:'Guerras, reformas religiosas e disputas sobre autoridade acompanharam a consolidação de formas modernas de Estado e novos debates sobre soberania.',events:[
  {date:'1648',title:'Paz de Vestfália',region:'Europa',text:'Conjunto de tratados que encerrou a Guerra dos Trinta Anos e reorganizou relações políticas europeias; não deve ser tratado como origem única e instantânea do Estado soberano moderno.',source:'https://www.britannica.com/event/Peace-of-Westphalia',label:'Tratados e ordem política'}
 ]},
 {name:'Revoluções atlânticas',range:'1776–1789',context:'Declarações, revoluções e constituições colocaram em disputa representação, direitos, soberania popular e formas de governo.',events:[
  {date:'1776',title:'Declaração de Independência dos Estados Unidos',region:'Américas',text:'Documento político que articulou argumentos sobre direitos, consentimento e ruptura com a autoridade britânica.',source:'https://www.archives.gov/founding-docs/declaration-transcript',label:'Fonte primária'},
  {date:'1789',title:'Revolução Francesa',region:'Europa',text:'Transformação política que alterou estruturas do Antigo Regime e ampliou disputas sobre cidadania, soberania e representação.',source:'https://www.britannica.com/event/French-Revolution',label:'Transformação política'}
 ]},
 {name:'Industrialização e questão social',range:'século XIX',context:'Industrialização, expansão dos mercados, movimentos sociais e formação de Estados nacionais transformaram o debate sobre trabalho, propriedade e igualdade.',events:[
  {date:'1848',title:'Publicação do Manifesto Comunista',region:'Europa',text:'Texto de Marx e Engels inserido nas revoluções europeias de 1848 e nos debates sobre classes, capitalismo e transformação social.',source:'https://www.marxists.org/archive/marx/works/1848/communist-manifesto/',label:'Obra política'},
  {date:'1848',title:'Revoluções europeias',region:'Europa',text:'Ondas revolucionárias com demandas distintas por constituição, representação, direitos e transformações sociais.',source:'https://www.britannica.com/event/Revolutions-of-1848',label:'Movimento histórico'}
 ]},
 {name:'Guerras e rupturas da ordem',range:'1914–1918',context:'Conflitos de escala mundial, revoluções e colapso de impérios modificaram profundamente a política, as fronteiras e a organização econômica.',events:[
  {date:'1914–1918',title:'Primeira Guerra Mundial',region:'Global',text:'Conflito global que contribuiu para a desintegração de impérios, mudanças territoriais e reorganização das relações internacionais.',source:'https://www.britannica.com/event/World-War-I',label:'História global'}
 ]},
 {name:'Instituições multilaterais e pós-guerra',range:'1944–1948',context:'A reconstrução do pós-guerra acompanhou a criação de instituições multilaterais e novas normas para a cooperação e a proteção internacional.',events:[
  {date:'1944',title:'Conferência de Bretton Woods',region:'Global',text:'Encontro que definiu bases institucionais para o sistema monetário internacional do pós-guerra.',source:'https://www.imf.org/external/about/histcoop.htm',label:'Instituições econômicas'},
  {date:'1945',title:'Carta das Nações Unidas',region:'Global',text:'Tratado fundador da ONU, que estabeleceu propósitos e princípios para a organização internacional.',source:'https://www.un.org/en/about-us/un-charter/full-text',label:'Documento institucional'}
 ]},
 {name:'Redemocratização e nova constituição',range:'1988–1989',context:'Na América Latina, processos de transição democrática conviveram com mudanças políticas e o encerramento simbólico da divisão europeia da Guerra Fria.',events:[
  {date:'1988',title:'Constituição da República Federativa do Brasil',region:'Brasil',text:'A Constituição de 1988 reorganizou o Estado brasileiro e estabeleceu direitos e instituições da ordem democrática vigente.',source:'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',label:'Fonte constitucional'},
  {date:'1989',title:'Queda do Muro de Berlim',region:'Europa',text:'A abertura do Muro tornou-se símbolo da crise dos regimes comunistas do Leste Europeu e do fim da divisão da Alemanha.',source:'https://www.bpb.de/themen/deutsche-teilung/berliner-mauer/',label:'Transformação geopolítica'}
 ]},
 {name:'Reconfiguração global e crises',range:'1991–2008',context:'A dissolução da União Soviética e crises financeiras posteriores reconfiguraram debates sobre globalização, integração econômica e governança.',events:[
  {date:'1991',title:'Dissolução da União Soviética',region:'Global',text:'Fim formal da URSS e reorganização de Estados e relações internacionais na Eurásia.',source:'https://www.britannica.com/event/the-collapse-of-the-Soviet-Union',label:'Mudança geopolítica'},
  {date:'2008',title:'Crise financeira global',region:'Global',text:'Crise sistêmica que expôs fragilidades financeiras e reacendeu debates sobre regulação, risco e papel do Estado.',source:'https://www.federalreservehistory.org/essays/great-recession-and-its-aftermath',label:'História econômica'}
 ]},
 {name:'Mundo contemporâneo',range:'2020 em diante',context:'Choques sanitários, tecnológicos, climáticos e geopolíticos colocam à prova instituições, cadeias produtivas e formas de cooperação internacional.',events:[
  {date:'2020',title:'Pandemia de COVID-19',region:'Global',text:'Crise sanitária global com impactos sobre saúde pública, mobilidade, produção e coordenação institucional.',source:'https://www.who.int/emergencies/diseases/novel-coronavirus-2019',label:'Saúde global'}
 ]}
];
function initTimeline(){
 const root=$('[data-av-experience="global-timeline"]');if(!root)return;
 const range=$('#av-timeline-range'),title=$('#av-timeline-period'),context=$('#av-timeline-context'),eventsBox=$('#av-timeline-events'),compare=$('#av-timeline-compare'),second=$('#av-timeline-second'),compareOut=$('#av-timeline-compare-output');
 let region='all';
 second.innerHTML=timelinePeriods.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join('');
 second.value='3';
 function renderEvents(index,target){
  const p=timelinePeriods[index];const list=p.events.filter(e=>region==='all'||e.region===region);
  return '<div class="av-era-block"><div class="av-era-block-head"><small>'+esc(p.range)+'</small><strong>'+esc(p.name)+'</strong></div><div class="av-era-events">'+(list.length?list.map(e=>'<article><div class="av-event-date">'+esc(e.date)+'</div><div><span>'+esc(e.region)+' · '+esc(e.label)+'</span><h3>'+esc(e.title)+'</h3><p>'+esc(e.text)+'</p><a href="'+esc(e.source)+'" target="_blank" rel="noopener">Consultar fonte ↗</a></div></article>').join(''):'<p class="av-timeline-empty">Não há eventos deste recorte para o filtro regional selecionado.</p>')+'</div></div>';
 }
 function render(){
  const i=+range.value,p=timelinePeriods[i];title.textContent=p.name;
  context.innerHTML='<span>'+esc(p.range)+'</span><p>'+esc(p.context)+'</p>';
  eventsBox.innerHTML=renderEvents(i);
  second.disabled=!compare.checked;compareOut.hidden=!compare.checked;
  if(compare.checked){const j=+second.value;compareOut.innerHTML='<div><small>PERÍODO A</small>'+renderEvents(i)+'</div><div><small>PERÍODO B</small>'+renderEvents(j)+'</div>';}
 }
 range.addEventListener('input',render);compare.addEventListener('change',render);second.addEventListener('change',render);
 $$('[data-timeline-region]').forEach(b=>b.addEventListener('click',()=>{region=b.dataset.timelineRegion;$$('[data-timeline-region]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));
 render();
}

/* 04 — Academy trilogy map */
const trilogy=[
 {id:'thought',index:'FORMAÇÃO I / PENSAMENTO',name:'Matrizes do Pensamento Humano',desc:'Investigue as tradições filosóficas e as ideias que moldaram a civilização, compreendendo suas origens, disputas e transformações.',tags:['Filosofia','História das ideias','Tradições intelectuais'],url:'/academia/formacoes/pensamento/'},
 {id:'world',index:'FORMAÇÃO II / MUNDO',name:'Ordem Mundial',desc:'Compreenda a arquitetura do sistema internacional, as relações de poder, o território, a economia global e as mudanças da ordem mundial.',tags:['Geopolítica','Economia global','Relações internacionais'],url:'/academia/formacoes/mundo/'},
 {id:'power',index:'FORMAÇÃO III / PODER',name:'Estado, Poder e Estratégia',desc:'Examine instituições, soberania, legitimidade, burocracia e os mecanismos que estruturam a decisão política.',tags:['Estado','Instituições','Estratégia'],url:'/academia/formacoes/poder/'}
];
function initTrilogy(){
 const root=$('[data-av-experience="academy-trilogy-map"]');if(!root)return;
 const name=$('#av-trilogy-name'),desc=$('#av-trilogy-description'),tags=$('#av-trilogy-tags'),index=$('#av-trilogy-index'),link=$('#av-trilogy-link');
 function select(id){const item=trilogy.find(x=>x.id===id)||trilogy[0];$$('[data-trilogy]',root).forEach(b=>{b.classList.toggle('is-active',b.dataset.trilogy===id);b.setAttribute('aria-pressed',String(b.dataset.trilogy===id))});name.textContent=item.name;desc.textContent=item.desc;index.textContent=item.index;tags.innerHTML=item.tags.map(t=>'<span>'+esc(t)+'</span>').join('');link.href=item.url;}
 $$('[data-trilogy]',root).forEach(b=>b.addEventListener('click',()=>select(b.dataset.trilogy)));select('thought');
}

/* 05 — Institutional decision simulations. All scenarios are explicitly hypothetical. */
const dilemmas={
 powers:{number:'DILEMA 01 / INSTITUIÇÕES',title:'Uma decisão executiva sob contestação.',context:'O Executivo propõe uma medida urgente com impacto amplo. Parte do Legislativo questiona a competência utilizada, enquanto organizações civis pedem transparência e controle.',question:'Qual caminho institucional equilibra capacidade de decisão, controle e legitimidade?',options:[
  {title:'Submeter a medida a controle e revisão institucional',text:'Acionar os mecanismos constitucionais de fiscalização e preservar a possibilidade de revisão.',trade:'Fortalece previsibilidade e controle, mas pode reduzir velocidade decisória. A legitimidade depende de regras claras e independência dos órgãos envolvidos.'},
  {title:'Manter a decisão e restringir a contestação',text:'Priorizar rapidez e continuidade da ação executiva.',trade:'Pode acelerar a decisão imediata, mas amplia o risco de conflito institucional e de enfraquecimento dos controles democráticos.'},
  {title:'Negociar ajustes e tornar os fundamentos públicos',text:'Abrir processo de negociação institucional, publicar justificativas e submeter mudanças aos canais competentes.',trade:'Pode ampliar transparência e cooperação, embora exija tempo e concessões entre atores com interesses divergentes.'}
 ]},
 economy:{number:'DILEMA 02 / POLÍTICA ECONÔMICA',title:'Orçamento limitado, objetivos em disputa.',context:'Um governo enfrenta restrição fiscal, desaceleração econômica e demandas sociais. Diferentes grupos defendem prioridades incompatíveis no curto prazo.',question:'Como organizar uma decisão que explicite custos, beneficiários e riscos?',options:[
  {title:'Priorizar estabilidade fiscal e reavaliar despesas',text:'Reordenar compromissos, explicitar critérios e proteger a transparência orçamentária.',trade:'Pode reforçar previsibilidade e sustentabilidade fiscal, mas decisões distributivas exigem análise dos efeitos sobre serviços, renda e atividade.'},
  {title:'Direcionar recursos a investimento público focalizado',text:'Concentrar recursos em projetos com objetivos, prazos e indicadores públicos.',trade:'Pode apoiar capacidade produtiva e serviços, mas depende de seleção, execução, avaliação e espaço fiscal.'},
  {title:'Combinar medidas com avaliação e revisão periódica',text:'Definir prioridades, metas verificáveis e revisões públicas conforme os resultados observados.',trade:'Aumenta transparência e aprendizagem institucional, mas requer dados confiáveis, capacidade administrativa e mecanismos de correção.'}
 ]},
 legitimacy:{number:'DILEMA 03 / LEGITIMIDADE',title:'Confiança pública em uma instituição contestada.',context:'Uma decisão pública é contestada por diferentes grupos. Circulam versões conflitantes, e a instituição precisa responder sem comprometer o devido processo.',question:'Qual resposta protege a confiança pública e a integridade institucional?',options:[
  {title:'Publicar evidências, critérios e procedimentos',text:'Divulgar os fundamentos verificáveis da decisão e os canais formais de contestação.',trade:'Fortalece transparência e possibilidade de escrutínio, respeitando limites legais e proteção de dados.'},
  {title:'Criar uma instância independente de revisão',text:'Instituir auditoria ou revisão com mandato, método e prazos claramente definidos.',trade:'Pode aumentar credibilidade, desde que a independência seja real e a competência da instância esteja bem delimitada.'},
  {title:'Abrir diálogo público com regras de participação',text:'Ouvir grupos afetados e registrar divergências sem substituir os mecanismos formais de decisão.',trade:'Amplia inclusão e compreensão do conflito, mas não elimina a necessidade de evidências e decisões juridicamente fundamentadas.'}
 ]},
 diplomacy:{number:'DILEMA 04 / RELAÇÕES INTERNACIONAIS',title:'Interdependência econômica e tensão diplomática.',context:'Dois países enfrentam uma disputa comercial com impactos sobre cadeias produtivas. Empresas, trabalhadores e instituições multilaterais acompanham a negociação.',question:'Como equilibrar interesses nacionais, custos econômicos e cooperação internacional?',options:[
  {title:'Buscar negociação bilateral com calendário público',text:'Abrir negociação direta, definir temas, prazos e mecanismos de acompanhamento.',trade:'Pode reduzir incerteza e preservar canais diplomáticos, embora dependa de reciprocidade e capacidade de compromisso.'},
  {title:'Acionar mecanismos multilaterais',text:'Levar a controvérsia às instituições e regras internacionais pertinentes.',trade:'Pode reforçar previsibilidade baseada em regras, mas tende a exigir procedimentos mais longos e cooperação institucional.'},
  {title:'Adotar medidas unilaterais de pressão',text:'Utilizar instrumentos de política comercial para elevar o custo percebido da posição adversária.',trade:'Pode sinalizar firmeza, mas também elevar custos para consumidores e empresas e provocar retaliações.'}
 ]}
};
function initDilemmas(){
 const root=$('[data-av-experience="academy-simulations"]');if(!root)return;
 let active='powers';
 const title=$('#av-dilemma-title'),context=$('#av-dilemma-context'),number=$('#av-dilemma-number'),question=$('#av-dilemma-question'),options=$('#av-dilemma-options'),result=$('#av-dilemma-result'),reset=$('#av-dilemma-reset');
 function render(){const d=dilemmas[active];number.textContent=d.number;title.textContent=d.title;context.textContent=d.context;question.textContent=d.question;result.hidden=true;result.innerHTML='';options.innerHTML=d.options.map((o,i)=>'<button type="button" data-dilemma-choice="'+i+'"><small>ALTERNATIVA 0'+(i+1)+'</small><strong>'+esc(o.title)+'</strong><span>'+esc(o.text)+'</span></button>').join('');$$('[data-dilemma-choice]',options).forEach(b=>b.addEventListener('click',()=>{const chosen=d.options[+b.dataset.dilemmaChoice];$$('[data-dilemma-choice]',options).forEach(x=>{x.disabled=true;x.classList.toggle('is-selected',x===b)});result.hidden=false;result.innerHTML='<small>LEITURA DO TRADE-OFF · ALTERNATIVA '+(Number(b.dataset.dilemmaChoice)+1)+'</small><h4>'+esc(chosen.title)+'</h4><p>'+esc(chosen.trade)+'</p><span>REFLEXÃO: quais atores ganham capacidade de decisão, quem assume os custos e quais mecanismos de responsabilização permanecem disponíveis?</span>';}));}
 $$('[data-dilemma]',root).forEach(b=>b.addEventListener('click',()=>{active=b.dataset.dilemma;$$('[data-dilemma]',root).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));reset.addEventListener('click',render);render();
}

/* 06 — Author comparison without arbitrary scores */
const authors=[
 {id:'plato',name:'Platão',life:'c. 427–347 a.C.',work:'A República',question:'O que é justiça e como uma cidade deve ser ordenada?',state:'A cidade justa depende de uma ordem orientada pelo conhecimento e pela educação dos governantes.',freedom:'A liberdade individual não é tratada isoladamente; a harmonia da pólis e a formação da alma são centrais.',equality:'Propõe funções diferenciadas dentro de uma hierarquia política e educativa.',economy:'A organização material da cidade aparece subordinada à justiça e à divisão de funções.',institutions:'Educação, legislação e organização da cidade são decisivas; o desenho político depende da formação dos governantes.',source:'https://www.perseus.tufts.edu/hopper/'},
 {id:'aristotle',name:'Aristóteles',life:'384–322 a.C.',work:'Política',question:'Quais constituições favorecem a vida boa em comunidade?',state:'A pólis é uma comunidade política voltada à vida boa; os regimes são examinados por seus fins e práticas.',freedom:'Cidadania e participação variam conforme a constituição e o contexto histórico da pólis.',equality:'Distingue formas de igualdade e analisa conflitos entre grupos e concepções de justiça distributiva.',economy:'Discute propriedade, troca, administração doméstica e limites da aquisição de riqueza.',institutions:'Compara constituições e funções deliberativas, administrativas e judiciais.',source:'https://classics.mit.edu/Aristotle/politics.html'},
 {id:'machiavelli',name:'Maquiavel',life:'1469–1527',work:'O Príncipe; Discursos',question:'Como se funda, conserva e transforma uma ordem política?',state:'A estabilidade estatal depende de capacidade política, instituições, conflito e circunstâncias.',freedom:'A liberdade aparece em relação à autonomia política, às leis e aos conflitos da cidade.',equality:'O conflito entre grandes e povo pode produzir instituições que protegem a liberdade.',economy:'A análise econômica não é um sistema central; recursos, guerra e finanças importam à capacidade política.',institutions:'Leis, milícias, magistraturas e participação cívica estruturam a ordem republicana.',source:'https://www.gutenberg.org/ebooks/1232'},
 {id:'hobbes',name:'Thomas Hobbes',life:'1588–1679',work:'Leviatã',question:'Como evitar a insegurança e tornar possível uma autoridade comum?',state:'A soberania indivisa é apresentada como resposta à insegurança e à ausência de autoridade comum.',freedom:'A liberdade civil é definida em relação às leis e à ausência de impedimentos externos.',equality:'A vulnerabilidade humana compartilhada é um ponto de partida para o argumento contratual.',economy:'A segurança e a ordem política formam condições para trocas e atividade econômica.',institutions:'O pacto autoriza um soberano; a unidade da decisão política é central à solução hobbesiana.',source:'https://www.gutenberg.org/ebooks/3207'},
 {id:'locke',name:'John Locke',life:'1632–1704',work:'Segundo tratado sobre o governo',question:'Quais limites tornam o governo legítimo?',state:'O governo é fiduciário e limitado; sua autoridade deriva do consentimento e da proteção de direitos.',freedom:'Direitos naturais, liberdade individual e proteção contra poder arbitrário são centrais.',equality:'Os indivíduos são considerados livres e iguais em direitos naturais, com controvérsias históricas sobre a aplicação desse princípio.',economy:'Propriedade e trabalho ocupam lugar importante na teoria, com limites e problemas interpretativos.',institutions:'Separação de funções, consentimento e possibilidade de resistência ao governo fiduciário.',source:'https://www.gutenberg.org/ebooks/7370'},
 {id:'rousseau',name:'Jean-Jacques Rousseau',life:'1712–1778',work:'Do contrato social',question:'Como obedecer às leis sem renunciar à liberdade?',state:'A soberania reside no povo e a lei deve expressar a vontade geral.',freedom:'Liberdade civil e participação na autoria das leis são centrais à associação política.',equality:'A desigualdade social e suas bases materiais são objetos de crítica.',economy:'A propriedade e as relações sociais aparecem na análise das desigualdades e da dependência.',institutions:'A legislação, a soberania popular e a participação cívica estruturam a legitimidade.',source:'https://www.gutenberg.org/ebooks/46333'},
 {id:'smith',name:'Adam Smith',life:'1723–1790',work:'A riqueza das nações',question:'Como divisão do trabalho, mercados e instituições influenciam a riqueza?',state:'O Estado fornece defesa, justiça e obras públicas, além de outras responsabilidades discutidas por Smith.',freedom:'A liberdade econômica está ligada a mercados, regras e justiça, não à ausência absoluta de instituições.',equality:'A divisão do trabalho e os salários levantam questões sobre prosperidade e condições dos trabalhadores.',economy:'Mercados, produtividade, divisão do trabalho, preços e comércio são centrais.',institutions:'Justiça, educação e obras públicas integram a discussão institucional da economia política.',source:'https://www.econlib.org/library/Smith/smWN.html'},
 {id:'marx',name:'Karl Marx',life:'1818–1883',work:'O capital; Manifesto Comunista',question:'Como as relações de produção estruturam classes e poder?',state:'O Estado é analisado em relação a conflitos sociais e às formas históricas de produção.',freedom:'A emancipação exige examinar formas de exploração e dependência material.',equality:'A crítica da sociedade de classes e da apropriação do excedente é central.',economy:'Capital, trabalho assalariado, acumulação, valor e crise são objetos fundamentais.',institutions:'Instituições e formas políticas são relacionadas às condições materiais e aos conflitos históricos.',source:'https://www.marxists.org/archive/marx/works/1867-c1/'},
 {id:'weber',name:'Max Weber',life:'1864–1920',work:'Economia e sociedade; A política como vocação',question:'Como se organiza a dominação e por que a autoridade é obedecida?',state:'O Estado moderno reivindica o monopólio do uso legítimo da força em um território.',freedom:'A ação individual é analisada em relação a instituições, burocracias e formas de dominação.',equality:'A estratificação envolve classe, status e poder, não apenas renda.',economy:'A ação econômica é relacionada a instituições, racionalização e formas de dominação.',institutions:'Burocracia, legalidade e tipos de dominação são centrais para compreender a organização moderna.',source:'https://www.marxists.org/reference/subject/philosophy/works/ge/weber.htm'},
 {id:'arendt',name:'Hannah Arendt',life:'1906–1975',work:'A condição humana; As origens do totalitarismo',question:'Quais condições tornam possível a ação política e a vida plural?',state:'O Estado e o poder são examinados em relação à liberdade pública, à violência e à pluralidade.',freedom:'A liberdade aparece na ação e na participação em um espaço público plural.',equality:'A igualdade política é uma condição construída entre pessoas distintas no espaço público.',economy:'Distingue labor, obra e ação; investiga como necessidades e processos sociais podem ocupar a esfera pública.',institutions:'Espaços de aparecimento, conselhos e instituições públicas podem sustentar a ação coletiva.',source:'https://www.loc.gov/exhibits/archives/arendt.html'},
 {id:'dahl',name:'Robert Dahl',life:'1915–2014',work:'Poliarquia; Sobre a democracia',question:'Quais instituições tornam a competição e a participação democráticas possíveis?',state:'O Estado democrático deve assegurar competição política, inclusão e responsividade.',freedom:'Liberdades de expressão, associação e informação são condições institucionais da democracia.',equality:'A inclusão política e a igualdade de participação são critérios importantes.',economy:'A distribuição de recursos pode afetar a participação e a influência política.',institutions:'Eleições competitivas, fontes alternativas de informação e direitos de organização compõem as garantias da poliarquia.',source:'https://yalebooks.yale.edu/book/9780300204636/on-democracy/'},
 {id:'rawls',name:'John Rawls',life:'1921–2002',work:'Uma teoria da justiça',question:'Quais princípios seriam aceitos em condições justas de escolha?',state:'As instituições básicas devem organizar direitos, oportunidades e distribuição de forma justa.',freedom:'Liberdades básicas iguais possuem prioridade na estrutura de princípios de justiça.',equality:'A igualdade equitativa de oportunidades e o princípio da diferença orientam a discussão distributiva.',economy:'A estrutura básica da sociedade distribui direitos, oportunidades e vantagens econômicas.',institutions:'A justiça é aplicada à estrutura básica e a instituições que organizam cooperação social.',source:'https://www.hup.harvard.edu/books/9780674000780'},
 {id:'confucius',name:'Confúcio',life:'c. 551–479 a.C.',work:'Analectos',question:'Como o cultivo ético, os ritos e o exemplo dos governantes sustentam uma ordem política legítima?',state:'A ordem política depende do caráter do governante, da retidão e de relações sociais normativamente estruturadas.',freedom:'Não formula liberdade como direito individual moderno; enfatiza formação moral, conduta apropriada e harmonia relacional.',equality:'A educação e o aperfeiçoamento moral são centrais, embora a tradição histórica não corresponda a uma teoria moderna de igualdade social.',economy:'A administração deve favorecer condições de vida estáveis; sua obra não constitui uma teoria econômica sistemática.',institutions:'Ritos, educação, deveres relacionais e governo virtuoso estruturam a ordem; interpretações confucionistas variaram historicamente.',source:'https://plato.stanford.edu/entries/confucius/'},
 {id:'montesquieu',name:'Montesquieu',life:'1689–1755',work:'O espírito das leis',question:'Quais relações entre leis, costumes, formas de governo e distribuição do poder limitam o despotismo?',state:'Os regimes devem ser compreendidos em relação às condições sociais, históricas e institucionais de cada sociedade.',freedom:'A liberdade política depende de segurança jurídica e de limites efetivos ao exercício do poder.',equality:'Examina como leis, costumes e formas de governo variam; não propõe uma teoria única de igualdade social.',economy:'Comércio, clima, costumes e condições materiais participam de sua análise comparativa das sociedades.',institutions:'A separação e o equilíbrio entre poderes legislativo, executivo e judicial são fundamentais para conter abusos.',source:'https://plato.stanford.edu/entries/montesquieu/'},
 {id:'tocqueville',name:'Alexis de Tocqueville',life:'1805–1859',work:'A democracia na América; O Antigo Regime e a Revolução',question:'Como a igualdade de condições transforma instituições, costumes, associações e riscos democráticos?',state:'A centralização administrativa pode coexistir com a igualdade política e ameaçar a autonomia local.',freedom:'Liberdades locais, associações civis, imprensa e participação limitam o isolamento individual e o poder central.',equality:'A igualdade de condições é uma tendência social profunda, mas pode conviver com novas formas de dependência e conformismo.',economy:'Analisa mobilidade social, propriedade, trabalho e costumes econômicos no contexto das sociedades democráticas.',institutions:'Municípios, júris, associações e costumes cívicos funcionam como escolas práticas da liberdade.',source:'https://www.gutenberg.org/ebooks/815'},
 {id:'mill',name:'John Stuart Mill',life:'1806–1873',work:'Sobre a liberdade; Considerações sobre o governo representativo',question:'Quais limites ao poder social e estatal protegem a individualidade e a diversidade de modos de vida?',state:'O poder político e a pressão social precisam de limites; representação e participação devem favorecer responsabilização.',freedom:'A liberdade de pensamento, expressão e escolha individual é protegida pelo princípio do dano a terceiros.',equality:'Defende participação política ampliada e a emancipação das mulheres, com tensões e limites próprios de seu contexto histórico.',economy:'Combina economia política clássica com espaço para reformas, cooperativismo e crítica a formas de desigualdade.',institutions:'Governo representativo, debate público e instituições educacionais sustentam a formação da opinião e a participação.',source:'https://plato.stanford.edu/entries/mill/'},
 {id:'burke',name:'Edmund Burke',life:'1729–1797',work:'Reflexões sobre a Revolução na França',question:'Como reformar instituições preservando continuidade histórica, prudência e vínculos sociais?',state:'A autoridade legítima é condicionada por tradição, representação, obrigações e limites constitucionais.',freedom:'Liberdades concretas são preservadas por instituições herdadas e práticas constitucionais, não apenas por abstrações.',equality:'Critica projetos de nivelamento abstrato; admite diferenças históricas e sociais, tema de controvérsia em sua obra.',economy:'Defende propriedade e continuidade das relações sociais, mas suas posições precisam ser lidas em contexto histórico.',institutions:'Costumes, parlamento, associação política e reforma gradual têm prioridade sobre rupturas sem lastro institucional.',source:'https://plato.stanford.edu/entries/burke/'},
 {id:'ibn-khaldun',name:'Ibn Khaldun',life:'1332–1406',work:'Muqaddimah',question:'Como solidariedade de grupo, autoridade, tributação e ciclos dinásticos explicam a formação e a transformação dos Estados?',state:'A autoridade emerge de solidariedades coletivas e pode se transformar quando a dinastia se distancia das bases que a sustentam.',freedom:'Não formula liberdade política nos termos do liberalismo moderno; investiga coesão, autoridade, justiça e limites do poder.',equality:'A coesão de grupo e as hierarquias políticas são analisadas historicamente, sem equivaler a uma teoria igualitária moderna.',economy:'Trabalho, tributação, divisão das atividades, urbanização e prosperidade integram sua análise da vida social.',institutions:'Dinastias, administração, tributação e organização urbana são compreendidas como processos históricos interdependentes.',source:'https://www.britannica.com/biography/Ibn-Khaldun'},
 {id:'luxemburg',name:'Rosa Luxemburg',life:'1871–1919',work:'Reforma ou revolução; A acumulação do capital',question:'Como reformas, organização de massas, democracia e dinâmica do capitalismo se relacionam à transformação social?',state:'O Estado e a ordem política são analisados em relação às classes, à luta social e às instituições da democracia.',freedom:'A liberdade política exige pluralismo real e inclui o direito de discordar, inclusive dentro dos movimentos revolucionários.',equality:'A emancipação depende de transformar relações de classe e condições materiais, articulando democracia e participação.',economy:'Analisa acumulação, expansão capitalista, imperialismo e as relações entre economias capitalistas e não capitalistas.',institutions:'Partidos, sindicatos, ação de massas e instituições democráticas são debatidos sem reduzir política à direção de elites.',source:'https://www.marxists.org/archive/luxemburg/1900/reform-revolution/'},
 {id:'gramsci',name:'Antonio Gramsci',life:'1891–1937',work:'Cadernos do cárcere',question:'Como consentimento, hegemonia, sociedade civil e instituições estabilizam ou transformam relações de poder?',state:'O Estado é compreendido em articulação com a sociedade civil e com formas de direção intelectual e moral.',freedom:'A ação política depende de organização, consciência histórica e disputa sobre os sentidos do mundo social.',equality:'A transformação exige enfrentar relações de classe e construir alianças entre grupos sociais subalternizados.',economy:'Analisa relações entre estrutura econômica, forças sociais, cultura e organização política.',institutions:'Partidos, escola, imprensa, associações e intelectuais participam da formação e disputa da hegemonia.',source:'https://www.marxists.org/archive/gramsci/index.htm'}
];
function initAuthorCompare(){
 const root=$('[data-av-experience="author-comparison"]');if(!root)return;
 const a=$('#av-author-a'),b=$('#av-author-b'),lens=$('#av-author-lens'),out=$('#av-author-comparison');let mode='visual';
 [a,b].forEach(sel=>{sel.innerHTML=authors.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('')});a.value='hobbes';b.value='locke';
 const dimensions=[['state','Estado'],['freedom','Liberdade'],['equality','Igualdade'],['economy','Economia'],['institutions','Instituições']];
 function render(){const A=authors.find(x=>x.id===a.value),B=authors.find(x=>x.id===b.value);if(!A||!B)return;
  const visibleDimensions=lens.value==='all'?dimensions:dimensions.filter(([key])=>key===lens.value);
  if(mode==='visual'){out.innerHTML='<div class="av-author-pair"><article><span>'+esc(A.life)+'</span><h3>'+esc(A.name)+'</h3><small>'+esc(A.work)+'</small><p>'+esc(A.question)+'</p></article><div class="av-author-axis">'+visibleDimensions.map(([k,label])=>'<div><small>'+label+'</small><section><span>'+esc(A.name)+'</span><p>'+esc(A[k])+'</p><span>'+esc(B.name)+'</span><p>'+esc(B[k])+'</p></section></div>').join('')+'</div><article><span>'+esc(B.life)+'</span><h3>'+esc(B.name)+'</h3><small>'+esc(B.work)+'</small><p>'+esc(B.question)+'</p></article></div>';}
  else if(mode==='analytical'){out.innerHTML='<div class="av-author-analysis"><article><small>PONTO DE PARTIDA</small><h3>'+esc(A.name)+'</h3><p>'+esc(A.question)+'</p>'+visibleDimensions.map(([k,label])=>'<p><b>'+label+'</b><br>'+esc(A[k])+'</p>').join('')+'</article><div class="av-author-analysis-divider">EM<br>CONTRASTE</div><article><small>PONTO DE PARTIDA</small><h3>'+esc(B.name)+'</h3><p>'+esc(B.question)+'</p>'+visibleDimensions.map(([k,label])=>'<p><b>'+label+'</b><br>'+esc(B[k])+'</p>').join('')+'</article><p class="av-author-synthesis"><b>TENSÃO PARA INVESTIGAR</b> Quais pressupostos, problemas, conceitos e consequências institucionais diferenciam as duas abordagens? A comparação não elimina diferenças de época, gênero textual e contexto.</p></div>';}
  else {out.innerHTML='<div class="av-author-sources"><article><span>REFERÊNCIA PRINCIPAL</span><h3>'+esc(A.name)+'</h3><p>'+esc(A.work)+'</p><a href="'+esc(A.source)+'" target="_blank" rel="noopener">Consultar referência ↗</a><small>Consulte também os registros e materiais do autor na Biblioteca AVANTY.</small></article><article><span>REFERÊNCIA PRINCIPAL</span><h3>'+esc(B.name)+'</h3><p>'+esc(B.work)+'</p><a href="'+esc(B.source)+'" target="_blank" rel="noopener">Consultar referência ↗</a><small>Consulte também os registros e materiais do autor na Biblioteca AVANTY.</small></article></div>';}
 }
 [a,b,lens].forEach(x=>x.addEventListener('change',render));$$('[data-author-mode]').forEach(btn=>btn.addEventListener('click',()=>{mode=btn.dataset.authorMode;$$('[data-author-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));render()}));render();
}

/* 07 — Real economic series from the World Bank Indicators API */
const economies={BRA:'Brasil',USA:'Estados Unidos',CHN:'China',DEU:'Alemanha',IND:'Índia',JPN:'Japão',ARG:'Argentina',MEX:'México',CAN:'Canadá',GBR:'Reino Unido',FRA:'França',ZAF:'África do Sul',IDN:'Indonésia',KOR:'Coreia do Sul',AUS:'Austrália',TUR:'Turquia'};
const countryPalette={BRA:'#d2b18a',USA:'#a9b9c8',CHN:'#c47b7d',DEU:'#9cae9c',IND:'#c5a36a',JPN:'#b9a3c8'};
const indicators={
 'NY.GDP.MKTP.CD':{label:'PIB · US$ correntes',unit:'USD',scale:1e12,suffix:' tri US$',digits:2},
 'NY.GDP.MKTP.KD.ZG':{label:'Crescimento do PIB',unit:'%',scale:1,suffix:'%',digits:2},
 'FP.CPI.TOTL.ZG':{label:'Inflação ao consumidor',unit:'%',scale:1,suffix:'%',digits:2},
 'SL.UEM.TOTL.ZS':{label:'Desemprego total',unit:'%',scale:1,suffix:'%',digits:2},
 'NY.GDP.PCAP.CD':{label:'PIB per capita · US
function initSystems(){
 const root=$('[data-av-experience="systems-causality"]');if(!root)return;
 const svg=$('#av-system-graph'),select=$('#av-system-model'),detail=$('#av-system-detail'),reset=$('#av-system-reset'),shock=$('#av-system-shock'),trace=$('#av-system-trace'),scenario=$('#av-system-scenario-output'),newInput=$('#av-system-new-variable'),relationLabel=$('#av-system-relation-label'),relationSign=$('#av-system-relation-sign'),addButton=$('#av-system-add'),saveButton=$('#av-system-save'),saveStatus=$('#av-system-save-status');
 const storeKey='avanty.systems.custom.v1';
 let activeNode='institutions',visibleTypes=new Set(['mechanism','hypothesis','association']),highlight=[];
 const ns=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 function current(){return systemsData[select.value]||systemsData.institutions;}
 function loadCustom(model){
  const data=systemsData[model];if(!data)return;
  data.nodes=data.nodes.filter(n=>!String(n[0]).startsWith('custom-'));
  data.edges=data.edges.filter(e=>!String(e[0]).startsWith('custom-')&&!String(e[1]).startsWith('custom-'));
  try{
   const all=JSON.parse(localStorage.getItem(storeKey)||'{}'),saved=all[model]||{};
   (saved.nodes||[]).forEach(n=>{if(Array.isArray(n)&&n[0]&&String(n[0]).startsWith('custom-'))data.nodes.push(n)});
   (saved.edges||[]).forEach(e=>{if(Array.isArray(e)&&data.nodes.some(n=>n[0]===e[0])&&data.nodes.some(n=>n[0]===e[1]))data.edges.push(e)});
  }catch(e){}
 }
 function render(){
  const data=current();svg.replaceChildren();
  const defs=ns('defs'),marker=ns('marker',{id:'av-system-arrow',viewBox:'0 0 10 10',refX:'8',refY:'5',markerWidth:'5',markerHeight:'5',orient:'auto-start-reverse'});
  marker.append(ns('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:'#c3a37c'}));defs.append(marker);svg.append(defs);
  data.edges.forEach((e,i)=>{
   const a=data.nodes.find(n=>n[0]===e[0]),b=data.nodes.find(n=>n[0]===e[1]);if(!a||!b)return;
   const l=ns('line',{x1:a[2],y1:a[3],x2:b[2],y2:b[3],class:'av-system-edge '+e[2]+(highlight.includes(i)?' is-traced':'')+' '+(!visibleTypes.has(e[2])?' is-hidden':''),'data-system-edge':i,'marker-end':'url(#av-system-arrow)'});
   svg.append(l);const mx=(a[2]+b[2])/2,my=(a[3]+b[3])/2-9;const t=ns('text',{x:mx,y:my,class:'av-system-edge-label'});t.textContent=e[3];svg.append(t);
  });
  data.nodes.forEach(n=>{
   const g=ns('g',{class:'av-system-node'+(n[0]===activeNode?' is-active':''),'data-system-node':n[0],role:'button',tabindex:'0','aria-label':n[1]});
   g.append(ns('rect',{x:n[2]-67,y:n[3]-25,width:134,height:50,rx:2}));
   const t=ns('text',{x:n[2],y:n[3]+5,'text-anchor':'middle'});t.textContent=n[1];g.append(t);
   g.addEventListener('click',()=>selectNode(n[0]));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(n[0])}});
   svg.append(g);
  });
  selectNode(activeNode);
 }
 function selectNode(id){
  const data=current(),n=data.nodes.find(x=>x[0]===id)||data.nodes[0];activeNode=n[0];
  $$('[data-system-node]',svg).forEach(g=>g.classList.toggle('is-active',g.dataset.systemNode===activeNode));
  const rel=data.edges.filter(e=>e[0]===activeNode||e[1]===activeNode);
  detail.querySelector('small').textContent='VARIÁVEL · '+data.title.toUpperCase();detail.querySelector('h3').textContent=n[1];detail.querySelector('p').textContent=n[4];
  $('#av-system-links').innerHTML='<small>RELAÇÕES ASSOCIADAS</small>'+rel.map(e=>'<span>'+esc(e[3])+' <b>('+({mechanism:'mecanismo teórico',hypothesis:'hipótese',association:'associação'}[e[2]])+')</b></span>').join('');
 }
 function setLayer(){
  $$('[data-system-edge]',svg).forEach(l=>{const e=current().edges[+l.dataset.systemEdge];l.classList.toggle('is-hidden',!visibleTypes.has(e[2]));});
 }
 function saveCustom(){
  const data=current(),nodes=data.nodes.filter(n=>String(n[0]).startsWith('custom-')),edges=data.edges.filter(e=>String(e[0]).startsWith('custom-')||String(e[1]).startsWith('custom-'));
  try{const all=JSON.parse(localStorage.getItem(storeKey)||'{}');all[select.value]={nodes,edges};localStorage.setItem(storeKey,JSON.stringify(all));saveStatus.textContent='Configuração salva neste dispositivo.';}
  catch(e){saveStatus.textContent='Não foi possível salvar neste navegador.';}
 }
 addButton.addEventListener('click',()=>{
  const label=(newInput.value||'').trim().replace(/\s+/g,' ');
  if(label.length<2){saveStatus.textContent='Digite um nome com pelo menos dois caracteres.';newInput.focus();return;}
  const data=current(),existing=data.nodes.filter(n=>String(n[0]).startsWith('custom-'));
  if(existing.length>=5){saveStatus.textContent='Limite de cinco variáveis personalizadas neste mapa.';return;}
  const slots=[[450,255],[450,35],[850,255],[450,480],[50,245]];
  const pos=slots[existing.length],id='custom-'+Date.now().toString(36);
  const relation=(relationLabel.value||'relação proposta pelo pesquisador').trim().replace(/\s+/g,' ').slice(0,48);
  const sign=relationSign.value||'indeterminado';
  data.nodes.push([id,label,pos[0],pos[1],'Variável adicionada pelo visitante. A conexão e seu sinal são hipóteses de investigação, não causalidade demonstrada.']);
  data.edges.push([activeNode,id,'hypothesis',sign+': '+relation]);
  newInput.value='';relationLabel.value='';highlight=[];render();selectNode(id);saveStatus.textContent='Hipótese adicionada ('+sign+'). A relação permanece marcada como hipótese; salve para mantê-la neste dispositivo.';
 });
 saveButton.addEventListener('click',saveCustom);
 newInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addButton.click()}});
 select.addEventListener('change',()=>{
  loadCustom(select.value);activeNode=current().nodes[0][0];highlight=[];
  scenario.textContent='Modelo selecionado: '+current().title+'. Explore as variáveis e suas relações.';
  render();
 });
 $$('[data-system-layer]').forEach(b=>b.addEventListener('click',()=>{
  const type=b.dataset.systemLayer;if(visibleTypes.has(type))visibleTypes.delete(type);else visibleTypes.add(type);
  b.setAttribute('aria-pressed',String(visibleTypes.has(type)));setLayer();
 }));
 reset.addEventListener('click',()=>{
  visibleTypes=new Set(['mechanism','hypothesis','association']);$$('[data-system-layer]').forEach(b=>b.setAttribute('aria-pressed','true'));
  highlight=[];render();scenario.textContent='Mapa restaurado. Suas variáveis personalizadas permanecem disponíveis.';
 });
 trace.addEventListener('click',()=>{
  const key=shock.value,model=select.value;
  const sets={
   investment:model==='institutions'?['rules','investment','productivity','income']:model==='world'?['rules','trade','chains','distribution']:['law','accountability','participation','trust'],
   trust:model==='institutions'?['income','trust','capacity','institutions']:model==='world'?['distribution','states','rules']:['participation','trust','public','authority'],
   rules:model==='institutions'?['institutions','rules','investment','productivity']:model==='world'?['states','rules','trade','chains']:['authority','law','accountability','participation']
  };
  const ids=sets[key]||sets.investment,d=current();
  highlight=d.edges.map((e,i)=>ids.includes(e[0])&&ids.includes(e[1])?i:-1).filter(i=>i>=0);
  render();scenario.textContent='Caminho hipotético destacado: '+ids.map(id=>d.nodes.find(n=>n[0]===id)?.[1]).filter(Boolean).join(' → ')+'. O destaque organiza uma hipótese para investigação; não calcula efeitos nem comprova causalidade.';
 });
 loadCustom(select.value);render();
}

/* 09 — Editorial method flow */
const methodSteps=[
 {name:'Identificação do tema',desc:'Uma investigação começa com uma pergunta delimitada: qual problema merece atenção, por que ele importa e qual é o objeto que será observado?',checks:['Questão de investigação formulada.','Objeto e relevância identificados.','Escopo inicial registrado.']},
 {name:'Delimitação e contextualização',desc:'Definir período, território, atores, conceitos e condições históricas evita generalizações e comparações fora de contexto.',checks:['Recorte temporal e espacial declarado.','Atores e conceitos definidos.','Contexto e limites explicitados.']},
 {name:'Pesquisa documental',desc:'Consultar fontes primárias, obras, estudos acadêmicos, bases de dados e documentos institucionais relevantes ao problema.',checks:['Fontes primárias e secundárias identificadas.','Procedência e autoria registradas.','Dados e documentos organizados.']},
 {name:'Curadoria e verificação',desc:'Examinar autoria, proveniência, consistência, método, atualidade e possíveis limitações de cada fonte.',checks:['Credibilidade e procedência avaliadas.','Dados e citações conferidos.','Incertezas e lacunas registradas.']},
 {name:'Interpretação e comparação',desc:'Confrontar argumentos, interpretações e evidências, distinguindo descrição, inferência, hipótese e crítica.',checks:['Perspectivas concorrentes comparadas.','Evidência separada de interpretação.','Objeções relevantes consideradas.']},
 {name:'Construção editorial',desc:'Organizar a investigação em uma estrutura legível, com imagens, cronologias, diagramas, recursos visuais e referências contextualizadas.',checks:['Arquitetura do conteúdo definida.','Visualizações ligadas ao conteúdo.','Atribuições e referências preparadas.']},
 {name:'Revisão e publicação',desc:'Revisar clareza, coerência, acessibilidade, atribuição, links e integridade antes de disponibilizar o material.',checks:['Revisão editorial concluída.','Fontes e créditos verificados.','Publicação e links testados.']}
];
function initMethod(){
 const root=$('[data-av-experience="editorial-method"]');if(!root)return;
 const name=$('#av-method-name'),desc=$('#av-method-description'),count=$('#av-method-count'),checks=$('#av-method-checks'),progress=$('#av-method-progress');
 $$('[data-method-step]',root).forEach(btn=>btn.addEventListener('click',()=>{const i=+btn.dataset.methodStep,s=methodSteps[i];$$('[data-method-step]',root).forEach(b=>{b.setAttribute('aria-pressed',String(b===btn));b.classList.toggle('is-active',b===btn)});name.textContent=s.name;desc.textContent=s.desc;count.textContent='ETAPA '+String(i+1).padStart(2,'0')+' / 07';checks.innerHTML=s.checks.map(x=>'<li>'+esc(x)+'</li>').join('');progress.style.width=(i/6*100)+'%';}));
 $$('[data-method-step="0"]',root)[0]?.click();
}


/* 10 — Research desk tools for structured study and personal notes. */
function initStudyStudio(){
 const root=$('[data-av-experience="study-studio"]');if(!root)return;
 const one=s=>$(s,root),all=s=>Array.from(root.querySelectorAll(s));
 const tabs=all('[data-studio-tab]'),panels=all('[data-studio-panel]');
 const activate=(button,focus=false)=>{
  const activeId=button.dataset.studioTab;
  tabs.forEach(tab=>{const active=tab===button;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1});
  panels.forEach(panel=>{panel.hidden=panel.dataset.studioPanel!==activeId});
  if(focus)button.focus();
 };
 tabs.forEach((button,index)=>{
  button.addEventListener('click',()=>activate(button));
  button.addEventListener('keydown',event=>{
   let next=index;
   if(event.key==='ArrowRight')next=(index+1)%tabs.length;
   else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;
   else if(event.key==='Home')next=0;
   else if(event.key==='End')next=tabs.length-1;
   else return;
   event.preventDefault();
   activate(tabs[next],true);
  });
 });
 if(tabs[0])activate(tabs[0]);
 const data={
 liberalismo:{name:'Liberalismo',rows:['Direitos individuais, liberdade e limitação do poder.','Instituições constitucionais, garantias e limites jurídicos; correntes divergem sobre o alcance da ação estatal.','Liberdade como proteção de direitos e espaço para escolhas individuais.','Em geral, reconhece a propriedade privada; diverge sobre regulação e distribuição.','Pode subestimar desigualdades estruturais ou condições materiais de liberdade.','John Locke, John Stuart Mill; tradições liberais distintas.']},
 conservadorismo:{name:'Conservadorismo',rows:['Continuidade institucional, prudência e valor das tradições.','Preservação da ordem e reforma gradual; posições variam conforme o contexto.','Associada a deveres, costumes, instituições e limites à mudança abrupta.','Frequentemente vinculada à propriedade e à continuidade social, com variações.','Pode proteger hierarquias existentes ou resistir a reformas necessárias.','Edmund Burke, Michael Oakeshott; tradições conservadoras distintas.']},
 socialismo:{name:'Socialismo',rows:['Igualdade substantiva, cooperação e crítica a relações de exploração.','Varia entre reformas democráticas, planejamento público e transformação estrutural.','Depende também de condições materiais e relações sociais.','Questiona a concentração da propriedade produtiva; propõe formas diversas de propriedade social.','Pode concentrar poder quando instituições de controle e pluralismo são frágeis.','Karl Marx, Rosa Luxemburg; tradições socialistas distintas.']},
 republicanismo:{name:'Republicanismo',rows:['Bem comum, cidadania e liberdade como não dominação.','Leis públicas, controle do poder e participação cívica.','Ser livre é não estar sujeito à vontade arbitrária de outro.','Subordinada a regras públicas e ao interesse cívico, com diferentes leituras.','Pode exigir participação intensa e consenso difícil em sociedades plurais.','Cícero, Maquiavel, Philip Pettit; tradições republicanas distintas.']},
 anarquismo:{name:'Anarquismo',rows:['Autogestão, associação voluntária e crítica à dominação hierárquica.','Questiona ou rejeita o Estado coercitivo; propõe formas descentralizadas.','Liberdade como autonomia e ausência de coerção hierárquica.','Varia entre mutualismo, coletivismo, comunismo libertário e outras correntes.','Enfrenta questões de coordenação, escala, defesa e resolução de conflitos.','Pierre-Joseph Proudhon, Mikhail Bakunin, Piotr Kropotkin.']},
 social_democracia:{name:'Social-democracia',rows:['Combina democracia representativa, direitos sociais e redução das desigualdades.','Estado social, regulação econômica, serviços públicos e negociação coletiva; há variações históricas.','Liberdade requer direitos civis e condições sociais que tornem escolhas efetivas.','Economia de mercado regulada, tributação progressiva e proteção social.','Pode enfrentar limites fiscais, coalizões instáveis e tensão entre redistribuição e competitividade.','Eduard Bernstein, Gøsta Esping-Andersen; tradições social-democratas plurais.']},
 marxismo:{name:'Marxismo',rows:['Crítica da economia política, das relações de classe e das formas históricas de produção.','O Estado é analisado em relação às classes, às relações materiais e às lutas políticas.','Emancipação envolve superar relações de exploração e dominação material.','Analisa propriedade, trabalho assalariado, acumulação e apropriação do excedente.','Correntes divergem sobre estratégia, democracia, transição, Estado e agência política.','Karl Marx, Friedrich Engels, Rosa Luxemburg, Antonio Gramsci.']},
 feminismos:{name:'Feminismos',rows:['Crítica às hierarquias de gênero e às formas interseccionais de dominação.','Examina como leis, Estado, família, trabalho e políticas públicas reproduzem ou contestam desigualdades.','Liberdade envolve autonomia, integridade, voz e condições materiais de participação.','Analisa trabalho remunerado e não remunerado, divisão sexual do trabalho e distribuição de recursos.','Não há uma teoria única: correntes liberais, socialistas, radicais, negras, decoloniais e outras divergem.','Mary Wollstonecraft, Simone de Beauvoir, bell hooks, Angela Davis, Kimberlé Crenshaw.']},
 ecologia_politica:{name:'Ecologia política',rows:['Investiga a distribuição desigual de custos ambientais, recursos e poder decisório.','Combina regulação, governança multinível, justiça ambiental e disputas sobre bens comuns.','Liberdade e segurança são relacionadas à saúde, ao território e às condições ecológicas de vida.','Examina extrativismo, energia, propriedade, transição produtiva e distribuição de riscos ambientais.','Tensões entre crescimento, conservação, justiça distributiva e diferentes escalas de decisão.','Elinor Ostrom, Joan Martínez-Alier, Enrique Leff; abordagens diversas.']},
 democracia_crista:{name:'Democracia-cristã',rows:['Dignidade humana, solidariedade, subsidiariedade e pluralismo democrático.','Estado constitucional e proteção social, com competências distribuídas entre diferentes níveis e organizações.','Liberdade é relacionada à dignidade, à responsabilidade e à participação em comunidades.','Economia social de mercado em algumas tradições; posições variam por país e período.','Pode haver tensões entre princípios religiosos, pluralismo, secularismo e escolhas distributivas.','Jacques Maritain, Luigi Sturzo; tradições político-democráticas cristãs.']}
 };
 const dims=['Ênfase central','Papel do Estado','Concepção de liberdade','Propriedade e economia','Crítica recorrente','Referências de entrada'];
 const a=one('#av-studio-ideology-a'),b=one('#av-studio-ideology-b'),out=one('#av-studio-comparison');
 function compare(){const A=data[a.value],B=data[b.value];out.replaceChildren();const table=document.createElement('table');table.className='av-studio-table';const head=document.createElement('thead'),hr=document.createElement('tr');[ 'Dimensão',A.name,B.name ].forEach(v=>{const th=document.createElement('th');th.textContent=v;hr.append(th)});head.append(hr);table.append(head);const body=document.createElement('tbody');dims.forEach((d,i)=>{const tr=document.createElement('tr');[d,A.rows[i],B.rows[i]].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});body.append(tr)});table.append(body);out.append(table)}
 a.addEventListener('change',compare);b.addEventListener('change',compare);compare();
 const topic=one('#av-studio-topic'),scope=one('#av-studio-scope'),op=one('#av-studio-operation'),unit=one('#av-studio-unit'),design=one('#av-studio-design'),evidenceType=one('#av-studio-evidence-type'),qout=one('#av-studio-question-output');
 function question(){
  const t=topic.value.trim(),s=scope.value.trim();
  if(!t){qout.textContent='Preencha um tema para construir uma pergunta de pesquisa.';return;}
  const lead={describe:'Como se caracteriza ',explain:'Quais mecanismos e condições ajudam a explicar ',compare:'Em que convergem e divergem ',interpret:'Que sentidos, disputas e enquadramentos estruturam ',evaluate:'Em que medida as evidências permitem avaliar ',trace:'Por quais etapas e mecanismos se desenvolve '};
  const subject=unit.options[unit.selectedIndex]?.textContent||'Unidade ainda não definida';
  const strategy=design.options[design.selectedIndex]?.textContent||'Estratégia ainda não definida';
  const evidence=evidenceType.options[evidenceType.selectedIndex]?.textContent||'Evidência ainda não definida';
  qout.textContent=lead[op.value]+t+(s?' no recorte '+s:'')+'? Unidade de análise: '+subject+'. Estratégia: '+strategy+'. Evidência prioritária: '+evidence+'.';
 }
 [topic,scope,op,unit,design,evidenceType].forEach(x=>x.addEventListener('input',question));
 [op,unit,design,evidenceType].forEach(x=>x.addEventListener('change',question));
 const storageKey='avanty-research-notes-v1',status=one('#av-note-status'),list=one('#av-note-list'),noteTitle=one('#av-note-title'),noteBody=one('#av-note-body');let notes=[];
 try{const v=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(v))notes=v.filter(n=>n&&typeof n.title==='string'&&typeof n.body==='string').slice(0,100)}catch(e){}
 function persist(){try{localStorage.setItem(storageKey,JSON.stringify(notes));status.textContent=notes.length+' nota(s) armazenada(s) neste navegador.'}catch(e){status.textContent='Armazenamento local indisponível ou cheio.'}}
 function renderNotes(){list.replaceChildren();if(!notes.length){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='Seu caderno ainda está vazio.';list.append(p);return}notes.forEach((n,i)=>{const art=document.createElement('article');art.className='av-studio-note';const h=document.createElement('h4');h.textContent=n.title;const p=document.createElement('p');p.textContent=n.body;const sm=document.createElement('small');sm.textContent=n.date||'Nota local';const del=document.createElement('button');del.type='button';del.className='av-studio-delete';del.textContent='Excluir';del.setAttribute('aria-label','Excluir nota '+n.title);del.addEventListener('click',()=>{notes.splice(i,1);persist();renderNotes()});art.append(h,p,sm,del);list.append(art)})}
 function makeLocalId(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)}
 function addNote(title,body){const v=String(body||'').trim();if(!v){status.textContent='Não há conteúdo para salvar.';return}notes.unshift({id:makeLocalId('note'),title:String(title||'Nota de pesquisa').slice(0,100),body:v.slice(0,12000),date:new Date().toLocaleString('pt-BR')});notes=notes.slice(0,100);persist();renderNotes();status.textContent='Nota salva localmente.'}
 let migratedNoteIds=false;notes.forEach(n=>{if(!n.id){n.id=makeLocalId('note');migratedNoteIds=true}});if(migratedNoteIds)persist();
 one('#av-studio-save-question').addEventListener('click',()=>{if(!topic.value.trim()){topic.focus();return}addNote('Pergunta de pesquisa',qout.textContent)});
 const refOut=one('#av-ref-output'),refType=one('#av-ref-type');
 const refIds=['surname','name','title','edition','city','publisher','year','editor','container','volume','number','pages','period','degree','institution','doi','url','accessdate'];
 const refValue=id=>one('#av-ref-'+id).value.trim();
 function setReferenceFields(){const type=refType.value;all('[data-ref-field]').forEach(label=>{label.hidden=!label.dataset.refField.split(/\s+/).includes(type);});refOut.textContent='Preencha os elementos essenciais do tipo de documento selecionado.';}
 function reference(){
  const v=Object.fromEntries(refIds.map(id=>[id,refValue(id)])),author=v.surname?(v.surname.toLocaleUpperCase('pt-BR')+(v.name?', '+v.name:'')):'',year=v.year;
  const required={book:['surname','title','city','publisher','year'],chapter:['surname','title','editor','container','city','publisher','year'],article:['surname','title','container','year'],thesis:['surname','title','year','degree','institution','city'],online:['title','url','accessdate'],report:['institution','title','city','publisher','year']}[refType.value]||[];
  const missing=required.filter(id=>!v[id]);if(refType.value==='online'&&!author&&!v.institution)missing.unshift('autor ou instituição');
  if(missing.length){refOut.textContent='Faltam elementos essenciais: '+missing.join(', ')+'.';return '';}
  if(refType.value==='online'&&!/^https?:\/\//i.test(v.url)){refOut.textContent='Informe um endereço eletrônico válido iniciado por http:// ou https://.';return '';}
  const edition=v.edition?(v.edition.replace(/\.?$/,'')+'. ed. '):'';let result='';
  if(refType.value==='book')result=author+'. '+v.title+'. '+edition+v.city+': '+v.publisher+', '+year+'.';
  if(refType.value==='chapter')result=author+'. '+v.title+'. In: '+v.editor+' (org.). '+v.container+'. '+v.city+': '+v.publisher+', '+year+'.'+(v.pages?' p. '+v.pages+'.':'');
  if(refType.value==='article')result=author+'. '+v.title+'. '+v.container+(v.city?', '+v.city:'')+(v.volume?', v. '+v.volume:'')+(v.number?', n. '+v.number:'')+(v.pages?', p. '+v.pages:'')+(v.period?', '+v.period:'')+', '+year+'.'+(v.doi?' DOI: '+v.doi+'.':'');
  if(refType.value==='thesis')result=author+'. '+v.title+'. '+year+'. '+v.degree+' – '+v.institution+', '+v.city+', '+year+'.';
  if(refType.value==='online'){const responsibility=author||v.institution.toLocaleUpperCase('pt-BR');result=responsibility+'. '+v.title+'.'+(v.container?' '+v.container+',':'')+(year?' '+year+'.':'')+' Disponível em: '+v.url+'. Acesso em: '+v.accessdate+'.'+(v.doi?' DOI: '+v.doi+'.':'');}
  if(refType.value==='report')result=v.institution.toLocaleUpperCase('pt-BR')+'. '+v.title+'. '+v.city+': '+v.publisher+', '+year+'.';
  return result.replace(/\s+/g,' ').trim();
 }
 function renderReference(){const value=reference();if(value)refOut.textContent=value;}
 refType.addEventListener('change',setReferenceFields);refIds.forEach(id=>one('#av-ref-'+id).addEventListener('input',renderReference));setReferenceFields();
 one('#av-ref-copy').addEventListener('click',async()=>{const value=reference();if(!value)return;refOut.textContent=value;try{await navigator.clipboard.writeText(value);refOut.textContent='Referência copiada: '+value;}catch(error){refOut.textContent=value+' — selecione para copiar.';}});
 one('#av-ref-save').addEventListener('click',()=>{const value=reference();if(value)addNote('Referência bibliográfica',value);});
 one('#av-note-save').addEventListener('click',()=>{if(!noteBody.value.trim()){noteBody.focus();status.textContent='Escreva uma anotação antes de salvar.';return}addNote(noteTitle.value.trim()||'Nota de pesquisa',noteBody.value);noteTitle.value='';noteBody.value=''});
 one('#av-note-export').addEventListener('click',()=>{if(!notes.length){status.textContent='Não há notas para exportar.';return}const content=notes.map(n=>n.title+'\n'+(n.date||'')+'\n\n'+n.body).join('\n\n------------------------\n\n');const blob=new Blob(['\uFEFF'+content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='avanty-caderno-de-pesquisa.txt';document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url)});
 one('#av-note-clear').addEventListener('click',()=>{if(!notes.length||!confirm('Apagar todas as notas salvas neste navegador?'))return;notes=[];persist();renderNotes()});persist();renderNotes();

 const exportMarkdown=(filename,content)=>{
  const blob=new Blob(['\uFEFF'+content],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
 };
 const briefFields=[
  ['Pergunta central','#av-brief-question'],['Contexto e recorte','#av-brief-context'],
  ['Principais achados','#av-brief-findings'],['Evidências e fontes','#av-brief-evidence'],
  ['Limites e incertezas','#av-brief-limits'],['Implicações e próximos passos','#av-brief-next']
 ];
 function buildBrief(){
  const title=one('#av-brief-title').value.trim()||'Briefing estratégico';
  const question=one('#av-brief-question').value.trim();
  if(!question){one('#av-brief-preview').textContent='Registre a pergunta central antes de gerar o briefing.';one('#av-brief-question').focus();return '';}
  const parts=['# '+title,'','> Documento de trabalho estruturado a partir das informações registradas pelo pesquisador.',''];
  briefFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Nota metodológica:** a estrutura organiza registros do usuário; não substitui verificação documental, análise de fontes ou revisão crítica.');
  const result=parts.join('\n');one('#av-brief-preview').textContent=result;return result;
 }
 one('#av-brief-generate').addEventListener('click',buildBrief);
 one('#av-brief-save').addEventListener('click',()=>{const result=buildBrief();if(result)addNote('Briefing estratégico — '+(one('#av-brief-title').value.trim()||'sem título'),result)});
 one('#av-brief-export').addEventListener('click',()=>{const result=buildBrief();if(result)exportMarkdown('avanty-briefing-estrategico.md',result)});
 const hypothesisFields=[
  ['Hipótese ou proposição','#av-hypothesis-claim'],['Fator explicativo','#av-hypothesis-cause'],
  ['Resultado a compreender','#av-hypothesis-outcome'],['Mecanismo proposto','#av-hypothesis-mechanism'],
  ['Explicação alternativa','#av-hypothesis-alternative'],['Indicadores e evidências','#av-hypothesis-evidence'],
  ['Limitações e riscos de inferência','#av-hypothesis-limits']
 ];
 function buildHypothesis(){
  const claim=one('#av-hypothesis-claim').value.trim();
  if(!claim){one('#av-hypothesis-preview').textContent='Escreva a proposição que deseja examinar.';one('#av-hypothesis-claim').focus();return '';}
  const parts=['# Matriz de hipótese','','> Proposição provisória para investigação. Não constitui conclusão empírica.',''];
  hypothesisFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Cautela inferencial:** associação estatística, sequência temporal ou plausibilidade teórica, isoladamente, não demonstram causalidade.');
  const result=parts.join('\n');one('#av-hypothesis-preview').textContent=result;return result;
 }
 one('#av-hypothesis-generate').addEventListener('click',buildHypothesis);
 one('#av-hypothesis-save').addEventListener('click',()=>{const result=buildHypothesis();if(result)addNote('Matriz de hipótese',result)});
 one('#av-hypothesis-export').addEventListener('click',()=>{const result=buildHypothesis();if(result)exportMarkdown('avanty-matriz-de-hipotese.md',result)});
 const collectionKey='avanty-research-collections-v1';let collections=[],activeCollectionId='';
 try{const stored=JSON.parse(localStorage.getItem(collectionKey)||'[]');if(Array.isArray(stored))collections=stored.filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.noteIds)).slice(0,100);}catch(e){}
 function saveCollections(){try{localStorage.setItem(collectionKey,JSON.stringify(collections));return true}catch(e){one('#av-collection-status').textContent='Não foi possível salvar coleções neste navegador.';return false}}
 function renderCollections(){
  const collectionSelect=one('#av-collection-select'),noteSelect=one('#av-collection-note-select'),list=one('#av-collection-list');
  const previous=activeCollectionId||collectionSelect.value;
  collectionSelect.replaceChildren();
  const empty=document.createElement('option');empty.value='';empty.textContent=collections.length?'Selecione uma coleção':'Nenhuma coleção criada';collectionSelect.append(empty);
  collections.forEach(c=>{const option=document.createElement('option');option.value=c.id;option.textContent=c.name;collectionSelect.append(option)});
  activeCollectionId=collections.some(c=>c.id===previous)?previous:(collections[0]?.id||'');
  collectionSelect.value=activeCollectionId;
  const active=collections.find(c=>c.id===activeCollectionId);
  noteSelect.replaceChildren();
  const available=active?notes.filter(n=>!active.noteIds.includes(n.id)):[];
  const notePlaceholder=document.createElement('option');notePlaceholder.value='';notePlaceholder.textContent=available.length?'Selecione uma nota':'Sem notas disponíveis para adicionar';noteSelect.append(notePlaceholder);
  available.forEach(n=>{const option=document.createElement('option');option.value=n.id;option.textContent=n.title;noteSelect.append(option)});
  list.replaceChildren();
  if(!active){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='As coleções ajudam a reunir notas por tema, projeto ou percurso de leitura.';list.append(p);}
  else{
   const linked=active.noteIds.map(id=>notes.find(n=>n.id===id)).filter(Boolean);
   if(!linked.length){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='Esta coleção ainda não contém notas.';list.append(p);}
   linked.forEach(note=>{
    const article=document.createElement('article');article.className='av-studio-collection-item';
    const heading=document.createElement('strong');heading.textContent=note.title;
    const preview=document.createElement('p');preview.textContent=note.body.slice(0,260)+(note.body.length>260?'…':'');
    const remove=document.createElement('button');remove.type='button';remove.className='av-studio-delete';remove.textContent='Remover da coleção';remove.addEventListener('click',()=>{active.noteIds=active.noteIds.filter(id=>id!==note.id);saveCollections();renderCollections()});
    article.append(heading,preview,remove);list.append(article);
   });
  }
  one('#av-collection-add-note').disabled=!active||!available.length;
  one('#av-collection-export').disabled=!active;
  one('#av-collection-delete').disabled=!active;
 }
 one('#av-collection-create').addEventListener('click',()=>{
  const field=one('#av-collection-name'),name=field.value.trim();
  if(name.length<2){one('#av-collection-status').textContent='Informe um nome com pelo menos dois caracteres.';field.focus();return;}
  if(collections.length>=100){one('#av-collection-status').textContent='Limite local de 100 coleções atingido.';return;}
  const item={id:makeLocalId('collection'),name:name.slice(0,80),created:new Date().toLocaleString('pt-BR'),noteIds:[]};
  collections.unshift(item);activeCollectionId=item.id;
  if(saveCollections()){field.value='';one('#av-collection-status').textContent='Coleção criada neste navegador.';renderCollections();}
 });
 one('#av-collection-select').addEventListener('change',()=>{activeCollectionId=one('#av-collection-select').value;renderCollections()});
 one('#av-collection-add-note').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value),noteId=one('#av-collection-note-select').value;
  if(!active||!noteId){one('#av-collection-status').textContent='Selecione uma coleção e uma nota.';return;}
  if(!notes.some(n=>n.id===noteId)){one('#av-collection-status').textContent='A nota selecionada não está mais disponível.';return;}
  if(!active.noteIds.includes(noteId))active.noteIds.push(noteId);
  if(saveCollections()){one('#av-collection-status').textContent='Nota adicionada à coleção.';renderCollections();}
 });
 one('#av-collection-delete').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value);
  if(!active||!confirm('Excluir a coleção “'+active.name+'”? As notas originais não serão apagadas.'))return;
  collections=collections.filter(c=>c.id!==active.id);activeCollectionId=collections[0]?.id||'';
  if(saveCollections()){one('#av-collection-status').textContent='Coleção excluída. As notas originais foram preservadas.';renderCollections();}
 });
 one('#av-collection-export').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value);if(!active)return;
  const linked=active.noteIds.map(id=>notes.find(n=>n.id===id)).filter(Boolean);
  const content=['# '+active.name,'','Coleção local AVANTY · '+(active.created||''),'',...linked.flatMap(n=>['## '+n.title,'',n.body,'','---',''])].join('\n');
  exportMarkdown('avanty-colecao-'+active.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.md',content);
  one('#av-collection-status').textContent=linked.length+' nota(s) incluídas na exportação.';
 });
 renderCollections();


 const reportFields=[
  ['Síntese executiva','#av-report-summary'],['Questão e objetivos','#av-report-question'],
  ['Método e fontes','#av-report-method'],['Evidências e resultados','#av-report-evidence'],
  ['Análise e interpretação','#av-report-analysis'],['Conclusões e implicações','#av-report-conclusion'],
  ['Limitações e questões em aberto','#av-report-limits'],['Referências e documentos','#av-report-references']
 ];
 function buildAnalyticalReport(){
  const title=one('#av-report-title').value.trim()||'Relatório analítico';
  const question=one('#av-report-question').value.trim();
  if(!question){one('#av-report-preview').textContent='Registre a questão central e os objetivos antes de construir o relatório.';one('#av-report-question').focus();return '';}
  const parts=['# '+title,'','> Relatório estruturado a partir dos registros do pesquisador. Não representa validação independente das fontes ou dos resultados.','', '**Data de elaboração:** '+new Date().toLocaleDateString('pt-BR'),''];
  reportFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Nota de integridade:** afirmações, dados e referências devem ser conferidos com as fontes originais. A estrutura não substitui revisão metodológica nem verificação documental.');
  const result=parts.join('\n');one('#av-report-preview').textContent=result;return result;
 }
 one('#av-report-generate').addEventListener('click',buildAnalyticalReport);
 one('#av-report-save').addEventListener('click',()=>{const result=buildAnalyticalReport();if(result)addNote('Relatório analítico — '+(one('#av-report-title').value.trim()||'sem título'),result)});
 one('#av-report-export').addEventListener('click',()=>{const result=buildAnalyticalReport();if(result)exportMarkdown('avanty-relatorio-analitico.md',result)});

 // Comparative country profiles use the same four World Bank indicators as the Observatory.
 const profileRoot=one('[data-studio-panel="country-profile"]');
 const profileRun=one('#av-country-profile-run'),profileStatus=one('#av-country-profile-status');
 const profileStart=one('#av-country-profile-start'),profileEnd=one('#av-country-profile-end'),profileResult=one('#av-country-profile-results');
 const profileExport=one('#av-country-profile-export'),profileUpdated=one('#av-country-profile-updated');
 const profileCountries=all('#av-country-profile-countries input[type="checkbox"]'),profileIndicators=all('#av-country-profile-indicators input[type="checkbox"]');
 const profileMaxYear=new Date().getUTCFullYear();let profileSequence=0,latestProfile=null;
 profileStart.max=String(profileMaxYear);profileEnd.max=String(profileMaxYear);if(Number(profileStart.value)>profileMaxYear)profileStart.value=String(profileMaxYear);profileEnd.value=String(profileMaxYear);
 const formatProfileValue=(value,meta)=>meta.unit==='USD'
  ?(Number(value)/meta.scale).toLocaleString('pt-BR',{maximumFractionDigits:meta.digits})+meta.suffix
  :Number(value).toLocaleString('pt-BR',{maximumFractionDigits:meta.digits})+meta.suffix;
 function invalidateProfile(){
  profileSequence++;latestProfile=null;profileExport.disabled=true;profileRun.disabled=false;
  if(!profileRun.disabled)profileStatus.textContent='Filtros alterados. Consulte novamente para atualizar o perfil.';
 }
 async function loadCountryProfile(){
  const sequence=++profileSequence,codes=profileCountries.filter(input=>input.checked).map(input=>input.value);
  const startYear=Number(profileStart.value),endYear=Number(profileEnd.value);
  if(!codes.length){profileStatus.textContent='Selecione pelo menos uma economia.';return;}
  if(!Number.isInteger(startYear)||!Number.isInteger(endYear)||startYear<1960||endYear>profileMaxYear||startYear>endYear){profileStatus.textContent='Informe um intervalo válido entre 1960 e '+profileMaxYear+', com o ano inicial anterior ao final.';return;}
  latestProfile=null;profileExport.disabled=true;profileRun.disabled=true;
  profileStatus.textContent='Consultando as séries oficiais do Banco Mundial…';profileResult.replaceChildren();
  const selected=Object.entries(indicators).filter(([code])=>profileIndicators.some(input=>input.checked&&input.value===code));
  if(!selected.length){profileStatus.textContent='Selecione pelo menos um indicador para consultar.';profileRun.disabled=false;return;}
  const settled=await Promise.allSettled(selected.map(async([indicatorCode,meta])=>{
   const url='https://api.worldbank.org/v2/country/'+codes.join(';')+'/indicator/'+encodeURIComponent(indicatorCode)+'?format=json&date='+startYear+':'+endYear+'&per_page=1000';
   const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});
   if(!response.ok)throw new Error(meta.label+' · HTTP '+response.status);
   const payload=await response.json();
   if(!Array.isArray(payload)||!Array.isArray(payload[1]))throw new Error(meta.label+' · formato de resposta inválido');
   const metadata=payload[0]||{};
   const rows=payload[1].filter(row=>row.value!==null&&Number.isFinite(Number(row.value)));
   const countryData=codes.map(code=>{
    const series=rows.filter(row=>row.countryiso3code===code)
     .map(row=>({year:Number(row.date),value:Number(row.value)}))
     .sort((a,b)=>b.year-a.year);
    return {code,name:(economies[code]||code),series,latest:series[0]||null};
   });
   return {indicatorCode,meta,metadata,countryData,rows};
  }));
  if(sequence!==profileSequence)return;
  const successes=settled.filter(item=>item.status==='fulfilled').map(item=>item.value);
  const failures=settled.filter(item=>item.status==='rejected').map(item=>item.reason?.message||'Falha ao consultar um indicador');
  const records=[];
  successes.forEach(result=>{
   result.countryData.forEach(country=>{
    country.series.forEach(point=>records.push({
     country:country.name,code:country.code,indicator:result.meta.label,
     indicatorCode:result.indicatorCode,year:point.year,value:point.value,
     unit:result.meta.unit,source:'Banco Mundial · World Development Indicators',
     lastUpdated:result.metadata.lastupdated||''
    }));
   });
   const card=document.createElement('article');card.className='av-country-profile-metric';
   const heading=document.createElement('h4');heading.textContent=result.meta.label;card.append(heading);
   const table=document.createElement('table');table.className='av-studio-table';
   const thead=document.createElement('thead'),headRow=document.createElement('tr');
   ['Economia','Ano mais recente','Valor'].forEach(label=>{const th=document.createElement('th');th.textContent=label;headRow.append(th)});
   thead.append(headRow);table.append(thead);
   const tbody=document.createElement('tbody');
   result.countryData.forEach(country=>{
    const row=document.createElement('tr');
    const name=document.createElement('td');name.textContent=country.name;
    const year=document.createElement('td');year.textContent=country.latest?String(country.latest.year):'Sem observação';
    const value=document.createElement('td');value.textContent=country.latest?formatProfileValue(country.latest.value,result.meta):'—';
    row.append(name,year,value);tbody.append(row);
   });
   table.append(tbody);card.append(table);
   if(result.metadata.lastupdated){const note=document.createElement('small');note.className='av-country-profile-source';note.textContent='Atualização informada pela fonte: '+result.metadata.lastupdated;card.append(note);}
   profileResult.append(card);
  });
  if(!successes.length){
   profileStatus.textContent='Não foi possível carregar os indicadores. Verifique a conexão e tente novamente.';
   profileRun.disabled=false;return;
  }
  latestProfile={records,successCount:successes.length,failed:failures};
  profileExport.disabled=!records.length;
  profileStatus.textContent=successes.length+'/'+selected.length+' indicadores consultados · '+records.length+' observações oficiais no intervalo '+startYear+'–'+endYear+'.';
  const dates=[...new Set(successes.map(x=>x.metadata.lastupdated).filter(Boolean))];
  profileUpdated.textContent=dates.length?'Atualização informada pela fonte: '+dates.join(' · '):'A fonte não informou a data de atualização.';
  if(failures.length){const note=document.createElement('p');note.className='av-studio-note-status';note.textContent='Indicadores indisponíveis nesta consulta: '+failures.join(' | ');profileResult.append(note);}
  profileRun.disabled=false;
 }
 profileRun.addEventListener('click',loadCountryProfile);
 [...profileCountries,...profileIndicators,profileStart,profileEnd].forEach(control=>control.addEventListener('change',invalidateProfile));
 profileExport.addEventListener('click',()=>{
  if(!latestProfile||!latestProfile.records.length){profileStatus.textContent='Consulte uma série antes de exportar.';return;}
  const rows=[['Economia','Código ISO3','Indicador','Código do indicador','Ano','Valor original','Unidade','Fonte','Última atualização da base']];
  latestProfile.records.forEach(row=>rows.push([row.country,row.code,row.indicator,row.indicatorCode,row.year,row.value,row.unit,row.source,row.lastUpdated]));
  const csv=rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='avanty-perfis-comparativos-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  profileStatus.textContent='Ficha exportada com '+latestProfile.records.length+' observações oficiais.';
 });

 const clock=one('#av-focus-clock'),focusStatus=one('#av-focus-status'),toggle=one('#av-focus-toggle'),reset=one('#av-focus-reset'),presets=all('[data-focus-minutes]');let duration=1500,remaining=duration,interval=0,deadline=0;
 const format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');function draw(){clock.textContent=format(remaining)}
 function stop(label){if(interval)clearInterval(interval);interval=0;toggle.textContent=remaining===0?'Concluído':'Continuar sessão';if(label)focusStatus.textContent=label}
 function tick(){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));draw();if(!remaining)stop('Sessão concluída. Faça uma pausa antes do próximo ciclo.')}
 toggle.addEventListener('click',()=>{if(interval){stop('Sessão pausada.');return}if(!remaining)remaining=duration;deadline=Date.now()+remaining*1000;toggle.textContent='Pausar';focusStatus.textContent='Concentração em andamento';interval=setInterval(tick,250)});
 reset.addEventListener('click',()=>{stop('Pronto para começar');remaining=duration;toggle.textContent='Iniciar sessão';draw()});
 presets.forEach(btn=>btn.addEventListener('click',()=>{if(interval)clearInterval(interval);interval=0;duration=Number(btn.dataset.focusMinutes)*60;remaining=duration;toggle.textContent='Iniciar sessão';focusStatus.textContent='Duração ajustada';presets.forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));draw()}));draw();
}


async function initPoliticalArchive(){
 const root=document.querySelector('[data-av-experience="political-archive"]');
 if(!root)return;
 let catalog=null, creditManifest=null;
 const results=root.querySelector('#av-political-results');
 const search=root.querySelector('#av-political-search');
 const kind=root.querySelector('#av-political-kind');
 const summary=root.querySelector('#av-political-summary');
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const safeUrl=value=>{const s=String(value||'').trim();return /^https:\/\/[^\s"'<>]+$/i.test(s)?s:'';};
 const normalizeImages=manifest=>{
  if(Array.isArray(manifest))return manifest;
  if(Array.isArray(manifest?.images))return manifest.images;
  if(Array.isArray(manifest?.items))return manifest.items;
  if(manifest?.images&&typeof manifest.images==='object')return Object.entries(manifest.images).map(([id,v])=>({id,...v}));
  return [];
 };
 const imageCard=item=>{
  if(!item.imageId||!creditManifest)return '';
  const record=creditManifest.find(x=>x.id===item.imageId||x.key===item.imageId||x.imageId===item.imageId);
  if(!record)return '';
  const src=safeUrl(record.url||record.src||record.originalUrl||record.thumbnailUrl);
  const license=safeUrl(record.licenseUrl||record.license_url||record.license?.url);
  const creator=record.creator||record.author||record.credit||record.attribution||'Crédito não informado';
  const licenseName=record.licenseName||record.license?.name||record.license||'Licença conforme manifesto';
  if(!src||!license)return '';
  return '<figure class="av-political-image"><img loading="lazy" src="'+esc(src)+'" alt="'+esc(item.title||item.name||'Imagem de referência')+'"><figcaption>'+esc(creator)+' · <a href="'+esc(license)+'" target="_blank" rel="noopener noreferrer">'+esc(licenseName)+'</a></figcaption></figure>';
 };
 const sourceMap=()=>Object.fromEntries((catalog?.sources||[]).map(x=>[x.id,x]));
 const references=(ids,map)=>{
  const rows=(ids||[]).map(id=>map[id]).filter(Boolean);
  if(!rows.length)return '<p class="av-political-no-source">Referência específica ainda não catalogada.</p>';
  return '<ul class="av-political-sources">'+rows.map(source=>{
   const url=safeUrl(source.url), verified=source.status==='verified';
   return '<li><span class="av-political-source-status '+(verified?'is-verified':'is-review')+'">'+(verified?'VERIFICADA':'EM REVISÃO')+'</span>'+
    (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title)+'</a>':'<span>'+esc(source.title)+'</span>')+
    '<small>'+esc(source.institution)+' · '+esc(source.year||source.date||'s.d.')+' · '+esc(source.kind||source.type||'referência')+'</small>'+
    (source.notes?'<small>'+esc(source.notes)+'</small>':'')+'</li>';
  }).join('')+'</ul>';
 };
 const fieldRows=[
  ['Contexto','context'],['Causas estruturais','structuralCauses'],['Fatores imediatos','immediateFactors'],['Atores','actors'],
  ['Desenvolvimento','development'],['Consequências institucionais','institutionalConsequences'],
  ['Consequências econômico-sociais','economicSocialConsequences'],['Debates e limites interpretativos','interpretiveDebates'],
  ['Definição','definition'],['Origem e evolução','originEvolution'],['Interpretações','interpretations'],
  ['Mecanismo','mechanism'],['Pontos fortes','advantages'],['Limites','limits'],['Reivindicações','claims'],
  ['Organizações','organizations'],['Debates internos','debates'],['Resultados','outcomes'],['Crítica','critique']
 ];
 const valueHtml=value=>Array.isArray(value)?'<ul>'+value.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':esc(value);
 const card=(item,map)=>{
  const heading=item.title||item.name||'Registro sem título';
  const meta=[item.date||item.years||item.period,item.region||item.location,item.field||item.jurisdiction].filter(Boolean).join(' · ');
  const intro=item.context||item.summary||item.definition||item.politicalRelevance||'';
  const sections=fieldRows.filter(([,key])=>item[key]!==undefined&&item[key]!==null&&item[key]!=='').map(([label,key])=>'<section><h4>'+label+'</h4><div>'+valueHtml(item[key])+'</div></section>').join('');
  const works=item.works?.length?'<section><h4>Obras de referência</h4>'+valueHtml(item.works)+'</section>':'';
  const docs=item.documents?.length?'<section><h4>Documentos relacionados</h4>'+valueHtml(item.documents)+'</section>':'';
  const link=safeUrl(item.fullTextUrl)?'<p class="av-political-primary-link"><a href="'+esc(item.fullTextUrl)+'" target="_blank" rel="noopener noreferrer">Abrir documento ou registro ↗</a></p>':'';
  return '<article class="av-political-card"><div class="av-political-card-meta">'+esc(meta)+'</div><h3>'+esc(heading)+'</h3>'+
   (intro?'<p class="av-political-card-summary">'+esc(intro)+'</p>':'')+imageCard(item)+
   '<details class="av-political-details"><summary>Contexto, conteúdo e referências</summary>'+sections+works+docs+link+
   '<section><h4>Fontes e procedência</h4>'+references(item.references,map)+'</section></details></article>';
 };
 const collections={
  world:()=>catalog.timelines.world.flatMap(p=>p.events.map(e=>({...e,periodName:p.name,periodRange:p.range,periodSummary:p.summary}))),
  brazil:()=>catalog.timelines.brazil.flatMap(p=>p.events.map(e=>({...e,periodName:p.name,periodRange:p.range,periodSummary:p.summary}))),
  thinkers:()=>catalog.thinkers,theories:()=>catalog.theories,concepts:()=>catalog.concepts,documents:()=>catalog.documents,
  movements:()=>catalog.movements,institutions:()=>catalog.institutions,sources:()=>catalog.sources
 };
 const labels={world:'História universal',brazil:'História do Brasil',thinkers:'Pensadores',theories:'Correntes e teorias',concepts:'Conceitos políticos',documents:'Documentos e tratados',movements:'Movimentos sociais',institutions:'Sistemas e instituições',sources:'Fontes e referências'};
 const render=()=>{
  if(!catalog)return;
  const map=sourceMap(), selected=kind.value, q=fold(search.value.trim());
  const all=collections[selected]||(()=>[]);
  const rows=all(), filtered=rows.filter(item=>!q||fold(JSON.stringify(item)).includes(q));
  summary.textContent=filtered.length+' registro(s) · '+labels[selected]+' · '+(rows.length-filtered.length)+' fora do recorte';
  if(!filtered.length){results.innerHTML='<p class="av-political-empty">Nenhum registro corresponde à pesquisa. Experimente outro termo ou coleção.</p>';return;}
  if(selected==='world'||selected==='brazil'){
   const groups=new Map();
   filtered.forEach(item=>{const k=item.periodName||'Período';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item);});
   results.innerHTML=[...groups.entries()].map(([name,items])=>'<section class="av-political-period"><div class="av-political-period-heading"><span>'+esc(items[0].periodRange||'')+'</span><h3>'+esc(name)+'</h3><p>'+esc(items[0].periodSummary||'')+'</p></div><div class="av-political-grid">'+items.map(x=>card(x,map)).join('')+'</div></section>').join('');
  }else results.innerHTML='<div class="av-political-grid">'+filtered.map(x=>card(x,map)).join('')+'</div>';
 };
 const params=new URLSearchParams(window.location.search);
 const initial=params.get('arquivo');
 if(initial&&collections[initial])kind.value=initial;
 search.addEventListener('input',render);
 kind.addEventListener('change',render);
 try{
  const response=await fetch('/data/political-catalog.json',{credentials:'same-origin',cache:'no-cache'});
  if(!response.ok)throw new Error('Catálogo HTTP '+response.status);
  const loaded=await response.json();
  if(!loaded.meta||!Array.isArray(loaded.sources)||!loaded.timelines)throw new Error('Estrutura do catálogo inválida');
  const sourceIds=new Set(loaded.sources.map(x=>x.id));
  for(const side of ['world','brazil'])for(const p of loaded.timelines[side]||[])for(const item of p.events||[])for(const ref of item.references||[])if(!sourceIds.has(ref))throw new Error('Referência ausente em '+item.id);
  catalog=loaded;
  try{
   const imgResponse=await fetch('/assets/avanty-image-credits.json',{credentials:'same-origin',cache:'no-cache'});
   if(imgResponse.ok)creditManifest=normalizeImages(await imgResponse.json());
  }catch(_){}
  render();
 }catch(error){
  summary.textContent='O catálogo não pôde ser carregado.';
  results.innerHTML='<p class="av-political-empty">Falha ao carregar o arquivo. O restante da Biblioteca continua disponível. '+esc(error.message)+'</p>';
 }
}

function initAll(){initHomeAtlas();initConstellation();initTimeline();initPoliticalArchive();initTrilogy();initDilemmas();initAuthorCompare();initSystems();initMethod();initStudyStudio();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll,{once:true});else initAll();
})();,unit:'USD',scale:1,suffix:' US
function initSystems(){
 const root=$('[data-av-experience="systems-causality"]');if(!root)return;
 const svg=$('#av-system-graph'),select=$('#av-system-model'),detail=$('#av-system-detail'),reset=$('#av-system-reset'),shock=$('#av-system-shock'),trace=$('#av-system-trace'),scenario=$('#av-system-scenario-output'),newInput=$('#av-system-new-variable'),addButton=$('#av-system-add'),saveButton=$('#av-system-save'),saveStatus=$('#av-system-save-status');
 const storeKey='avanty.systems.custom.v1';
 let activeNode='institutions',visibleTypes=new Set(['mechanism','hypothesis','association']),highlight=[];
 const ns=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 function current(){return systemsData[select.value]||systemsData.institutions;}
 function loadCustom(model){
  const data=systemsData[model];if(!data)return;
  data.nodes=data.nodes.filter(n=>!String(n[0]).startsWith('custom-'));
  data.edges=data.edges.filter(e=>!String(e[0]).startsWith('custom-')&&!String(e[1]).startsWith('custom-'));
  try{
   const all=JSON.parse(localStorage.getItem(storeKey)||'{}'),saved=all[model]||{};
   (saved.nodes||[]).forEach(n=>{if(Array.isArray(n)&&n[0]&&String(n[0]).startsWith('custom-'))data.nodes.push(n)});
   (saved.edges||[]).forEach(e=>{if(Array.isArray(e)&&data.nodes.some(n=>n[0]===e[0])&&data.nodes.some(n=>n[0]===e[1]))data.edges.push(e)});
  }catch(e){}
 }
 function render(){
  const data=current();svg.replaceChildren();
  const defs=ns('defs'),marker=ns('marker',{id:'av-system-arrow',viewBox:'0 0 10 10',refX:'8',refY:'5',markerWidth:'5',markerHeight:'5',orient:'auto-start-reverse'});
  marker.append(ns('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:'#c3a37c'}));defs.append(marker);svg.append(defs);
  data.edges.forEach((e,i)=>{
   const a=data.nodes.find(n=>n[0]===e[0]),b=data.nodes.find(n=>n[0]===e[1]);if(!a||!b)return;
   const l=ns('line',{x1:a[2],y1:a[3],x2:b[2],y2:b[3],class:'av-system-edge '+e[2]+(highlight.includes(i)?' is-traced':'')+' '+(!visibleTypes.has(e[2])?' is-hidden':''),'data-system-edge':i,'marker-end':'url(#av-system-arrow)'});
   svg.append(l);const mx=(a[2]+b[2])/2,my=(a[3]+b[3])/2-9;const t=ns('text',{x:mx,y:my,class:'av-system-edge-label'});t.textContent=e[3];svg.append(t);
  });
  data.nodes.forEach(n=>{
   const g=ns('g',{class:'av-system-node'+(n[0]===activeNode?' is-active':''),'data-system-node':n[0],role:'button',tabindex:'0','aria-label':n[1]});
   g.append(ns('rect',{x:n[2]-67,y:n[3]-25,width:134,height:50,rx:2}));
   const t=ns('text',{x:n[2],y:n[3]+5,'text-anchor':'middle'});t.textContent=n[1];g.append(t);
   g.addEventListener('click',()=>selectNode(n[0]));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(n[0])}});
   svg.append(g);
  });
  selectNode(activeNode);
 }
 function selectNode(id){
  const data=current(),n=data.nodes.find(x=>x[0]===id)||data.nodes[0];activeNode=n[0];
  $$('[data-system-node]',svg).forEach(g=>g.classList.toggle('is-active',g.dataset.systemNode===activeNode));
  const rel=data.edges.filter(e=>e[0]===activeNode||e[1]===activeNode);
  detail.querySelector('small').textContent='VARIÁVEL · '+data.title.toUpperCase();detail.querySelector('h3').textContent=n[1];detail.querySelector('p').textContent=n[4];
  $('#av-system-links').innerHTML='<small>RELAÇÕES ASSOCIADAS</small>'+rel.map(e=>'<span>'+esc(e[3])+' <b>('+({mechanism:'mecanismo teórico',hypothesis:'hipótese',association:'associação'}[e[2]])+')</b></span>').join('');
 }
 function setLayer(){
  $$('[data-system-edge]',svg).forEach(l=>{const e=current().edges[+l.dataset.systemEdge];l.classList.toggle('is-hidden',!visibleTypes.has(e[2]));});
 }
 function saveCustom(){
  const data=current(),nodes=data.nodes.filter(n=>String(n[0]).startsWith('custom-')),edges=data.edges.filter(e=>String(e[0]).startsWith('custom-')||String(e[1]).startsWith('custom-'));
  try{const all=JSON.parse(localStorage.getItem(storeKey)||'{}');all[select.value]={nodes,edges};localStorage.setItem(storeKey,JSON.stringify(all));saveStatus.textContent='Configuração salva neste dispositivo.';}
  catch(e){saveStatus.textContent='Não foi possível salvar neste navegador.';}
 }
 addButton.addEventListener('click',()=>{
  const label=(newInput.value||'').trim().replace(/\s+/g,' ');
  if(label.length<2){saveStatus.textContent='Digite um nome com pelo menos dois caracteres.';newInput.focus();return;}
  const data=current(),existing=data.nodes.filter(n=>String(n[0]).startsWith('custom-'));
  if(existing.length>=5){saveStatus.textContent='Limite de cinco variáveis personalizadas neste mapa.';return;}
  const slots=[[450,255],[450,35],[850,255],[450,480],[50,245]];
  const pos=slots[existing.length],id='custom-'+Date.now().toString(36);
  data.nodes.push([id,label,pos[0],pos[1],'Variável adicionada pelo visitante para explorar uma hipótese própria. A conexão desenhada é proposta de investigação, não causalidade demonstrada.']);
  data.edges.push([activeNode,id,'hypothesis','hipótese proposta pelo visitante']);
  newInput.value='';highlight=[];render();selectNode(id);saveStatus.textContent='Variável adicionada. Salve a configuração para mantê-la neste dispositivo.';
 });
 saveButton.addEventListener('click',saveCustom);
 newInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addButton.click()}});
 select.addEventListener('change',()=>{
  loadCustom(select.value);activeNode=current().nodes[0][0];highlight=[];
  scenario.textContent='Modelo selecionado: '+current().title+'. Explore as variáveis e suas relações.';
  render();
 });
 $$('[data-system-layer]').forEach(b=>b.addEventListener('click',()=>{
  const type=b.dataset.systemLayer;if(visibleTypes.has(type))visibleTypes.delete(type);else visibleTypes.add(type);
  b.setAttribute('aria-pressed',String(visibleTypes.has(type)));setLayer();
 }));
 reset.addEventListener('click',()=>{
  visibleTypes=new Set(['mechanism','hypothesis','association']);$$('[data-system-layer]').forEach(b=>b.setAttribute('aria-pressed','true'));
  highlight=[];render();scenario.textContent='Mapa restaurado. Suas variáveis personalizadas permanecem disponíveis.';
 });
 trace.addEventListener('click',()=>{
  const key=shock.value,model=select.value;
  const sets={
   investment:model==='institutions'?['rules','investment','productivity','income']:model==='world'?['rules','trade','chains','distribution']:['law','accountability','participation','trust'],
   trust:model==='institutions'?['income','trust','capacity','institutions']:model==='world'?['distribution','states','rules']:['participation','trust','public','authority'],
   rules:model==='institutions'?['institutions','rules','investment','productivity']:model==='world'?['states','rules','trade','chains']:['authority','law','accountability','participation']
  };
  const ids=sets[key]||sets.investment,d=current();
  highlight=d.edges.map((e,i)=>ids.includes(e[0])&&ids.includes(e[1])?i:-1).filter(i=>i>=0);
  render();scenario.textContent='Caminho hipotético destacado: '+ids.map(id=>d.nodes.find(n=>n[0]===id)?.[1]).filter(Boolean).join(' → ')+'. O destaque organiza uma hipótese para investigação; não calcula efeitos nem comprova causalidade.';
 });
 loadCustom(select.value);render();
}

/* 09 — Editorial method flow */
const methodSteps=[
 {name:'Identificação do tema',desc:'Uma investigação começa com uma pergunta delimitada: qual problema merece atenção, por que ele importa e qual é o objeto que será observado?',checks:['Questão de investigação formulada.','Objeto e relevância identificados.','Escopo inicial registrado.']},
 {name:'Delimitação e contextualização',desc:'Definir período, território, atores, conceitos e condições históricas evita generalizações e comparações fora de contexto.',checks:['Recorte temporal e espacial declarado.','Atores e conceitos definidos.','Contexto e limites explicitados.']},
 {name:'Pesquisa documental',desc:'Consultar fontes primárias, obras, estudos acadêmicos, bases de dados e documentos institucionais relevantes ao problema.',checks:['Fontes primárias e secundárias identificadas.','Procedência e autoria registradas.','Dados e documentos organizados.']},
 {name:'Curadoria e verificação',desc:'Examinar autoria, proveniência, consistência, método, atualidade e possíveis limitações de cada fonte.',checks:['Credibilidade e procedência avaliadas.','Dados e citações conferidos.','Incertezas e lacunas registradas.']},
 {name:'Interpretação e comparação',desc:'Confrontar argumentos, interpretações e evidências, distinguindo descrição, inferência, hipótese e crítica.',checks:['Perspectivas concorrentes comparadas.','Evidência separada de interpretação.','Objeções relevantes consideradas.']},
 {name:'Construção editorial',desc:'Organizar a investigação em uma estrutura legível, com imagens, cronologias, diagramas, recursos visuais e referências contextualizadas.',checks:['Arquitetura do conteúdo definida.','Visualizações ligadas ao conteúdo.','Atribuições e referências preparadas.']},
 {name:'Revisão e publicação',desc:'Revisar clareza, coerência, acessibilidade, atribuição, links e integridade antes de disponibilizar o material.',checks:['Revisão editorial concluída.','Fontes e créditos verificados.','Publicação e links testados.']}
];
function initMethod(){
 const root=$('[data-av-experience="editorial-method"]');if(!root)return;
 const name=$('#av-method-name'),desc=$('#av-method-description'),count=$('#av-method-count'),checks=$('#av-method-checks'),progress=$('#av-method-progress');
 $$('[data-method-step]',root).forEach(btn=>btn.addEventListener('click',()=>{const i=+btn.dataset.methodStep,s=methodSteps[i];$$('[data-method-step]',root).forEach(b=>{b.setAttribute('aria-pressed',String(b===btn));b.classList.toggle('is-active',b===btn)});name.textContent=s.name;desc.textContent=s.desc;count.textContent='ETAPA '+String(i+1).padStart(2,'0')+' / 07';checks.innerHTML=s.checks.map(x=>'<li>'+esc(x)+'</li>').join('');progress.style.width=(i/6*100)+'%';}));
 $$('[data-method-step="0"]',root)[0]?.click();
}


/* 10 — Research desk tools for structured study and personal notes. */
function initStudyStudio(){
 const root=$('[data-av-experience="study-studio"]');if(!root)return;
 const one=s=>$(s,root),all=s=>Array.from(root.querySelectorAll(s));
 const tabs=all('[data-studio-tab]'),panels=all('[data-studio-panel]');
 const activate=(button,focus=false)=>{
  const activeId=button.dataset.studioTab;
  tabs.forEach(tab=>{const active=tab===button;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1});
  panels.forEach(panel=>{panel.hidden=panel.dataset.studioPanel!==activeId});
  if(focus)button.focus();
 };
 tabs.forEach((button,index)=>{
  button.addEventListener('click',()=>activate(button));
  button.addEventListener('keydown',event=>{
   let next=index;
   if(event.key==='ArrowRight')next=(index+1)%tabs.length;
   else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;
   else if(event.key==='Home')next=0;
   else if(event.key==='End')next=tabs.length-1;
   else return;
   event.preventDefault();
   activate(tabs[next],true);
  });
 });
 if(tabs[0])activate(tabs[0]);
 const data={
 liberalismo:{name:'Liberalismo',rows:['Direitos individuais, liberdade e limitação do poder.','Instituições constitucionais, garantias e limites jurídicos; correntes divergem sobre o alcance da ação estatal.','Liberdade como proteção de direitos e espaço para escolhas individuais.','Em geral, reconhece a propriedade privada; diverge sobre regulação e distribuição.','Pode subestimar desigualdades estruturais ou condições materiais de liberdade.','John Locke, John Stuart Mill; tradições liberais distintas.']},
 conservadorismo:{name:'Conservadorismo',rows:['Continuidade institucional, prudência e valor das tradições.','Preservação da ordem e reforma gradual; posições variam conforme o contexto.','Associada a deveres, costumes, instituições e limites à mudança abrupta.','Frequentemente vinculada à propriedade e à continuidade social, com variações.','Pode proteger hierarquias existentes ou resistir a reformas necessárias.','Edmund Burke, Michael Oakeshott; tradições conservadoras distintas.']},
 socialismo:{name:'Socialismo',rows:['Igualdade substantiva, cooperação e crítica a relações de exploração.','Varia entre reformas democráticas, planejamento público e transformação estrutural.','Depende também de condições materiais e relações sociais.','Questiona a concentração da propriedade produtiva; propõe formas diversas de propriedade social.','Pode concentrar poder quando instituições de controle e pluralismo são frágeis.','Karl Marx, Rosa Luxemburg; tradições socialistas distintas.']},
 republicanismo:{name:'Republicanismo',rows:['Bem comum, cidadania e liberdade como não dominação.','Leis públicas, controle do poder e participação cívica.','Ser livre é não estar sujeito à vontade arbitrária de outro.','Subordinada a regras públicas e ao interesse cívico, com diferentes leituras.','Pode exigir participação intensa e consenso difícil em sociedades plurais.','Cícero, Maquiavel, Philip Pettit; tradições republicanas distintas.']},
 anarquismo:{name:'Anarquismo',rows:['Autogestão, associação voluntária e crítica à dominação hierárquica.','Questiona ou rejeita o Estado coercitivo; propõe formas descentralizadas.','Liberdade como autonomia e ausência de coerção hierárquica.','Varia entre mutualismo, coletivismo, comunismo libertário e outras correntes.','Enfrenta questões de coordenação, escala, defesa e resolução de conflitos.','Pierre-Joseph Proudhon, Mikhail Bakunin, Piotr Kropotkin.']},
 social_democracia:{name:'Social-democracia',rows:['Combina democracia representativa, direitos sociais e redução das desigualdades.','Estado social, regulação econômica, serviços públicos e negociação coletiva; há variações históricas.','Liberdade requer direitos civis e condições sociais que tornem escolhas efetivas.','Economia de mercado regulada, tributação progressiva e proteção social.','Pode enfrentar limites fiscais, coalizões instáveis e tensão entre redistribuição e competitividade.','Eduard Bernstein, Gøsta Esping-Andersen; tradições social-democratas plurais.']},
 marxismo:{name:'Marxismo',rows:['Crítica da economia política, das relações de classe e das formas históricas de produção.','O Estado é analisado em relação às classes, às relações materiais e às lutas políticas.','Emancipação envolve superar relações de exploração e dominação material.','Analisa propriedade, trabalho assalariado, acumulação e apropriação do excedente.','Correntes divergem sobre estratégia, democracia, transição, Estado e agência política.','Karl Marx, Friedrich Engels, Rosa Luxemburg, Antonio Gramsci.']},
 feminismos:{name:'Feminismos',rows:['Crítica às hierarquias de gênero e às formas interseccionais de dominação.','Examina como leis, Estado, família, trabalho e políticas públicas reproduzem ou contestam desigualdades.','Liberdade envolve autonomia, integridade, voz e condições materiais de participação.','Analisa trabalho remunerado e não remunerado, divisão sexual do trabalho e distribuição de recursos.','Não há uma teoria única: correntes liberais, socialistas, radicais, negras, decoloniais e outras divergem.','Mary Wollstonecraft, Simone de Beauvoir, bell hooks, Angela Davis, Kimberlé Crenshaw.']},
 ecologia_politica:{name:'Ecologia política',rows:['Investiga a distribuição desigual de custos ambientais, recursos e poder decisório.','Combina regulação, governança multinível, justiça ambiental e disputas sobre bens comuns.','Liberdade e segurança são relacionadas à saúde, ao território e às condições ecológicas de vida.','Examina extrativismo, energia, propriedade, transição produtiva e distribuição de riscos ambientais.','Tensões entre crescimento, conservação, justiça distributiva e diferentes escalas de decisão.','Elinor Ostrom, Joan Martínez-Alier, Enrique Leff; abordagens diversas.']},
 democracia_crista:{name:'Democracia-cristã',rows:['Dignidade humana, solidariedade, subsidiariedade e pluralismo democrático.','Estado constitucional e proteção social, com competências distribuídas entre diferentes níveis e organizações.','Liberdade é relacionada à dignidade, à responsabilidade e à participação em comunidades.','Economia social de mercado em algumas tradições; posições variam por país e período.','Pode haver tensões entre princípios religiosos, pluralismo, secularismo e escolhas distributivas.','Jacques Maritain, Luigi Sturzo; tradições político-democráticas cristãs.']}
 };
 const dims=['Ênfase central','Papel do Estado','Concepção de liberdade','Propriedade e economia','Crítica recorrente','Referências de entrada'];
 const a=one('#av-studio-ideology-a'),b=one('#av-studio-ideology-b'),out=one('#av-studio-comparison');
 function compare(){const A=data[a.value],B=data[b.value];out.replaceChildren();const table=document.createElement('table');table.className='av-studio-table';const head=document.createElement('thead'),hr=document.createElement('tr');[ 'Dimensão',A.name,B.name ].forEach(v=>{const th=document.createElement('th');th.textContent=v;hr.append(th)});head.append(hr);table.append(head);const body=document.createElement('tbody');dims.forEach((d,i)=>{const tr=document.createElement('tr');[d,A.rows[i],B.rows[i]].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});body.append(tr)});table.append(body);out.append(table)}
 a.addEventListener('change',compare);b.addEventListener('change',compare);compare();
 const topic=one('#av-studio-topic'),scope=one('#av-studio-scope'),op=one('#av-studio-operation'),unit=one('#av-studio-unit'),design=one('#av-studio-design'),evidenceType=one('#av-studio-evidence-type'),qout=one('#av-studio-question-output');
 function question(){
  const t=topic.value.trim(),s=scope.value.trim();
  if(!t){qout.textContent='Preencha um tema para construir uma pergunta de pesquisa.';return;}
  const lead={describe:'Como se caracteriza ',explain:'Quais mecanismos e condições ajudam a explicar ',compare:'Em que convergem e divergem ',interpret:'Que sentidos, disputas e enquadramentos estruturam ',evaluate:'Em que medida as evidências permitem avaliar ',trace:'Por quais etapas e mecanismos se desenvolve '};
  const subject=unit.options[unit.selectedIndex]?.textContent||'Unidade ainda não definida';
  const strategy=design.options[design.selectedIndex]?.textContent||'Estratégia ainda não definida';
  const evidence=evidenceType.options[evidenceType.selectedIndex]?.textContent||'Evidência ainda não definida';
  qout.textContent=lead[op.value]+t+(s?' no recorte '+s:'')+'? Unidade de análise: '+subject+'. Estratégia: '+strategy+'. Evidência prioritária: '+evidence+'.';
 }
 [topic,scope,op,unit,design,evidenceType].forEach(x=>x.addEventListener('input',question));
 [op,unit,design,evidenceType].forEach(x=>x.addEventListener('change',question));
 const storageKey='avanty-research-notes-v1',status=one('#av-note-status'),list=one('#av-note-list'),noteTitle=one('#av-note-title'),noteBody=one('#av-note-body');let notes=[];
 try{const v=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(v))notes=v.filter(n=>n&&typeof n.title==='string'&&typeof n.body==='string').slice(0,100)}catch(e){}
 function persist(){try{localStorage.setItem(storageKey,JSON.stringify(notes));status.textContent=notes.length+' nota(s) armazenada(s) neste navegador.'}catch(e){status.textContent='Armazenamento local indisponível ou cheio.'}}
 function renderNotes(){list.replaceChildren();if(!notes.length){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='Seu caderno ainda está vazio.';list.append(p);return}notes.forEach((n,i)=>{const art=document.createElement('article');art.className='av-studio-note';const h=document.createElement('h4');h.textContent=n.title;const p=document.createElement('p');p.textContent=n.body;const sm=document.createElement('small');sm.textContent=n.date||'Nota local';const del=document.createElement('button');del.type='button';del.className='av-studio-delete';del.textContent='Excluir';del.setAttribute('aria-label','Excluir nota '+n.title);del.addEventListener('click',()=>{notes.splice(i,1);persist();renderNotes()});art.append(h,p,sm,del);list.append(art)})}
 function makeLocalId(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)}
 function addNote(title,body){const v=String(body||'').trim();if(!v){status.textContent='Não há conteúdo para salvar.';return}notes.unshift({id:makeLocalId('note'),title:String(title||'Nota de pesquisa').slice(0,100),body:v.slice(0,12000),date:new Date().toLocaleString('pt-BR')});notes=notes.slice(0,100);persist();renderNotes();status.textContent='Nota salva localmente.'}
 let migratedNoteIds=false;notes.forEach(n=>{if(!n.id){n.id=makeLocalId('note');migratedNoteIds=true}});if(migratedNoteIds)persist();
 one('#av-studio-save-question').addEventListener('click',()=>{if(!topic.value.trim()){topic.focus();return}addNote('Pergunta de pesquisa',qout.textContent)});
 const refOut=one('#av-ref-output'),refType=one('#av-ref-type');
 const refIds=['surname','name','title','edition','city','publisher','year','editor','container','volume','number','pages','period','degree','institution','doi','url','accessdate'];
 const refValue=id=>one('#av-ref-'+id).value.trim();
 function setReferenceFields(){const type=refType.value;all('[data-ref-field]').forEach(label=>{label.hidden=!label.dataset.refField.split(/\s+/).includes(type);});refOut.textContent='Preencha os elementos essenciais do tipo de documento selecionado.';}
 function reference(){
  const v=Object.fromEntries(refIds.map(id=>[id,refValue(id)])),author=v.surname?(v.surname.toLocaleUpperCase('pt-BR')+(v.name?', '+v.name:'')):'',year=v.year;
  const required={book:['surname','title','city','publisher','year'],chapter:['surname','title','editor','container','city','publisher','year'],article:['surname','title','container','year'],thesis:['surname','title','year','degree','institution','city'],online:['title','url','accessdate'],report:['institution','title','city','publisher','year']}[refType.value]||[];
  const missing=required.filter(id=>!v[id]);if(refType.value==='online'&&!author&&!v.institution)missing.unshift('autor ou instituição');
  if(missing.length){refOut.textContent='Faltam elementos essenciais: '+missing.join(', ')+'.';return '';}
  if(refType.value==='online'&&!/^https?:\/\//i.test(v.url)){refOut.textContent='Informe um endereço eletrônico válido iniciado por http:// ou https://.';return '';}
  const edition=v.edition?(v.edition.replace(/\.?$/,'')+'. ed. '):'';let result='';
  if(refType.value==='book')result=author+'. '+v.title+'. '+edition+v.city+': '+v.publisher+', '+year+'.';
  if(refType.value==='chapter')result=author+'. '+v.title+'. In: '+v.editor+' (org.). '+v.container+'. '+v.city+': '+v.publisher+', '+year+'.'+(v.pages?' p. '+v.pages+'.':'');
  if(refType.value==='article')result=author+'. '+v.title+'. '+v.container+(v.city?', '+v.city:'')+(v.volume?', v. '+v.volume:'')+(v.number?', n. '+v.number:'')+(v.pages?', p. '+v.pages:'')+(v.period?', '+v.period:'')+', '+year+'.'+(v.doi?' DOI: '+v.doi+'.':'');
  if(refType.value==='thesis')result=author+'. '+v.title+'. '+year+'. '+v.degree+' – '+v.institution+', '+v.city+', '+year+'.';
  if(refType.value==='online'){const responsibility=author||v.institution.toLocaleUpperCase('pt-BR');result=responsibility+'. '+v.title+'.'+(v.container?' '+v.container+',':'')+(year?' '+year+'.':'')+' Disponível em: '+v.url+'. Acesso em: '+v.accessdate+'.'+(v.doi?' DOI: '+v.doi+'.':'');}
  if(refType.value==='report')result=v.institution.toLocaleUpperCase('pt-BR')+'. '+v.title+'. '+v.city+': '+v.publisher+', '+year+'.';
  return result.replace(/\s+/g,' ').trim();
 }
 function renderReference(){const value=reference();if(value)refOut.textContent=value;}
 refType.addEventListener('change',setReferenceFields);refIds.forEach(id=>one('#av-ref-'+id).addEventListener('input',renderReference));setReferenceFields();
 one('#av-ref-copy').addEventListener('click',async()=>{const value=reference();if(!value)return;refOut.textContent=value;try{await navigator.clipboard.writeText(value);refOut.textContent='Referência copiada: '+value;}catch(error){refOut.textContent=value+' — selecione para copiar.';}});
 one('#av-ref-save').addEventListener('click',()=>{const value=reference();if(value)addNote('Referência bibliográfica',value);});
 one('#av-note-save').addEventListener('click',()=>{if(!noteBody.value.trim()){noteBody.focus();status.textContent='Escreva uma anotação antes de salvar.';return}addNote(noteTitle.value.trim()||'Nota de pesquisa',noteBody.value);noteTitle.value='';noteBody.value=''});
 one('#av-note-export').addEventListener('click',()=>{if(!notes.length){status.textContent='Não há notas para exportar.';return}const content=notes.map(n=>n.title+'\n'+(n.date||'')+'\n\n'+n.body).join('\n\n------------------------\n\n');const blob=new Blob(['\uFEFF'+content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='avanty-caderno-de-pesquisa.txt';document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url)});
 one('#av-note-clear').addEventListener('click',()=>{if(!notes.length||!confirm('Apagar todas as notas salvas neste navegador?'))return;notes=[];persist();renderNotes()});persist();renderNotes();

 const exportMarkdown=(filename,content)=>{
  const blob=new Blob(['\uFEFF'+content],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
 };
 const briefFields=[
  ['Pergunta central','#av-brief-question'],['Contexto e recorte','#av-brief-context'],
  ['Principais achados','#av-brief-findings'],['Evidências e fontes','#av-brief-evidence'],
  ['Limites e incertezas','#av-brief-limits'],['Implicações e próximos passos','#av-brief-next']
 ];
 function buildBrief(){
  const title=one('#av-brief-title').value.trim()||'Briefing estratégico';
  const question=one('#av-brief-question').value.trim();
  if(!question){one('#av-brief-preview').textContent='Registre a pergunta central antes de gerar o briefing.';one('#av-brief-question').focus();return '';}
  const parts=['# '+title,'','> Documento de trabalho estruturado a partir das informações registradas pelo pesquisador.',''];
  briefFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Nota metodológica:** a estrutura organiza registros do usuário; não substitui verificação documental, análise de fontes ou revisão crítica.');
  const result=parts.join('\n');one('#av-brief-preview').textContent=result;return result;
 }
 one('#av-brief-generate').addEventListener('click',buildBrief);
 one('#av-brief-save').addEventListener('click',()=>{const result=buildBrief();if(result)addNote('Briefing estratégico — '+(one('#av-brief-title').value.trim()||'sem título'),result)});
 one('#av-brief-export').addEventListener('click',()=>{const result=buildBrief();if(result)exportMarkdown('avanty-briefing-estrategico.md',result)});
 const hypothesisFields=[
  ['Hipótese ou proposição','#av-hypothesis-claim'],['Fator explicativo','#av-hypothesis-cause'],
  ['Resultado a compreender','#av-hypothesis-outcome'],['Mecanismo proposto','#av-hypothesis-mechanism'],
  ['Explicação alternativa','#av-hypothesis-alternative'],['Indicadores e evidências','#av-hypothesis-evidence'],
  ['Limitações e riscos de inferência','#av-hypothesis-limits']
 ];
 function buildHypothesis(){
  const claim=one('#av-hypothesis-claim').value.trim();
  if(!claim){one('#av-hypothesis-preview').textContent='Escreva a proposição que deseja examinar.';one('#av-hypothesis-claim').focus();return '';}
  const parts=['# Matriz de hipótese','','> Proposição provisória para investigação. Não constitui conclusão empírica.',''];
  hypothesisFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Cautela inferencial:** associação estatística, sequência temporal ou plausibilidade teórica, isoladamente, não demonstram causalidade.');
  const result=parts.join('\n');one('#av-hypothesis-preview').textContent=result;return result;
 }
 one('#av-hypothesis-generate').addEventListener('click',buildHypothesis);
 one('#av-hypothesis-save').addEventListener('click',()=>{const result=buildHypothesis();if(result)addNote('Matriz de hipótese',result)});
 one('#av-hypothesis-export').addEventListener('click',()=>{const result=buildHypothesis();if(result)exportMarkdown('avanty-matriz-de-hipotese.md',result)});
 const collectionKey='avanty-research-collections-v1';let collections=[],activeCollectionId='';
 try{const stored=JSON.parse(localStorage.getItem(collectionKey)||'[]');if(Array.isArray(stored))collections=stored.filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.noteIds)).slice(0,100);}catch(e){}
 function saveCollections(){try{localStorage.setItem(collectionKey,JSON.stringify(collections));return true}catch(e){one('#av-collection-status').textContent='Não foi possível salvar coleções neste navegador.';return false}}
 function renderCollections(){
  const collectionSelect=one('#av-collection-select'),noteSelect=one('#av-collection-note-select'),list=one('#av-collection-list');
  const previous=activeCollectionId||collectionSelect.value;
  collectionSelect.replaceChildren();
  const empty=document.createElement('option');empty.value='';empty.textContent=collections.length?'Selecione uma coleção':'Nenhuma coleção criada';collectionSelect.append(empty);
  collections.forEach(c=>{const option=document.createElement('option');option.value=c.id;option.textContent=c.name;collectionSelect.append(option)});
  activeCollectionId=collections.some(c=>c.id===previous)?previous:(collections[0]?.id||'');
  collectionSelect.value=activeCollectionId;
  const active=collections.find(c=>c.id===activeCollectionId);
  noteSelect.replaceChildren();
  const available=active?notes.filter(n=>!active.noteIds.includes(n.id)):[];
  const notePlaceholder=document.createElement('option');notePlaceholder.value='';notePlaceholder.textContent=available.length?'Selecione uma nota':'Sem notas disponíveis para adicionar';noteSelect.append(notePlaceholder);
  available.forEach(n=>{const option=document.createElement('option');option.value=n.id;option.textContent=n.title;noteSelect.append(option)});
  list.replaceChildren();
  if(!active){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='As coleções ajudam a reunir notas por tema, projeto ou percurso de leitura.';list.append(p);}
  else{
   const linked=active.noteIds.map(id=>notes.find(n=>n.id===id)).filter(Boolean);
   if(!linked.length){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='Esta coleção ainda não contém notas.';list.append(p);}
   linked.forEach(note=>{
    const article=document.createElement('article');article.className='av-studio-collection-item';
    const heading=document.createElement('strong');heading.textContent=note.title;
    const preview=document.createElement('p');preview.textContent=note.body.slice(0,260)+(note.body.length>260?'…':'');
    const remove=document.createElement('button');remove.type='button';remove.className='av-studio-delete';remove.textContent='Remover da coleção';remove.addEventListener('click',()=>{active.noteIds=active.noteIds.filter(id=>id!==note.id);saveCollections();renderCollections()});
    article.append(heading,preview,remove);list.append(article);
   });
  }
  one('#av-collection-add-note').disabled=!active||!available.length;
  one('#av-collection-export').disabled=!active;
  one('#av-collection-delete').disabled=!active;
 }
 one('#av-collection-create').addEventListener('click',()=>{
  const field=one('#av-collection-name'),name=field.value.trim();
  if(name.length<2){one('#av-collection-status').textContent='Informe um nome com pelo menos dois caracteres.';field.focus();return;}
  if(collections.length>=100){one('#av-collection-status').textContent='Limite local de 100 coleções atingido.';return;}
  const item={id:makeLocalId('collection'),name:name.slice(0,80),created:new Date().toLocaleString('pt-BR'),noteIds:[]};
  collections.unshift(item);activeCollectionId=item.id;
  if(saveCollections()){field.value='';one('#av-collection-status').textContent='Coleção criada neste navegador.';renderCollections();}
 });
 one('#av-collection-select').addEventListener('change',()=>{activeCollectionId=one('#av-collection-select').value;renderCollections()});
 one('#av-collection-add-note').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value),noteId=one('#av-collection-note-select').value;
  if(!active||!noteId){one('#av-collection-status').textContent='Selecione uma coleção e uma nota.';return;}
  if(!notes.some(n=>n.id===noteId)){one('#av-collection-status').textContent='A nota selecionada não está mais disponível.';return;}
  if(!active.noteIds.includes(noteId))active.noteIds.push(noteId);
  if(saveCollections()){one('#av-collection-status').textContent='Nota adicionada à coleção.';renderCollections();}
 });
 one('#av-collection-delete').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value);
  if(!active||!confirm('Excluir a coleção “'+active.name+'”? As notas originais não serão apagadas.'))return;
  collections=collections.filter(c=>c.id!==active.id);activeCollectionId=collections[0]?.id||'';
  if(saveCollections()){one('#av-collection-status').textContent='Coleção excluída. As notas originais foram preservadas.';renderCollections();}
 });
 one('#av-collection-export').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value);if(!active)return;
  const linked=active.noteIds.map(id=>notes.find(n=>n.id===id)).filter(Boolean);
  const content=['# '+active.name,'','Coleção local AVANTY · '+(active.created||''),'',...linked.flatMap(n=>['## '+n.title,'',n.body,'','---',''])].join('\n');
  exportMarkdown('avanty-colecao-'+active.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.md',content);
  one('#av-collection-status').textContent=linked.length+' nota(s) incluídas na exportação.';
 });
 renderCollections();


 const reportFields=[
  ['Síntese executiva','#av-report-summary'],['Questão e objetivos','#av-report-question'],
  ['Método e fontes','#av-report-method'],['Evidências e resultados','#av-report-evidence'],
  ['Análise e interpretação','#av-report-analysis'],['Conclusões e implicações','#av-report-conclusion'],
  ['Limitações e questões em aberto','#av-report-limits'],['Referências e documentos','#av-report-references']
 ];
 function buildAnalyticalReport(){
  const title=one('#av-report-title').value.trim()||'Relatório analítico';
  const question=one('#av-report-question').value.trim();
  if(!question){one('#av-report-preview').textContent='Registre a questão central e os objetivos antes de construir o relatório.';one('#av-report-question').focus();return '';}
  const parts=['# '+title,'','> Relatório estruturado a partir dos registros do pesquisador. Não representa validação independente das fontes ou dos resultados.','', '**Data de elaboração:** '+new Date().toLocaleDateString('pt-BR'),''];
  reportFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Nota de integridade:** afirmações, dados e referências devem ser conferidos com as fontes originais. A estrutura não substitui revisão metodológica nem verificação documental.');
  const result=parts.join('\n');one('#av-report-preview').textContent=result;return result;
 }
 one('#av-report-generate').addEventListener('click',buildAnalyticalReport);
 one('#av-report-save').addEventListener('click',()=>{const result=buildAnalyticalReport();if(result)addNote('Relatório analítico — '+(one('#av-report-title').value.trim()||'sem título'),result)});
 one('#av-report-export').addEventListener('click',()=>{const result=buildAnalyticalReport();if(result)exportMarkdown('avanty-relatorio-analitico.md',result)});

 // Comparative country profiles use the same four World Bank indicators as the Observatory.
 const profileRoot=one('[data-studio-panel="country-profile"]');
 const profileRun=one('#av-country-profile-run'),profileStatus=one('#av-country-profile-status');
 const profileStart=one('#av-country-profile-start'),profileResult=one('#av-country-profile-results');
 const profileExport=one('#av-country-profile-export'),profileUpdated=one('#av-country-profile-updated');
 const profileCountries=all('#av-country-profile-countries input[type="checkbox"]');
 const profileMaxYear=new Date().getUTCFullYear();let profileSequence=0,latestProfile=null;
 profileStart.max=String(profileMaxYear);if(Number(profileStart.value)>profileMaxYear)profileStart.value=String(profileMaxYear);
 const formatProfileValue=(value,meta)=>meta.unit==='USD'
  ?(Number(value)/meta.scale).toLocaleString('pt-BR',{maximumFractionDigits:meta.digits})+meta.suffix
  :Number(value).toLocaleString('pt-BR',{maximumFractionDigits:meta.digits})+meta.suffix;
 function invalidateProfile(){
  profileSequence++;latestProfile=null;profileExport.disabled=true;profileRun.disabled=false;
  if(!profileRun.disabled)profileStatus.textContent='Filtros alterados. Consulte novamente para atualizar o perfil.';
 }
 async function loadCountryProfile(){
  const sequence=++profileSequence,codes=profileCountries.filter(input=>input.checked).map(input=>input.value);
  const startYear=Number(profileStart.value);
  if(!codes.length){profileStatus.textContent='Selecione pelo menos uma economia.';return;}
  if(!Number.isInteger(startYear)||startYear<1960||startYear>profileMaxYear){profileStatus.textContent='Informe um ano inicial entre 1960 e '+profileMaxYear+'.';return;}
  latestProfile=null;profileExport.disabled=true;profileRun.disabled=true;
  profileStatus.textContent='Consultando as séries oficiais do Banco Mundial…';profileResult.replaceChildren();
  const selected=Object.entries(indicators);
  const settled=await Promise.allSettled(selected.map(async([indicatorCode,meta])=>{
   const url='https://api.worldbank.org/v2/country/'+codes.join(';')+'/indicator/'+encodeURIComponent(indicatorCode)+'?format=json&date='+startYear+':'+profileMaxYear+'&per_page=1000';
   const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});
   if(!response.ok)throw new Error(meta.label+' · HTTP '+response.status);
   const payload=await response.json();
   if(!Array.isArray(payload)||!Array.isArray(payload[1]))throw new Error(meta.label+' · formato de resposta inválido');
   const metadata=payload[0]||{};
   const rows=payload[1].filter(row=>row.value!==null&&Number.isFinite(Number(row.value)));
   const countryData=codes.map(code=>{
    const series=rows.filter(row=>row.countryiso3code===code)
     .map(row=>({year:Number(row.date),value:Number(row.value)}))
     .sort((a,b)=>b.year-a.year);
    return {code,name:(economies[code]||code),series,latest:series[0]||null};
   });
   return {indicatorCode,meta,metadata,countryData,rows};
  }));
  if(sequence!==profileSequence)return;
  const successes=settled.filter(item=>item.status==='fulfilled').map(item=>item.value);
  const failures=settled.filter(item=>item.status==='rejected').map(item=>item.reason?.message||'Falha ao consultar um indicador');
  const records=[];
  successes.forEach(result=>{
   result.countryData.forEach(country=>{
    country.series.forEach(point=>records.push({
     country:country.name,code:country.code,indicator:result.meta.label,
     indicatorCode:result.indicatorCode,year:point.year,value:point.value,
     unit:result.meta.unit,source:'Banco Mundial · World Development Indicators',
     lastUpdated:result.metadata.lastupdated||''
    }));
   });
   const card=document.createElement('article');card.className='av-country-profile-metric';
   const heading=document.createElement('h4');heading.textContent=result.meta.label;card.append(heading);
   const table=document.createElement('table');table.className='av-studio-table';
   const thead=document.createElement('thead'),headRow=document.createElement('tr');
   ['Economia','Ano mais recente','Valor'].forEach(label=>{const th=document.createElement('th');th.textContent=label;headRow.append(th)});
   thead.append(headRow);table.append(thead);
   const tbody=document.createElement('tbody');
   result.countryData.forEach(country=>{
    const row=document.createElement('tr');
    const name=document.createElement('td');name.textContent=country.name;
    const year=document.createElement('td');year.textContent=country.latest?String(country.latest.year):'Sem observação';
    const value=document.createElement('td');value.textContent=country.latest?formatProfileValue(country.latest.value,result.meta):'—';
    row.append(name,year,value);tbody.append(row);
   });
   table.append(tbody);card.append(table);
   if(result.metadata.lastupdated){const note=document.createElement('small');note.className='av-country-profile-source';note.textContent='Atualização informada pela fonte: '+result.metadata.lastupdated;card.append(note);}
   profileResult.append(card);
  });
  if(!successes.length){
   profileStatus.textContent='Não foi possível carregar os indicadores. Verifique a conexão e tente novamente.';
   profileRun.disabled=false;return;
  }
  latestProfile={records,successCount:successes.length,failed:failures};
  profileExport.disabled=!records.length;
  profileStatus.textContent=successes.length+'/4 indicadores consultados · '+records.length+' observações oficiais no intervalo '+startYear+'–'+profileMaxYear+'.';
  const dates=[...new Set(successes.map(x=>x.metadata.lastupdated).filter(Boolean))];
  profileUpdated.textContent=dates.length?'Atualização informada pela fonte: '+dates.join(' · '):'A fonte não informou a data de atualização.';
  if(failures.length){const note=document.createElement('p');note.className='av-studio-note-status';note.textContent='Indicadores indisponíveis nesta consulta: '+failures.join(' | ');profileResult.append(note);}
  profileRun.disabled=false;
 }
 profileRun.addEventListener('click',loadCountryProfile);
 [...profileCountries,profileStart].forEach(control=>control.addEventListener('change',invalidateProfile));
 profileExport.addEventListener('click',()=>{
  if(!latestProfile||!latestProfile.records.length){profileStatus.textContent='Consulte uma série antes de exportar.';return;}
  const rows=[['Economia','Código ISO3','Indicador','Código do indicador','Ano','Valor original','Unidade','Fonte','Última atualização da base']];
  latestProfile.records.forEach(row=>rows.push([row.country,row.code,row.indicator,row.indicatorCode,row.year,row.value,row.unit,row.source,row.lastUpdated]));
  const csv=rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='avanty-perfis-comparativos-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  profileStatus.textContent='Ficha exportada com '+latestProfile.records.length+' observações oficiais.';
 });

 const clock=one('#av-focus-clock'),focusStatus=one('#av-focus-status'),toggle=one('#av-focus-toggle'),reset=one('#av-focus-reset'),presets=all('[data-focus-minutes]');let duration=1500,remaining=duration,interval=0,deadline=0;
 const format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');function draw(){clock.textContent=format(remaining)}
 function stop(label){if(interval)clearInterval(interval);interval=0;toggle.textContent=remaining===0?'Concluído':'Continuar sessão';if(label)focusStatus.textContent=label}
 function tick(){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));draw();if(!remaining)stop('Sessão concluída. Faça uma pausa antes do próximo ciclo.')}
 toggle.addEventListener('click',()=>{if(interval){stop('Sessão pausada.');return}if(!remaining)remaining=duration;deadline=Date.now()+remaining*1000;toggle.textContent='Pausar';focusStatus.textContent='Concentração em andamento';interval=setInterval(tick,250)});
 reset.addEventListener('click',()=>{stop('Pronto para começar');remaining=duration;toggle.textContent='Iniciar sessão';draw()});
 presets.forEach(btn=>btn.addEventListener('click',()=>{if(interval)clearInterval(interval);interval=0;duration=Number(btn.dataset.focusMinutes)*60;remaining=duration;toggle.textContent='Iniciar sessão';focusStatus.textContent='Duração ajustada';presets.forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));draw()}));draw();
}


async function initPoliticalArchive(){
 const root=document.querySelector('[data-av-experience="political-archive"]');
 if(!root)return;
 let catalog=null, creditManifest=null;
 const results=root.querySelector('#av-political-results');
 const search=root.querySelector('#av-political-search');
 const kind=root.querySelector('#av-political-kind');
 const summary=root.querySelector('#av-political-summary');
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const safeUrl=value=>{const s=String(value||'').trim();return /^https:\/\/[^\s"'<>]+$/i.test(s)?s:'';};
 const normalizeImages=manifest=>{
  if(Array.isArray(manifest))return manifest;
  if(Array.isArray(manifest?.images))return manifest.images;
  if(Array.isArray(manifest?.items))return manifest.items;
  if(manifest?.images&&typeof manifest.images==='object')return Object.entries(manifest.images).map(([id,v])=>({id,...v}));
  return [];
 };
 const imageCard=item=>{
  if(!item.imageId||!creditManifest)return '';
  const record=creditManifest.find(x=>x.id===item.imageId||x.key===item.imageId||x.imageId===item.imageId);
  if(!record)return '';
  const src=safeUrl(record.url||record.src||record.originalUrl||record.thumbnailUrl);
  const license=safeUrl(record.licenseUrl||record.license_url||record.license?.url);
  const creator=record.creator||record.author||record.credit||record.attribution||'Crédito não informado';
  const licenseName=record.licenseName||record.license?.name||record.license||'Licença conforme manifesto';
  if(!src||!license)return '';
  return '<figure class="av-political-image"><img loading="lazy" src="'+esc(src)+'" alt="'+esc(item.title||item.name||'Imagem de referência')+'"><figcaption>'+esc(creator)+' · <a href="'+esc(license)+'" target="_blank" rel="noopener noreferrer">'+esc(licenseName)+'</a></figcaption></figure>';
 };
 const sourceMap=()=>Object.fromEntries((catalog?.sources||[]).map(x=>[x.id,x]));
 const references=(ids,map)=>{
  const rows=(ids||[]).map(id=>map[id]).filter(Boolean);
  if(!rows.length)return '<p class="av-political-no-source">Referência específica ainda não catalogada.</p>';
  return '<ul class="av-political-sources">'+rows.map(source=>{
   const url=safeUrl(source.url), verified=source.status==='verified';
   return '<li><span class="av-political-source-status '+(verified?'is-verified':'is-review')+'">'+(verified?'VERIFICADA':'EM REVISÃO')+'</span>'+
    (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title)+'</a>':'<span>'+esc(source.title)+'</span>')+
    '<small>'+esc(source.institution)+' · '+esc(source.year||source.date||'s.d.')+' · '+esc(source.kind||source.type||'referência')+'</small>'+
    (source.notes?'<small>'+esc(source.notes)+'</small>':'')+'</li>';
  }).join('')+'</ul>';
 };
 const fieldRows=[
  ['Contexto','context'],['Causas estruturais','structuralCauses'],['Fatores imediatos','immediateFactors'],['Atores','actors'],
  ['Desenvolvimento','development'],['Consequências institucionais','institutionalConsequences'],
  ['Consequências econômico-sociais','economicSocialConsequences'],['Debates e limites interpretativos','interpretiveDebates'],
  ['Definição','definition'],['Origem e evolução','originEvolution'],['Interpretações','interpretations'],
  ['Mecanismo','mechanism'],['Pontos fortes','advantages'],['Limites','limits'],['Reivindicações','claims'],
  ['Organizações','organizations'],['Debates internos','debates'],['Resultados','outcomes'],['Crítica','critique']
 ];
 const valueHtml=value=>Array.isArray(value)?'<ul>'+value.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':esc(value);
 const card=(item,map)=>{
  const heading=item.title||item.name||'Registro sem título';
  const meta=[item.date||item.years||item.period,item.region||item.location,item.field||item.jurisdiction].filter(Boolean).join(' · ');
  const intro=item.context||item.summary||item.definition||item.politicalRelevance||'';
  const sections=fieldRows.filter(([,key])=>item[key]!==undefined&&item[key]!==null&&item[key]!=='').map(([label,key])=>'<section><h4>'+label+'</h4><div>'+valueHtml(item[key])+'</div></section>').join('');
  const works=item.works?.length?'<section><h4>Obras de referência</h4>'+valueHtml(item.works)+'</section>':'';
  const docs=item.documents?.length?'<section><h4>Documentos relacionados</h4>'+valueHtml(item.documents)+'</section>':'';
  const link=safeUrl(item.fullTextUrl)?'<p class="av-political-primary-link"><a href="'+esc(item.fullTextUrl)+'" target="_blank" rel="noopener noreferrer">Abrir documento ou registro ↗</a></p>':'';
  return '<article class="av-political-card"><div class="av-political-card-meta">'+esc(meta)+'</div><h3>'+esc(heading)+'</h3>'+
   (intro?'<p class="av-political-card-summary">'+esc(intro)+'</p>':'')+imageCard(item)+
   '<details class="av-political-details"><summary>Contexto, conteúdo e referências</summary>'+sections+works+docs+link+
   '<section><h4>Fontes e procedência</h4>'+references(item.references,map)+'</section></details></article>';
 };
 const collections={
  world:()=>catalog.timelines.world.flatMap(p=>p.events.map(e=>({...e,periodName:p.name,periodRange:p.range,periodSummary:p.summary}))),
  brazil:()=>catalog.timelines.brazil.flatMap(p=>p.events.map(e=>({...e,periodName:p.name,periodRange:p.range,periodSummary:p.summary}))),
  thinkers:()=>catalog.thinkers,theories:()=>catalog.theories,concepts:()=>catalog.concepts,documents:()=>catalog.documents,
  movements:()=>catalog.movements,institutions:()=>catalog.institutions,sources:()=>catalog.sources
 };
 const labels={world:'História universal',brazil:'História do Brasil',thinkers:'Pensadores',theories:'Correntes e teorias',concepts:'Conceitos políticos',documents:'Documentos e tratados',movements:'Movimentos sociais',institutions:'Sistemas e instituições',sources:'Fontes e referências'};
 const render=()=>{
  if(!catalog)return;
  const map=sourceMap(), selected=kind.value, q=fold(search.value.trim());
  const all=collections[selected]||(()=>[]);
  const rows=all(), filtered=rows.filter(item=>!q||fold(JSON.stringify(item)).includes(q));
  summary.textContent=filtered.length+' registro(s) · '+labels[selected]+' · '+(rows.length-filtered.length)+' fora do recorte';
  if(!filtered.length){results.innerHTML='<p class="av-political-empty">Nenhum registro corresponde à pesquisa. Experimente outro termo ou coleção.</p>';return;}
  if(selected==='world'||selected==='brazil'){
   const groups=new Map();
   filtered.forEach(item=>{const k=item.periodName||'Período';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item);});
   results.innerHTML=[...groups.entries()].map(([name,items])=>'<section class="av-political-period"><div class="av-political-period-heading"><span>'+esc(items[0].periodRange||'')+'</span><h3>'+esc(name)+'</h3><p>'+esc(items[0].periodSummary||'')+'</p></div><div class="av-political-grid">'+items.map(x=>card(x,map)).join('')+'</div></section>').join('');
  }else results.innerHTML='<div class="av-political-grid">'+filtered.map(x=>card(x,map)).join('')+'</div>';
 };
 const params=new URLSearchParams(window.location.search);
 const initial=params.get('arquivo');
 if(initial&&collections[initial])kind.value=initial;
 search.addEventListener('input',render);
 kind.addEventListener('change',render);
 try{
  const response=await fetch('/data/political-catalog.json',{credentials:'same-origin',cache:'no-cache'});
  if(!response.ok)throw new Error('Catálogo HTTP '+response.status);
  const loaded=await response.json();
  if(!loaded.meta||!Array.isArray(loaded.sources)||!loaded.timelines)throw new Error('Estrutura do catálogo inválida');
  const sourceIds=new Set(loaded.sources.map(x=>x.id));
  for(const side of ['world','brazil'])for(const p of loaded.timelines[side]||[])for(const item of p.events||[])for(const ref of item.references||[])if(!sourceIds.has(ref))throw new Error('Referência ausente em '+item.id);
  catalog=loaded;
  try{
   const imgResponse=await fetch('/assets/avanty-image-credits.json',{credentials:'same-origin',cache:'no-cache'});
   if(imgResponse.ok)creditManifest=normalizeImages(await imgResponse.json());
  }catch(_){}
  render();
 }catch(error){
  summary.textContent='O catálogo não pôde ser carregado.';
  results.innerHTML='<p class="av-political-empty">Falha ao carregar o arquivo. O restante da Biblioteca continua disponível. '+esc(error.message)+'</p>';
 }
}

function initAll(){initHomeAtlas();initConstellation();initTimeline();initPoliticalArchive();initTrilogy();initDilemmas();initAuthorCompare();initSystems();initMethod();initStudyStudio();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll,{once:true});else initAll();
})();,digits:0},
 'NE.TRD.GNFS.ZS':{label:'Comércio · % do PIB',unit:'%',scale:1,suffix:'%',digits:2},
 'BX.KLT.DINV.WD.GD.ZS':{label:'Investimento estrangeiro direto · % do PIB',unit:'%',scale:1,suffix:'%',digits:2},
 'SI.POV.GINI':{label:'Índice de Gini',unit:'índice',scale:1,suffix:'',digits:2}
};
function initSystems(){
 const root=$('[data-av-experience="systems-causality"]');if(!root)return;
 const svg=$('#av-system-graph'),select=$('#av-system-model'),detail=$('#av-system-detail'),reset=$('#av-system-reset'),shock=$('#av-system-shock'),trace=$('#av-system-trace'),scenario=$('#av-system-scenario-output'),newInput=$('#av-system-new-variable'),addButton=$('#av-system-add'),saveButton=$('#av-system-save'),saveStatus=$('#av-system-save-status');
 const storeKey='avanty.systems.custom.v1';
 let activeNode='institutions',visibleTypes=new Set(['mechanism','hypothesis','association']),highlight=[];
 const ns=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 function current(){return systemsData[select.value]||systemsData.institutions;}
 function loadCustom(model){
  const data=systemsData[model];if(!data)return;
  data.nodes=data.nodes.filter(n=>!String(n[0]).startsWith('custom-'));
  data.edges=data.edges.filter(e=>!String(e[0]).startsWith('custom-')&&!String(e[1]).startsWith('custom-'));
  try{
   const all=JSON.parse(localStorage.getItem(storeKey)||'{}'),saved=all[model]||{};
   (saved.nodes||[]).forEach(n=>{if(Array.isArray(n)&&n[0]&&String(n[0]).startsWith('custom-'))data.nodes.push(n)});
   (saved.edges||[]).forEach(e=>{if(Array.isArray(e)&&data.nodes.some(n=>n[0]===e[0])&&data.nodes.some(n=>n[0]===e[1]))data.edges.push(e)});
  }catch(e){}
 }
 function render(){
  const data=current();svg.replaceChildren();
  const defs=ns('defs'),marker=ns('marker',{id:'av-system-arrow',viewBox:'0 0 10 10',refX:'8',refY:'5',markerWidth:'5',markerHeight:'5',orient:'auto-start-reverse'});
  marker.append(ns('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:'#c3a37c'}));defs.append(marker);svg.append(defs);
  data.edges.forEach((e,i)=>{
   const a=data.nodes.find(n=>n[0]===e[0]),b=data.nodes.find(n=>n[0]===e[1]);if(!a||!b)return;
   const l=ns('line',{x1:a[2],y1:a[3],x2:b[2],y2:b[3],class:'av-system-edge '+e[2]+(highlight.includes(i)?' is-traced':'')+' '+(!visibleTypes.has(e[2])?' is-hidden':''),'data-system-edge':i,'marker-end':'url(#av-system-arrow)'});
   svg.append(l);const mx=(a[2]+b[2])/2,my=(a[3]+b[3])/2-9;const t=ns('text',{x:mx,y:my,class:'av-system-edge-label'});t.textContent=e[3];svg.append(t);
  });
  data.nodes.forEach(n=>{
   const g=ns('g',{class:'av-system-node'+(n[0]===activeNode?' is-active':''),'data-system-node':n[0],role:'button',tabindex:'0','aria-label':n[1]});
   g.append(ns('rect',{x:n[2]-67,y:n[3]-25,width:134,height:50,rx:2}));
   const t=ns('text',{x:n[2],y:n[3]+5,'text-anchor':'middle'});t.textContent=n[1];g.append(t);
   g.addEventListener('click',()=>selectNode(n[0]));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(n[0])}});
   svg.append(g);
  });
  selectNode(activeNode);
 }
 function selectNode(id){
  const data=current(),n=data.nodes.find(x=>x[0]===id)||data.nodes[0];activeNode=n[0];
  $$('[data-system-node]',svg).forEach(g=>g.classList.toggle('is-active',g.dataset.systemNode===activeNode));
  const rel=data.edges.filter(e=>e[0]===activeNode||e[1]===activeNode);
  detail.querySelector('small').textContent='VARIÁVEL · '+data.title.toUpperCase();detail.querySelector('h3').textContent=n[1];detail.querySelector('p').textContent=n[4];
  $('#av-system-links').innerHTML='<small>RELAÇÕES ASSOCIADAS</small>'+rel.map(e=>'<span>'+esc(e[3])+' <b>('+({mechanism:'mecanismo teórico',hypothesis:'hipótese',association:'associação'}[e[2]])+')</b></span>').join('');
 }
 function setLayer(){
  $$('[data-system-edge]',svg).forEach(l=>{const e=current().edges[+l.dataset.systemEdge];l.classList.toggle('is-hidden',!visibleTypes.has(e[2]));});
 }
 function saveCustom(){
  const data=current(),nodes=data.nodes.filter(n=>String(n[0]).startsWith('custom-')),edges=data.edges.filter(e=>String(e[0]).startsWith('custom-')||String(e[1]).startsWith('custom-'));
  try{const all=JSON.parse(localStorage.getItem(storeKey)||'{}');all[select.value]={nodes,edges};localStorage.setItem(storeKey,JSON.stringify(all));saveStatus.textContent='Configuração salva neste dispositivo.';}
  catch(e){saveStatus.textContent='Não foi possível salvar neste navegador.';}
 }
 addButton.addEventListener('click',()=>{
  const label=(newInput.value||'').trim().replace(/\s+/g,' ');
  if(label.length<2){saveStatus.textContent='Digite um nome com pelo menos dois caracteres.';newInput.focus();return;}
  const data=current(),existing=data.nodes.filter(n=>String(n[0]).startsWith('custom-'));
  if(existing.length>=5){saveStatus.textContent='Limite de cinco variáveis personalizadas neste mapa.';return;}
  const slots=[[450,255],[450,35],[850,255],[450,480],[50,245]];
  const pos=slots[existing.length],id='custom-'+Date.now().toString(36);
  data.nodes.push([id,label,pos[0],pos[1],'Variável adicionada pelo visitante para explorar uma hipótese própria. A conexão desenhada é proposta de investigação, não causalidade demonstrada.']);
  data.edges.push([activeNode,id,'hypothesis','hipótese proposta pelo visitante']);
  newInput.value='';highlight=[];render();selectNode(id);saveStatus.textContent='Variável adicionada. Salve a configuração para mantê-la neste dispositivo.';
 });
 saveButton.addEventListener('click',saveCustom);
 newInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addButton.click()}});
 select.addEventListener('change',()=>{
  loadCustom(select.value);activeNode=current().nodes[0][0];highlight=[];
  scenario.textContent='Modelo selecionado: '+current().title+'. Explore as variáveis e suas relações.';
  render();
 });
 $$('[data-system-layer]').forEach(b=>b.addEventListener('click',()=>{
  const type=b.dataset.systemLayer;if(visibleTypes.has(type))visibleTypes.delete(type);else visibleTypes.add(type);
  b.setAttribute('aria-pressed',String(visibleTypes.has(type)));setLayer();
 }));
 reset.addEventListener('click',()=>{
  visibleTypes=new Set(['mechanism','hypothesis','association']);$$('[data-system-layer]').forEach(b=>b.setAttribute('aria-pressed','true'));
  highlight=[];render();scenario.textContent='Mapa restaurado. Suas variáveis personalizadas permanecem disponíveis.';
 });
 trace.addEventListener('click',()=>{
  const key=shock.value,model=select.value;
  const sets={
   investment:model==='institutions'?['rules','investment','productivity','income']:model==='world'?['rules','trade','chains','distribution']:['law','accountability','participation','trust'],
   trust:model==='institutions'?['income','trust','capacity','institutions']:model==='world'?['distribution','states','rules']:['participation','trust','public','authority'],
   rules:model==='institutions'?['institutions','rules','investment','productivity']:model==='world'?['states','rules','trade','chains']:['authority','law','accountability','participation']
  };
  const ids=sets[key]||sets.investment,d=current();
  highlight=d.edges.map((e,i)=>ids.includes(e[0])&&ids.includes(e[1])?i:-1).filter(i=>i>=0);
  render();scenario.textContent='Caminho hipotético destacado: '+ids.map(id=>d.nodes.find(n=>n[0]===id)?.[1]).filter(Boolean).join(' → ')+'. O destaque organiza uma hipótese para investigação; não calcula efeitos nem comprova causalidade.';
 });
 loadCustom(select.value);render();
}

/* 09 — Editorial method flow */
const methodSteps=[
 {name:'Identificação do tema',desc:'Uma investigação começa com uma pergunta delimitada: qual problema merece atenção, por que ele importa e qual é o objeto que será observado?',checks:['Questão de investigação formulada.','Objeto e relevância identificados.','Escopo inicial registrado.']},
 {name:'Delimitação e contextualização',desc:'Definir período, território, atores, conceitos e condições históricas evita generalizações e comparações fora de contexto.',checks:['Recorte temporal e espacial declarado.','Atores e conceitos definidos.','Contexto e limites explicitados.']},
 {name:'Pesquisa documental',desc:'Consultar fontes primárias, obras, estudos acadêmicos, bases de dados e documentos institucionais relevantes ao problema.',checks:['Fontes primárias e secundárias identificadas.','Procedência e autoria registradas.','Dados e documentos organizados.']},
 {name:'Curadoria e verificação',desc:'Examinar autoria, proveniência, consistência, método, atualidade e possíveis limitações de cada fonte.',checks:['Credibilidade e procedência avaliadas.','Dados e citações conferidos.','Incertezas e lacunas registradas.']},
 {name:'Interpretação e comparação',desc:'Confrontar argumentos, interpretações e evidências, distinguindo descrição, inferência, hipótese e crítica.',checks:['Perspectivas concorrentes comparadas.','Evidência separada de interpretação.','Objeções relevantes consideradas.']},
 {name:'Construção editorial',desc:'Organizar a investigação em uma estrutura legível, com imagens, cronologias, diagramas, recursos visuais e referências contextualizadas.',checks:['Arquitetura do conteúdo definida.','Visualizações ligadas ao conteúdo.','Atribuições e referências preparadas.']},
 {name:'Revisão e publicação',desc:'Revisar clareza, coerência, acessibilidade, atribuição, links e integridade antes de disponibilizar o material.',checks:['Revisão editorial concluída.','Fontes e créditos verificados.','Publicação e links testados.']}
];
function initMethod(){
 const root=$('[data-av-experience="editorial-method"]');if(!root)return;
 const name=$('#av-method-name'),desc=$('#av-method-description'),count=$('#av-method-count'),checks=$('#av-method-checks'),progress=$('#av-method-progress');
 $$('[data-method-step]',root).forEach(btn=>btn.addEventListener('click',()=>{const i=+btn.dataset.methodStep,s=methodSteps[i];$$('[data-method-step]',root).forEach(b=>{b.setAttribute('aria-pressed',String(b===btn));b.classList.toggle('is-active',b===btn)});name.textContent=s.name;desc.textContent=s.desc;count.textContent='ETAPA '+String(i+1).padStart(2,'0')+' / 07';checks.innerHTML=s.checks.map(x=>'<li>'+esc(x)+'</li>').join('');progress.style.width=(i/6*100)+'%';}));
 $$('[data-method-step="0"]',root)[0]?.click();
}


/* 10 — Research desk tools for structured study and personal notes. */
function initStudyStudio(){
 const root=$('[data-av-experience="study-studio"]');if(!root)return;
 const one=s=>$(s,root),all=s=>Array.from(root.querySelectorAll(s));
 const tabs=all('[data-studio-tab]'),panels=all('[data-studio-panel]');
 const activate=(button,focus=false)=>{
  const activeId=button.dataset.studioTab;
  tabs.forEach(tab=>{const active=tab===button;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1});
  panels.forEach(panel=>{panel.hidden=panel.dataset.studioPanel!==activeId});
  if(focus)button.focus();
 };
 tabs.forEach((button,index)=>{
  button.addEventListener('click',()=>activate(button));
  button.addEventListener('keydown',event=>{
   let next=index;
   if(event.key==='ArrowRight')next=(index+1)%tabs.length;
   else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;
   else if(event.key==='Home')next=0;
   else if(event.key==='End')next=tabs.length-1;
   else return;
   event.preventDefault();
   activate(tabs[next],true);
  });
 });
 if(tabs[0])activate(tabs[0]);
 const data={
 liberalismo:{name:'Liberalismo',rows:['Direitos individuais, liberdade e limitação do poder.','Instituições constitucionais, garantias e limites jurídicos; correntes divergem sobre o alcance da ação estatal.','Liberdade como proteção de direitos e espaço para escolhas individuais.','Em geral, reconhece a propriedade privada; diverge sobre regulação e distribuição.','Pode subestimar desigualdades estruturais ou condições materiais de liberdade.','John Locke, John Stuart Mill; tradições liberais distintas.']},
 conservadorismo:{name:'Conservadorismo',rows:['Continuidade institucional, prudência e valor das tradições.','Preservação da ordem e reforma gradual; posições variam conforme o contexto.','Associada a deveres, costumes, instituições e limites à mudança abrupta.','Frequentemente vinculada à propriedade e à continuidade social, com variações.','Pode proteger hierarquias existentes ou resistir a reformas necessárias.','Edmund Burke, Michael Oakeshott; tradições conservadoras distintas.']},
 socialismo:{name:'Socialismo',rows:['Igualdade substantiva, cooperação e crítica a relações de exploração.','Varia entre reformas democráticas, planejamento público e transformação estrutural.','Depende também de condições materiais e relações sociais.','Questiona a concentração da propriedade produtiva; propõe formas diversas de propriedade social.','Pode concentrar poder quando instituições de controle e pluralismo são frágeis.','Karl Marx, Rosa Luxemburg; tradições socialistas distintas.']},
 republicanismo:{name:'Republicanismo',rows:['Bem comum, cidadania e liberdade como não dominação.','Leis públicas, controle do poder e participação cívica.','Ser livre é não estar sujeito à vontade arbitrária de outro.','Subordinada a regras públicas e ao interesse cívico, com diferentes leituras.','Pode exigir participação intensa e consenso difícil em sociedades plurais.','Cícero, Maquiavel, Philip Pettit; tradições republicanas distintas.']},
 anarquismo:{name:'Anarquismo',rows:['Autogestão, associação voluntária e crítica à dominação hierárquica.','Questiona ou rejeita o Estado coercitivo; propõe formas descentralizadas.','Liberdade como autonomia e ausência de coerção hierárquica.','Varia entre mutualismo, coletivismo, comunismo libertário e outras correntes.','Enfrenta questões de coordenação, escala, defesa e resolução de conflitos.','Pierre-Joseph Proudhon, Mikhail Bakunin, Piotr Kropotkin.']},
 social_democracia:{name:'Social-democracia',rows:['Combina democracia representativa, direitos sociais e redução das desigualdades.','Estado social, regulação econômica, serviços públicos e negociação coletiva; há variações históricas.','Liberdade requer direitos civis e condições sociais que tornem escolhas efetivas.','Economia de mercado regulada, tributação progressiva e proteção social.','Pode enfrentar limites fiscais, coalizões instáveis e tensão entre redistribuição e competitividade.','Eduard Bernstein, Gøsta Esping-Andersen; tradições social-democratas plurais.']},
 marxismo:{name:'Marxismo',rows:['Crítica da economia política, das relações de classe e das formas históricas de produção.','O Estado é analisado em relação às classes, às relações materiais e às lutas políticas.','Emancipação envolve superar relações de exploração e dominação material.','Analisa propriedade, trabalho assalariado, acumulação e apropriação do excedente.','Correntes divergem sobre estratégia, democracia, transição, Estado e agência política.','Karl Marx, Friedrich Engels, Rosa Luxemburg, Antonio Gramsci.']},
 feminismos:{name:'Feminismos',rows:['Crítica às hierarquias de gênero e às formas interseccionais de dominação.','Examina como leis, Estado, família, trabalho e políticas públicas reproduzem ou contestam desigualdades.','Liberdade envolve autonomia, integridade, voz e condições materiais de participação.','Analisa trabalho remunerado e não remunerado, divisão sexual do trabalho e distribuição de recursos.','Não há uma teoria única: correntes liberais, socialistas, radicais, negras, decoloniais e outras divergem.','Mary Wollstonecraft, Simone de Beauvoir, bell hooks, Angela Davis, Kimberlé Crenshaw.']},
 ecologia_politica:{name:'Ecologia política',rows:['Investiga a distribuição desigual de custos ambientais, recursos e poder decisório.','Combina regulação, governança multinível, justiça ambiental e disputas sobre bens comuns.','Liberdade e segurança são relacionadas à saúde, ao território e às condições ecológicas de vida.','Examina extrativismo, energia, propriedade, transição produtiva e distribuição de riscos ambientais.','Tensões entre crescimento, conservação, justiça distributiva e diferentes escalas de decisão.','Elinor Ostrom, Joan Martínez-Alier, Enrique Leff; abordagens diversas.']},
 democracia_crista:{name:'Democracia-cristã',rows:['Dignidade humana, solidariedade, subsidiariedade e pluralismo democrático.','Estado constitucional e proteção social, com competências distribuídas entre diferentes níveis e organizações.','Liberdade é relacionada à dignidade, à responsabilidade e à participação em comunidades.','Economia social de mercado em algumas tradições; posições variam por país e período.','Pode haver tensões entre princípios religiosos, pluralismo, secularismo e escolhas distributivas.','Jacques Maritain, Luigi Sturzo; tradições político-democráticas cristãs.']}
 };
 const dims=['Ênfase central','Papel do Estado','Concepção de liberdade','Propriedade e economia','Crítica recorrente','Referências de entrada'];
 const a=one('#av-studio-ideology-a'),b=one('#av-studio-ideology-b'),out=one('#av-studio-comparison');
 function compare(){const A=data[a.value],B=data[b.value];out.replaceChildren();const table=document.createElement('table');table.className='av-studio-table';const head=document.createElement('thead'),hr=document.createElement('tr');[ 'Dimensão',A.name,B.name ].forEach(v=>{const th=document.createElement('th');th.textContent=v;hr.append(th)});head.append(hr);table.append(head);const body=document.createElement('tbody');dims.forEach((d,i)=>{const tr=document.createElement('tr');[d,A.rows[i],B.rows[i]].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});body.append(tr)});table.append(body);out.append(table)}
 a.addEventListener('change',compare);b.addEventListener('change',compare);compare();
 const topic=one('#av-studio-topic'),scope=one('#av-studio-scope'),op=one('#av-studio-operation'),unit=one('#av-studio-unit'),design=one('#av-studio-design'),evidenceType=one('#av-studio-evidence-type'),qout=one('#av-studio-question-output');
 function question(){
  const t=topic.value.trim(),s=scope.value.trim();
  if(!t){qout.textContent='Preencha um tema para construir uma pergunta de pesquisa.';return;}
  const lead={describe:'Como se caracteriza ',explain:'Quais mecanismos e condições ajudam a explicar ',compare:'Em que convergem e divergem ',interpret:'Que sentidos, disputas e enquadramentos estruturam ',evaluate:'Em que medida as evidências permitem avaliar ',trace:'Por quais etapas e mecanismos se desenvolve '};
  const subject=unit.options[unit.selectedIndex]?.textContent||'Unidade ainda não definida';
  const strategy=design.options[design.selectedIndex]?.textContent||'Estratégia ainda não definida';
  const evidence=evidenceType.options[evidenceType.selectedIndex]?.textContent||'Evidência ainda não definida';
  qout.textContent=lead[op.value]+t+(s?' no recorte '+s:'')+'? Unidade de análise: '+subject+'. Estratégia: '+strategy+'. Evidência prioritária: '+evidence+'.';
 }
 [topic,scope,op,unit,design,evidenceType].forEach(x=>x.addEventListener('input',question));
 [op,unit,design,evidenceType].forEach(x=>x.addEventListener('change',question));
 const storageKey='avanty-research-notes-v1',status=one('#av-note-status'),list=one('#av-note-list'),noteTitle=one('#av-note-title'),noteBody=one('#av-note-body');let notes=[];
 try{const v=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(v))notes=v.filter(n=>n&&typeof n.title==='string'&&typeof n.body==='string').slice(0,100)}catch(e){}
 function persist(){try{localStorage.setItem(storageKey,JSON.stringify(notes));status.textContent=notes.length+' nota(s) armazenada(s) neste navegador.'}catch(e){status.textContent='Armazenamento local indisponível ou cheio.'}}
 function renderNotes(){list.replaceChildren();if(!notes.length){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='Seu caderno ainda está vazio.';list.append(p);return}notes.forEach((n,i)=>{const art=document.createElement('article');art.className='av-studio-note';const h=document.createElement('h4');h.textContent=n.title;const p=document.createElement('p');p.textContent=n.body;const sm=document.createElement('small');sm.textContent=n.date||'Nota local';const del=document.createElement('button');del.type='button';del.className='av-studio-delete';del.textContent='Excluir';del.setAttribute('aria-label','Excluir nota '+n.title);del.addEventListener('click',()=>{notes.splice(i,1);persist();renderNotes()});art.append(h,p,sm,del);list.append(art)})}
 function makeLocalId(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)}
 function addNote(title,body){const v=String(body||'').trim();if(!v){status.textContent='Não há conteúdo para salvar.';return}notes.unshift({id:makeLocalId('note'),title:String(title||'Nota de pesquisa').slice(0,100),body:v.slice(0,12000),date:new Date().toLocaleString('pt-BR')});notes=notes.slice(0,100);persist();renderNotes();status.textContent='Nota salva localmente.'}
 let migratedNoteIds=false;notes.forEach(n=>{if(!n.id){n.id=makeLocalId('note');migratedNoteIds=true}});if(migratedNoteIds)persist();
 one('#av-studio-save-question').addEventListener('click',()=>{if(!topic.value.trim()){topic.focus();return}addNote('Pergunta de pesquisa',qout.textContent)});
 const refOut=one('#av-ref-output'),refType=one('#av-ref-type');
 const refIds=['surname','name','title','edition','city','publisher','year','editor','container','volume','number','pages','period','degree','institution','doi','url','accessdate'];
 const refValue=id=>one('#av-ref-'+id).value.trim();
 function setReferenceFields(){const type=refType.value;all('[data-ref-field]').forEach(label=>{label.hidden=!label.dataset.refField.split(/\s+/).includes(type);});refOut.textContent='Preencha os elementos essenciais do tipo de documento selecionado.';}
 function reference(){
  const v=Object.fromEntries(refIds.map(id=>[id,refValue(id)])),author=v.surname?(v.surname.toLocaleUpperCase('pt-BR')+(v.name?', '+v.name:'')):'',year=v.year;
  const required={book:['surname','title','city','publisher','year'],chapter:['surname','title','editor','container','city','publisher','year'],article:['surname','title','container','year'],thesis:['surname','title','year','degree','institution','city'],online:['title','url','accessdate'],report:['institution','title','city','publisher','year']}[refType.value]||[];
  const missing=required.filter(id=>!v[id]);if(refType.value==='online'&&!author&&!v.institution)missing.unshift('autor ou instituição');
  if(missing.length){refOut.textContent='Faltam elementos essenciais: '+missing.join(', ')+'.';return '';}
  if(refType.value==='online'&&!/^https?:\/\//i.test(v.url)){refOut.textContent='Informe um endereço eletrônico válido iniciado por http:// ou https://.';return '';}
  const edition=v.edition?(v.edition.replace(/\.?$/,'')+'. ed. '):'';let result='';
  if(refType.value==='book')result=author+'. '+v.title+'. '+edition+v.city+': '+v.publisher+', '+year+'.';
  if(refType.value==='chapter')result=author+'. '+v.title+'. In: '+v.editor+' (org.). '+v.container+'. '+v.city+': '+v.publisher+', '+year+'.'+(v.pages?' p. '+v.pages+'.':'');
  if(refType.value==='article')result=author+'. '+v.title+'. '+v.container+(v.city?', '+v.city:'')+(v.volume?', v. '+v.volume:'')+(v.number?', n. '+v.number:'')+(v.pages?', p. '+v.pages:'')+(v.period?', '+v.period:'')+', '+year+'.'+(v.doi?' DOI: '+v.doi+'.':'');
  if(refType.value==='thesis')result=author+'. '+v.title+'. '+year+'. '+v.degree+' – '+v.institution+', '+v.city+', '+year+'.';
  if(refType.value==='online'){const responsibility=author||v.institution.toLocaleUpperCase('pt-BR');result=responsibility+'. '+v.title+'.'+(v.container?' '+v.container+',':'')+(year?' '+year+'.':'')+' Disponível em: '+v.url+'. Acesso em: '+v.accessdate+'.'+(v.doi?' DOI: '+v.doi+'.':'');}
  if(refType.value==='report')result=v.institution.toLocaleUpperCase('pt-BR')+'. '+v.title+'. '+v.city+': '+v.publisher+', '+year+'.';
  return result.replace(/\s+/g,' ').trim();
 }
 function renderReference(){const value=reference();if(value)refOut.textContent=value;}
 refType.addEventListener('change',setReferenceFields);refIds.forEach(id=>one('#av-ref-'+id).addEventListener('input',renderReference));setReferenceFields();
 one('#av-ref-copy').addEventListener('click',async()=>{const value=reference();if(!value)return;refOut.textContent=value;try{await navigator.clipboard.writeText(value);refOut.textContent='Referência copiada: '+value;}catch(error){refOut.textContent=value+' — selecione para copiar.';}});
 one('#av-ref-save').addEventListener('click',()=>{const value=reference();if(value)addNote('Referência bibliográfica',value);});
 one('#av-note-save').addEventListener('click',()=>{if(!noteBody.value.trim()){noteBody.focus();status.textContent='Escreva uma anotação antes de salvar.';return}addNote(noteTitle.value.trim()||'Nota de pesquisa',noteBody.value);noteTitle.value='';noteBody.value=''});
 one('#av-note-export').addEventListener('click',()=>{if(!notes.length){status.textContent='Não há notas para exportar.';return}const content=notes.map(n=>n.title+'\n'+(n.date||'')+'\n\n'+n.body).join('\n\n------------------------\n\n');const blob=new Blob(['\uFEFF'+content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='avanty-caderno-de-pesquisa.txt';document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url)});
 one('#av-note-clear').addEventListener('click',()=>{if(!notes.length||!confirm('Apagar todas as notas salvas neste navegador?'))return;notes=[];persist();renderNotes()});persist();renderNotes();

 const exportMarkdown=(filename,content)=>{
  const blob=new Blob(['\uFEFF'+content],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
 };
 const briefFields=[
  ['Pergunta central','#av-brief-question'],['Contexto e recorte','#av-brief-context'],
  ['Principais achados','#av-brief-findings'],['Evidências e fontes','#av-brief-evidence'],
  ['Limites e incertezas','#av-brief-limits'],['Implicações e próximos passos','#av-brief-next']
 ];
 function buildBrief(){
  const title=one('#av-brief-title').value.trim()||'Briefing estratégico';
  const question=one('#av-brief-question').value.trim();
  if(!question){one('#av-brief-preview').textContent='Registre a pergunta central antes de gerar o briefing.';one('#av-brief-question').focus();return '';}
  const parts=['# '+title,'','> Documento de trabalho estruturado a partir das informações registradas pelo pesquisador.',''];
  briefFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Nota metodológica:** a estrutura organiza registros do usuário; não substitui verificação documental, análise de fontes ou revisão crítica.');
  const result=parts.join('\n');one('#av-brief-preview').textContent=result;return result;
 }
 one('#av-brief-generate').addEventListener('click',buildBrief);
 one('#av-brief-save').addEventListener('click',()=>{const result=buildBrief();if(result)addNote('Briefing estratégico — '+(one('#av-brief-title').value.trim()||'sem título'),result)});
 one('#av-brief-export').addEventListener('click',()=>{const result=buildBrief();if(result)exportMarkdown('avanty-briefing-estrategico.md',result)});
 const hypothesisFields=[
  ['Hipótese ou proposição','#av-hypothesis-claim'],['Fator explicativo','#av-hypothesis-cause'],
  ['Resultado a compreender','#av-hypothesis-outcome'],['Mecanismo proposto','#av-hypothesis-mechanism'],
  ['Explicação alternativa','#av-hypothesis-alternative'],['Indicadores e evidências','#av-hypothesis-evidence'],
  ['Limitações e riscos de inferência','#av-hypothesis-limits']
 ];
 function buildHypothesis(){
  const claim=one('#av-hypothesis-claim').value.trim();
  if(!claim){one('#av-hypothesis-preview').textContent='Escreva a proposição que deseja examinar.';one('#av-hypothesis-claim').focus();return '';}
  const parts=['# Matriz de hipótese','','> Proposição provisória para investigação. Não constitui conclusão empírica.',''];
  hypothesisFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Cautela inferencial:** associação estatística, sequência temporal ou plausibilidade teórica, isoladamente, não demonstram causalidade.');
  const result=parts.join('\n');one('#av-hypothesis-preview').textContent=result;return result;
 }
 one('#av-hypothesis-generate').addEventListener('click',buildHypothesis);
 one('#av-hypothesis-save').addEventListener('click',()=>{const result=buildHypothesis();if(result)addNote('Matriz de hipótese',result)});
 one('#av-hypothesis-export').addEventListener('click',()=>{const result=buildHypothesis();if(result)exportMarkdown('avanty-matriz-de-hipotese.md',result)});
 const collectionKey='avanty-research-collections-v1';let collections=[],activeCollectionId='';
 try{const stored=JSON.parse(localStorage.getItem(collectionKey)||'[]');if(Array.isArray(stored))collections=stored.filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.noteIds)).slice(0,100);}catch(e){}
 function saveCollections(){try{localStorage.setItem(collectionKey,JSON.stringify(collections));return true}catch(e){one('#av-collection-status').textContent='Não foi possível salvar coleções neste navegador.';return false}}
 function renderCollections(){
  const collectionSelect=one('#av-collection-select'),noteSelect=one('#av-collection-note-select'),list=one('#av-collection-list');
  const previous=activeCollectionId||collectionSelect.value;
  collectionSelect.replaceChildren();
  const empty=document.createElement('option');empty.value='';empty.textContent=collections.length?'Selecione uma coleção':'Nenhuma coleção criada';collectionSelect.append(empty);
  collections.forEach(c=>{const option=document.createElement('option');option.value=c.id;option.textContent=c.name;collectionSelect.append(option)});
  activeCollectionId=collections.some(c=>c.id===previous)?previous:(collections[0]?.id||'');
  collectionSelect.value=activeCollectionId;
  const active=collections.find(c=>c.id===activeCollectionId);
  noteSelect.replaceChildren();
  const available=active?notes.filter(n=>!active.noteIds.includes(n.id)):[];
  const notePlaceholder=document.createElement('option');notePlaceholder.value='';notePlaceholder.textContent=available.length?'Selecione uma nota':'Sem notas disponíveis para adicionar';noteSelect.append(notePlaceholder);
  available.forEach(n=>{const option=document.createElement('option');option.value=n.id;option.textContent=n.title;noteSelect.append(option)});
  list.replaceChildren();
  if(!active){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='As coleções ajudam a reunir notas por tema, projeto ou percurso de leitura.';list.append(p);}
  else{
   const linked=active.noteIds.map(id=>notes.find(n=>n.id===id)).filter(Boolean);
   if(!linked.length){const p=document.createElement('p');p.className='av-studio-empty';p.textContent='Esta coleção ainda não contém notas.';list.append(p);}
   linked.forEach(note=>{
    const article=document.createElement('article');article.className='av-studio-collection-item';
    const heading=document.createElement('strong');heading.textContent=note.title;
    const preview=document.createElement('p');preview.textContent=note.body.slice(0,260)+(note.body.length>260?'…':'');
    const remove=document.createElement('button');remove.type='button';remove.className='av-studio-delete';remove.textContent='Remover da coleção';remove.addEventListener('click',()=>{active.noteIds=active.noteIds.filter(id=>id!==note.id);saveCollections();renderCollections()});
    article.append(heading,preview,remove);list.append(article);
   });
  }
  one('#av-collection-add-note').disabled=!active||!available.length;
  one('#av-collection-export').disabled=!active;
  one('#av-collection-delete').disabled=!active;
 }
 one('#av-collection-create').addEventListener('click',()=>{
  const field=one('#av-collection-name'),name=field.value.trim();
  if(name.length<2){one('#av-collection-status').textContent='Informe um nome com pelo menos dois caracteres.';field.focus();return;}
  if(collections.length>=100){one('#av-collection-status').textContent='Limite local de 100 coleções atingido.';return;}
  const item={id:makeLocalId('collection'),name:name.slice(0,80),created:new Date().toLocaleString('pt-BR'),noteIds:[]};
  collections.unshift(item);activeCollectionId=item.id;
  if(saveCollections()){field.value='';one('#av-collection-status').textContent='Coleção criada neste navegador.';renderCollections();}
 });
 one('#av-collection-select').addEventListener('change',()=>{activeCollectionId=one('#av-collection-select').value;renderCollections()});
 one('#av-collection-add-note').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value),noteId=one('#av-collection-note-select').value;
  if(!active||!noteId){one('#av-collection-status').textContent='Selecione uma coleção e uma nota.';return;}
  if(!notes.some(n=>n.id===noteId)){one('#av-collection-status').textContent='A nota selecionada não está mais disponível.';return;}
  if(!active.noteIds.includes(noteId))active.noteIds.push(noteId);
  if(saveCollections()){one('#av-collection-status').textContent='Nota adicionada à coleção.';renderCollections();}
 });
 one('#av-collection-delete').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value);
  if(!active||!confirm('Excluir a coleção “'+active.name+'”? As notas originais não serão apagadas.'))return;
  collections=collections.filter(c=>c.id!==active.id);activeCollectionId=collections[0]?.id||'';
  if(saveCollections()){one('#av-collection-status').textContent='Coleção excluída. As notas originais foram preservadas.';renderCollections();}
 });
 one('#av-collection-export').addEventListener('click',()=>{
  const active=collections.find(c=>c.id===one('#av-collection-select').value);if(!active)return;
  const linked=active.noteIds.map(id=>notes.find(n=>n.id===id)).filter(Boolean);
  const content=['# '+active.name,'','Coleção local AVANTY · '+(active.created||''),'',...linked.flatMap(n=>['## '+n.title,'',n.body,'','---',''])].join('\n');
  exportMarkdown('avanty-colecao-'+active.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.md',content);
  one('#av-collection-status').textContent=linked.length+' nota(s) incluídas na exportação.';
 });
 renderCollections();


 const reportFields=[
  ['Síntese executiva','#av-report-summary'],['Questão e objetivos','#av-report-question'],
  ['Método e fontes','#av-report-method'],['Evidências e resultados','#av-report-evidence'],
  ['Análise e interpretação','#av-report-analysis'],['Conclusões e implicações','#av-report-conclusion'],
  ['Limitações e questões em aberto','#av-report-limits'],['Referências e documentos','#av-report-references']
 ];
 function buildAnalyticalReport(){
  const title=one('#av-report-title').value.trim()||'Relatório analítico';
  const question=one('#av-report-question').value.trim();
  if(!question){one('#av-report-preview').textContent='Registre a questão central e os objetivos antes de construir o relatório.';one('#av-report-question').focus();return '';}
  const parts=['# '+title,'','> Relatório estruturado a partir dos registros do pesquisador. Não representa validação independente das fontes ou dos resultados.','', '**Data de elaboração:** '+new Date().toLocaleDateString('pt-BR'),''];
  reportFields.forEach(([label,selector])=>{const value=one(selector).value.trim();if(value)parts.push('## '+label,'',value,'');});
  parts.push('---','','**Nota de integridade:** afirmações, dados e referências devem ser conferidos com as fontes originais. A estrutura não substitui revisão metodológica nem verificação documental.');
  const result=parts.join('\n');one('#av-report-preview').textContent=result;return result;
 }
 one('#av-report-generate').addEventListener('click',buildAnalyticalReport);
 one('#av-report-save').addEventListener('click',()=>{const result=buildAnalyticalReport();if(result)addNote('Relatório analítico — '+(one('#av-report-title').value.trim()||'sem título'),result)});
 one('#av-report-export').addEventListener('click',()=>{const result=buildAnalyticalReport();if(result)exportMarkdown('avanty-relatorio-analitico.md',result)});

 // Comparative country profiles use the same four World Bank indicators as the Observatory.
 const profileRoot=one('[data-studio-panel="country-profile"]');
 const profileRun=one('#av-country-profile-run'),profileStatus=one('#av-country-profile-status');
 const profileStart=one('#av-country-profile-start'),profileResult=one('#av-country-profile-results');
 const profileExport=one('#av-country-profile-export'),profileUpdated=one('#av-country-profile-updated');
 const profileCountries=all('#av-country-profile-countries input[type="checkbox"]');
 const profileMaxYear=new Date().getUTCFullYear();let profileSequence=0,latestProfile=null;
 profileStart.max=String(profileMaxYear);if(Number(profileStart.value)>profileMaxYear)profileStart.value=String(profileMaxYear);
 const formatProfileValue=(value,meta)=>meta.unit==='USD'
  ?(Number(value)/meta.scale).toLocaleString('pt-BR',{maximumFractionDigits:meta.digits})+meta.suffix
  :Number(value).toLocaleString('pt-BR',{maximumFractionDigits:meta.digits})+meta.suffix;
 function invalidateProfile(){
  profileSequence++;latestProfile=null;profileExport.disabled=true;profileRun.disabled=false;
  if(!profileRun.disabled)profileStatus.textContent='Filtros alterados. Consulte novamente para atualizar o perfil.';
 }
 async function loadCountryProfile(){
  const sequence=++profileSequence,codes=profileCountries.filter(input=>input.checked).map(input=>input.value);
  const startYear=Number(profileStart.value);
  if(!codes.length){profileStatus.textContent='Selecione pelo menos uma economia.';return;}
  if(!Number.isInteger(startYear)||startYear<1960||startYear>profileMaxYear){profileStatus.textContent='Informe um ano inicial entre 1960 e '+profileMaxYear+'.';return;}
  latestProfile=null;profileExport.disabled=true;profileRun.disabled=true;
  profileStatus.textContent='Consultando as séries oficiais do Banco Mundial…';profileResult.replaceChildren();
  const selected=Object.entries(indicators);
  const settled=await Promise.allSettled(selected.map(async([indicatorCode,meta])=>{
   const url='https://api.worldbank.org/v2/country/'+codes.join(';')+'/indicator/'+encodeURIComponent(indicatorCode)+'?format=json&date='+startYear+':'+profileMaxYear+'&per_page=1000';
   const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});
   if(!response.ok)throw new Error(meta.label+' · HTTP '+response.status);
   const payload=await response.json();
   if(!Array.isArray(payload)||!Array.isArray(payload[1]))throw new Error(meta.label+' · formato de resposta inválido');
   const metadata=payload[0]||{};
   const rows=payload[1].filter(row=>row.value!==null&&Number.isFinite(Number(row.value)));
   const countryData=codes.map(code=>{
    const series=rows.filter(row=>row.countryiso3code===code)
     .map(row=>({year:Number(row.date),value:Number(row.value)}))
     .sort((a,b)=>b.year-a.year);
    return {code,name:(economies[code]||code),series,latest:series[0]||null};
   });
   return {indicatorCode,meta,metadata,countryData,rows};
  }));
  if(sequence!==profileSequence)return;
  const successes=settled.filter(item=>item.status==='fulfilled').map(item=>item.value);
  const failures=settled.filter(item=>item.status==='rejected').map(item=>item.reason?.message||'Falha ao consultar um indicador');
  const records=[];
  successes.forEach(result=>{
   result.countryData.forEach(country=>{
    country.series.forEach(point=>records.push({
     country:country.name,code:country.code,indicator:result.meta.label,
     indicatorCode:result.indicatorCode,year:point.year,value:point.value,
     unit:result.meta.unit,source:'Banco Mundial · World Development Indicators',
     lastUpdated:result.metadata.lastupdated||''
    }));
   });
   const card=document.createElement('article');card.className='av-country-profile-metric';
   const heading=document.createElement('h4');heading.textContent=result.meta.label;card.append(heading);
   const table=document.createElement('table');table.className='av-studio-table';
   const thead=document.createElement('thead'),headRow=document.createElement('tr');
   ['Economia','Ano mais recente','Valor'].forEach(label=>{const th=document.createElement('th');th.textContent=label;headRow.append(th)});
   thead.append(headRow);table.append(thead);
   const tbody=document.createElement('tbody');
   result.countryData.forEach(country=>{
    const row=document.createElement('tr');
    const name=document.createElement('td');name.textContent=country.name;
    const year=document.createElement('td');year.textContent=country.latest?String(country.latest.year):'Sem observação';
    const value=document.createElement('td');value.textContent=country.latest?formatProfileValue(country.latest.value,result.meta):'—';
    row.append(name,year,value);tbody.append(row);
   });
   table.append(tbody);card.append(table);
   if(result.metadata.lastupdated){const note=document.createElement('small');note.className='av-country-profile-source';note.textContent='Atualização informada pela fonte: '+result.metadata.lastupdated;card.append(note);}
   profileResult.append(card);
  });
  if(!successes.length){
   profileStatus.textContent='Não foi possível carregar os indicadores. Verifique a conexão e tente novamente.';
   profileRun.disabled=false;return;
  }
  latestProfile={records,successCount:successes.length,failed:failures};
  profileExport.disabled=!records.length;
  profileStatus.textContent=successes.length+'/4 indicadores consultados · '+records.length+' observações oficiais no intervalo '+startYear+'–'+profileMaxYear+'.';
  const dates=[...new Set(successes.map(x=>x.metadata.lastupdated).filter(Boolean))];
  profileUpdated.textContent=dates.length?'Atualização informada pela fonte: '+dates.join(' · '):'A fonte não informou a data de atualização.';
  if(failures.length){const note=document.createElement('p');note.className='av-studio-note-status';note.textContent='Indicadores indisponíveis nesta consulta: '+failures.join(' | ');profileResult.append(note);}
  profileRun.disabled=false;
 }
 profileRun.addEventListener('click',loadCountryProfile);
 [...profileCountries,profileStart].forEach(control=>control.addEventListener('change',invalidateProfile));
 profileExport.addEventListener('click',()=>{
  if(!latestProfile||!latestProfile.records.length){profileStatus.textContent='Consulte uma série antes de exportar.';return;}
  const rows=[['Economia','Código ISO3','Indicador','Código do indicador','Ano','Valor original','Unidade','Fonte','Última atualização da base']];
  latestProfile.records.forEach(row=>rows.push([row.country,row.code,row.indicator,row.indicatorCode,row.year,row.value,row.unit,row.source,row.lastUpdated]));
  const csv=rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='avanty-perfis-comparativos-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  profileStatus.textContent='Ficha exportada com '+latestProfile.records.length+' observações oficiais.';
 });

 const clock=one('#av-focus-clock'),focusStatus=one('#av-focus-status'),toggle=one('#av-focus-toggle'),reset=one('#av-focus-reset'),presets=all('[data-focus-minutes]');let duration=1500,remaining=duration,interval=0,deadline=0;
 const format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');function draw(){clock.textContent=format(remaining)}
 function stop(label){if(interval)clearInterval(interval);interval=0;toggle.textContent=remaining===0?'Concluído':'Continuar sessão';if(label)focusStatus.textContent=label}
 function tick(){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));draw();if(!remaining)stop('Sessão concluída. Faça uma pausa antes do próximo ciclo.')}
 toggle.addEventListener('click',()=>{if(interval){stop('Sessão pausada.');return}if(!remaining)remaining=duration;deadline=Date.now()+remaining*1000;toggle.textContent='Pausar';focusStatus.textContent='Concentração em andamento';interval=setInterval(tick,250)});
 reset.addEventListener('click',()=>{stop('Pronto para começar');remaining=duration;toggle.textContent='Iniciar sessão';draw()});
 presets.forEach(btn=>btn.addEventListener('click',()=>{if(interval)clearInterval(interval);interval=0;duration=Number(btn.dataset.focusMinutes)*60;remaining=duration;toggle.textContent='Iniciar sessão';focusStatus.textContent='Duração ajustada';presets.forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));draw()}));draw();
}


async function initPoliticalArchive(){
 const root=document.querySelector('[data-av-experience="political-archive"]');
 if(!root)return;
 let catalog=null, creditManifest=null;
 const results=root.querySelector('#av-political-results');
 const search=root.querySelector('#av-political-search');
 const kind=root.querySelector('#av-political-kind');
 const summary=root.querySelector('#av-political-summary');
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const safeUrl=value=>{const s=String(value||'').trim();return /^https:\/\/[^\s"'<>]+$/i.test(s)?s:'';};
 const normalizeImages=manifest=>{
  if(Array.isArray(manifest))return manifest;
  if(Array.isArray(manifest?.images))return manifest.images;
  if(Array.isArray(manifest?.items))return manifest.items;
  if(manifest?.images&&typeof manifest.images==='object')return Object.entries(manifest.images).map(([id,v])=>({id,...v}));
  return [];
 };
 const imageCard=item=>{
  if(!item.imageId||!creditManifest)return '';
  const record=creditManifest.find(x=>x.id===item.imageId||x.key===item.imageId||x.imageId===item.imageId);
  if(!record)return '';
  const src=safeUrl(record.url||record.src||record.originalUrl||record.thumbnailUrl);
  const license=safeUrl(record.licenseUrl||record.license_url||record.license?.url);
  const creator=record.creator||record.author||record.credit||record.attribution||'Crédito não informado';
  const licenseName=record.licenseName||record.license?.name||record.license||'Licença conforme manifesto';
  if(!src||!license)return '';
  return '<figure class="av-political-image"><img loading="lazy" src="'+esc(src)+'" alt="'+esc(item.title||item.name||'Imagem de referência')+'"><figcaption>'+esc(creator)+' · <a href="'+esc(license)+'" target="_blank" rel="noopener noreferrer">'+esc(licenseName)+'</a></figcaption></figure>';
 };
 const sourceMap=()=>Object.fromEntries((catalog?.sources||[]).map(x=>[x.id,x]));
 const references=(ids,map)=>{
  const rows=(ids||[]).map(id=>map[id]).filter(Boolean);
  if(!rows.length)return '<p class="av-political-no-source">Referência específica ainda não catalogada.</p>';
  return '<ul class="av-political-sources">'+rows.map(source=>{
   const url=safeUrl(source.url), verified=source.status==='verified';
   return '<li><span class="av-political-source-status '+(verified?'is-verified':'is-review')+'">'+(verified?'VERIFICADA':'EM REVISÃO')+'</span>'+
    (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title)+'</a>':'<span>'+esc(source.title)+'</span>')+
    '<small>'+esc(source.institution)+' · '+esc(source.year||source.date||'s.d.')+' · '+esc(source.kind||source.type||'referência')+'</small>'+
    (source.notes?'<small>'+esc(source.notes)+'</small>':'')+'</li>';
  }).join('')+'</ul>';
 };
 const fieldRows=[
  ['Contexto','context'],['Causas estruturais','structuralCauses'],['Fatores imediatos','immediateFactors'],['Atores','actors'],
  ['Desenvolvimento','development'],['Consequências institucionais','institutionalConsequences'],
  ['Consequências econômico-sociais','economicSocialConsequences'],['Debates e limites interpretativos','interpretiveDebates'],
  ['Definição','definition'],['Origem e evolução','originEvolution'],['Interpretações','interpretations'],
  ['Mecanismo','mechanism'],['Pontos fortes','advantages'],['Limites','limits'],['Reivindicações','claims'],
  ['Organizações','organizations'],['Debates internos','debates'],['Resultados','outcomes'],['Crítica','critique']
 ];
 const valueHtml=value=>Array.isArray(value)?'<ul>'+value.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':esc(value);
 const card=(item,map)=>{
  const heading=item.title||item.name||'Registro sem título';
  const meta=[item.date||item.years||item.period,item.region||item.location,item.field||item.jurisdiction].filter(Boolean).join(' · ');
  const intro=item.context||item.summary||item.definition||item.politicalRelevance||'';
  const sections=fieldRows.filter(([,key])=>item[key]!==undefined&&item[key]!==null&&item[key]!=='').map(([label,key])=>'<section><h4>'+label+'</h4><div>'+valueHtml(item[key])+'</div></section>').join('');
  const works=item.works?.length?'<section><h4>Obras de referência</h4>'+valueHtml(item.works)+'</section>':'';
  const docs=item.documents?.length?'<section><h4>Documentos relacionados</h4>'+valueHtml(item.documents)+'</section>':'';
  const link=safeUrl(item.fullTextUrl)?'<p class="av-political-primary-link"><a href="'+esc(item.fullTextUrl)+'" target="_blank" rel="noopener noreferrer">Abrir documento ou registro ↗</a></p>':'';
  return '<article class="av-political-card"><div class="av-political-card-meta">'+esc(meta)+'</div><h3>'+esc(heading)+'</h3>'+
   (intro?'<p class="av-political-card-summary">'+esc(intro)+'</p>':'')+imageCard(item)+
   '<details class="av-political-details"><summary>Contexto, conteúdo e referências</summary>'+sections+works+docs+link+
   '<section><h4>Fontes e procedência</h4>'+references(item.references,map)+'</section></details></article>';
 };
 const collections={
  world:()=>catalog.timelines.world.flatMap(p=>p.events.map(e=>({...e,periodName:p.name,periodRange:p.range,periodSummary:p.summary}))),
  brazil:()=>catalog.timelines.brazil.flatMap(p=>p.events.map(e=>({...e,periodName:p.name,periodRange:p.range,periodSummary:p.summary}))),
  thinkers:()=>catalog.thinkers,theories:()=>catalog.theories,concepts:()=>catalog.concepts,documents:()=>catalog.documents,
  movements:()=>catalog.movements,institutions:()=>catalog.institutions,sources:()=>catalog.sources
 };
 const labels={world:'História universal',brazil:'História do Brasil',thinkers:'Pensadores',theories:'Correntes e teorias',concepts:'Conceitos políticos',documents:'Documentos e tratados',movements:'Movimentos sociais',institutions:'Sistemas e instituições',sources:'Fontes e referências'};
 const render=()=>{
  if(!catalog)return;
  const map=sourceMap(), selected=kind.value, q=fold(search.value.trim());
  const all=collections[selected]||(()=>[]);
  const rows=all(), filtered=rows.filter(item=>!q||fold(JSON.stringify(item)).includes(q));
  summary.textContent=filtered.length+' registro(s) · '+labels[selected]+' · '+(rows.length-filtered.length)+' fora do recorte';
  if(!filtered.length){results.innerHTML='<p class="av-political-empty">Nenhum registro corresponde à pesquisa. Experimente outro termo ou coleção.</p>';return;}
  if(selected==='world'||selected==='brazil'){
   const groups=new Map();
   filtered.forEach(item=>{const k=item.periodName||'Período';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item);});
   results.innerHTML=[...groups.entries()].map(([name,items])=>'<section class="av-political-period"><div class="av-political-period-heading"><span>'+esc(items[0].periodRange||'')+'</span><h3>'+esc(name)+'</h3><p>'+esc(items[0].periodSummary||'')+'</p></div><div class="av-political-grid">'+items.map(x=>card(x,map)).join('')+'</div></section>').join('');
  }else results.innerHTML='<div class="av-political-grid">'+filtered.map(x=>card(x,map)).join('')+'</div>';
 };
 const params=new URLSearchParams(window.location.search);
 const initial=params.get('arquivo');
 if(initial&&collections[initial])kind.value=initial;
 search.addEventListener('input',render);
 kind.addEventListener('change',render);
 try{
  const response=await fetch('/data/political-catalog.json',{credentials:'same-origin',cache:'no-cache'});
  if(!response.ok)throw new Error('Catálogo HTTP '+response.status);
  const loaded=await response.json();
  if(!loaded.meta||!Array.isArray(loaded.sources)||!loaded.timelines)throw new Error('Estrutura do catálogo inválida');
  const sourceIds=new Set(loaded.sources.map(x=>x.id));
  for(const side of ['world','brazil'])for(const p of loaded.timelines[side]||[])for(const item of p.events||[])for(const ref of item.references||[])if(!sourceIds.has(ref))throw new Error('Referência ausente em '+item.id);
  catalog=loaded;
  try{
   const imgResponse=await fetch('/assets/avanty-image-credits.json',{credentials:'same-origin',cache:'no-cache'});
   if(imgResponse.ok)creditManifest=normalizeImages(await imgResponse.json());
  }catch(_){}
  render();
 }catch(error){
  summary.textContent='O catálogo não pôde ser carregado.';
  results.innerHTML='<p class="av-political-empty">Falha ao carregar o arquivo. O restante da Biblioteca continua disponível. '+esc(error.message)+'</p>';
 }
}

function initAll(){initHomeAtlas();initConstellation();initTimeline();initPoliticalArchive();initTrilogy();initDilemmas();initAuthorCompare();initSystems();initMethod();initStudyStudio();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll,{once:true});else initAll();
})();