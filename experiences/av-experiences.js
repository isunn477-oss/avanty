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
 const atlasVisuals={
  philosophy:{src:'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Raphael_School_of_Athens.jpg/1280px-Raphael_School_of_Athens.jpg',alt:'A Escola de Atenas, afresco de Rafael que reúne filósofos da Antiguidade.',title:'Rafael · A Escola de Atenas',credit:'1509–1511 · afresco · domínio público',page:'https://commons.wikimedia.org/wiki/File:Raphael_School_of_Athens.jpg'},
  theories:{src:'https://upload.wikimedia.org/wikipedia/commons/2/21/Eug%C3%A8ne_Delacroix_-_Liberty_Leading_the_People_%2828th_July_1830%29_-_WGA6177.jpg',alt:'A Liberdade guiando o povo, de Eugène Delacroix, pintura sobre a Revolução de Julho de 1830.',title:'Eugène Delacroix · A Liberdade guiando o povo',credit:'1830 · pintura · domínio público',page:'https://commons.wikimedia.org/wiki/File:Eug%C3%A8ne_Delacroix_-_Liberty_Leading_the_People_(28th_July_1830)_-_WGA6177.jpg'},
  economy:{src:'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Eisenwalzwerk_%28Moderne_Cyklopen%29_-_Adolf_Friedrich_Erdmann_von_Menzel_%28Alte_Nationalgalerie%29.jpg/1280px-Eisenwalzwerk_%28Moderne_Cyklopen%29_-_Adolf_Friedrich_Erdmann_von_Menzel_%28Alte_Nationalgalerie%29.jpg',alt:'Trabalhadores em uma siderúrgica, na pintura de Adolf von Menzel.',title:'Adolf von Menzel · A usina de laminagem de ferro',credit:'1872–1875 · pintura · domínio público',page:'https://commons.wikimedia.org/wiki/File:Eisenwalzwerk_(Moderne_Cyklopen)_-_Adolf_Friedrich_Erdmann_von_Menzel_(Alte_Nationalgalerie).jpg'},
  institutions:{src:'https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace_of_Westminster.png',alt:'Gravura arquitetônica do Palácio de Westminster, sede do Parlamento britânico.',title:'Palácio de Westminster · arquitetura parlamentar',credit:'Gravura publicada em 1911 · domínio público',page:'https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace_of_Westminster.png'},
  democracy:{src:'https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Assembleia_Constituinte_%2837023751884%29.jpg/1280px-Assembleia_Constituinte_%2837023751884%29.jpg',alt:'Plenário da Assembleia Nacional Constituinte brasileira na votação do texto constitucional, em 22 de setembro de 1988.',title:'Arquivo do Senado Federal · Assembleia Constituinte',credit:'22 set. 1988 · Foto: Arquivo/Senado Federal · CC BY 2.0',page:'https://commons.wikimedia.org/wiki/File:Assembleia_Constituinte_(37023751884).jpg'},
  world:{src:'https://commons.wikimedia.org/wiki/Special:FilePath/16th%20century%20Portuguese%20Spanish%20trade%20routes.png?width=1280',alt:'Mapa das rotas oceânicas portuguesas e espanholas no século XVI, mostrando circulação comercial e projeção de poder.',title:'Cartografia histórica · rotas oceânicas do século XVI',credit:'Uxbona · mapa derivado de dados topográficos NASA · domínio público',page:'https://commons.wikimedia.org/wiki/File:16th_century_Portuguese_Spanish_trade_routes.png'},
  brazil:{src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/A_Gl%C3%B3ria_vista_de_Santa_Teresa_%28001AMF015002%29.jpg/1280px-A_Gl%C3%B3ria_vista_de_Santa_Teresa_%28001AMF015002%29.jpg',alt:'Vista histórica do bairro da Glória, no Rio de Janeiro, a partir de Santa Teresa.',title:'Arquivo visual do Rio · A Glória vista de Santa Teresa',credit:'Fotografia histórica · Wikimedia Commons',page:'https://commons.wikimedia.org/wiki/File:A_Gl%C3%B3ria_vista_de_Santa_Teresa_(001AMF015002).jpg'}
 };
 nodes.forEach(node=>{const art=atlasVisuals[node.dataset.atlasField];if(art){node.style.setProperty('--atlas-field-image','url("'+art.src+'")');node.setAttribute('aria-label',node.querySelector('span')?.textContent+' · '+art.title);}});
 const artImage=$('#av-atlas-artwork-image',root),artTitle=$('#av-atlas-artwork-title',root),artCredit=$('#av-atlas-artwork-credit',root),artSource=$('#av-atlas-artwork-source',root),artFrame=$('#av-atlas-artwork',root);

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
  const art=atlasVisuals[item.id]||atlasVisuals.philosophy;if(artImage){artImage.src=art.src;artImage.alt=art.alt;}if(artTitle)artTitle.textContent=art.title;if(artCredit)artCredit.textContent=art.credit;if(artSource)artSource.href=art.page;if(artFrame)artFrame.classList.remove('is-unavailable');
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
 artImage?.addEventListener('error',()=>artFrame?.classList.add('is-unavailable'),{once:true});
 update();
}

/* 02 — Curated knowledge constellation. Edges describe thematic dialogue, not automatic causation. */
const graphNodes=[
 {id:'plato',type:'thinker',name:'Platão',x:105,y:115,area:'Antiguidade clássica',life:'c. 427–347 a.C.',work:'A República',summary:'Investiga justiça, educação, constituição da cidade e a relação entre conhecimento e governo. A cidade justa é organizada por uma concepção normativa da vida comum.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/d/db/Plato_bust.png',credit:'Busto clássico de Platão',creditUrl:'https://commons.wikimedia.org/wiki/File:Plato_bust.png'},
 {id:'aristotle',type:'thinker',name:'Aristóteles',x:105,y:285,area:'Antiguidade clássica',life:'384–322 a.C.',work:'Política',summary:'Compara constituições, regimes e formas de cidadania; examina a pólis como comunidade voltada à vida boa. Sua relação com Platão é de formação e interlocução crítica.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/6/65/Aristotle.jpg',credit:'Retrato histórico de Aristóteles',creditUrl:'https://commons.wikimedia.org/wiki/File:Aristotle.jpg'},
 {id:'confucius',type:'thinker',name:'Confúcio',x:105,y:455,area:'China antiga',life:'c. 551–479 a.C.',work:'Analectos',summary:'Relaciona governo, exemplo moral, educação e ritos. A aproximação com a filosofia grega neste mapa é comparativa: não sugere contato ou influência entre as tradições.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Portrait_of_Konfucius%2C_18th_century.jpg/960px-Portrait_of_Konfucius%2C_18th_century.jpg',credit:'Pintura chinesa do século XVIII; representação posterior',creditUrl:'https://commons.wikimedia.org/wiki/File:Portrait_of_Konfucius,_18th_century.jpg'},
 {id:'machiavelli',type:'thinker',name:'Maquiavel',x:325,y:115,area:'Renascimento',life:'1469–1527',work:'O Príncipe; Discursos',summary:'Analisa fundação, manutenção do poder, conflito social e liberdade republicana. A política é examinada a partir de suas circunstâncias, instituições e relações de força.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/d/dd/Niccolo_Machiavelli.jpg',credit:'Retrato histórico de Nicolau Maquiavel',creditUrl:'https://commons.wikimedia.org/wiki/File:Niccolo_Machiavelli.jpg'},
 {id:'hobbes',type:'thinker',name:'Thomas Hobbes',x:325,y:285,area:'Século XVII',life:'1588–1679',work:'Leviatã',summary:'Investiga como o pacto e a autoridade soberana podem interromper a insegurança. A unidade da decisão política ocupa lugar central em sua teoria da ordem.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/d/d8/Thomas_Hobbes_%28portrait%29.jpg',credit:'Retrato histórico de Thomas Hobbes',creditUrl:'https://commons.wikimedia.org/wiki/File:Thomas_Hobbes_(portrait).jpg'},
 {id:'ibn-khaldun',type:'thinker',name:'Ibn Khaldun',x:325,y:615,area:'Norte da África · século XIV',life:'1332–1406',work:'Muqaddimah',summary:'Relaciona solidariedade de grupo, autoridade, tributação, trabalho e ciclos dinásticos. Sua aproximação com a sociologia histórica moderna é comparativa, não uma genealogia de influência presumida.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/0/03/Ibn_Khald%C5%ABn.jpg',credit:'Representação posterior; não é retrato contemporâneo',creditUrl:'https://commons.wikimedia.org/wiki/File:Ibn_Khald%C5%ABn.jpg'},
 {id:'locke',type:'thinker',name:'John Locke',x:535,y:115,area:'Século XVII',life:'1632–1704',work:'Segundo tratado sobre o governo',summary:'Defende governo limitado, consentimento, direitos e autoridade fiduciária. Sua teoria ajuda a estruturar debates posteriores sobre legitimidade e limites do poder.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/8/8a/JohnLocke.jpg',credit:'Retrato histórico de John Locke',creditUrl:'https://commons.wikimedia.org/wiki/File:JohnLocke.jpg'},
 {id:'rousseau',type:'thinker',name:'Rousseau',x:535,y:285,area:'Século XVIII',life:'1712–1778',work:'Do contrato social',summary:'Investiga soberania popular, vontade geral e liberdade civil. O problema central é como a associação política pode produzir obediência sem abolir a liberdade.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Allan_Ramsay_-_Jean-Jacques_Rousseau_%281712_-_1778%29_-_Google_Art_Project.jpg/1280px-Allan_Ramsay_-_Jean-Jacques_Rousseau_%281712_-_1778%29_-_Google_Art_Project.jpg',credit:'Retrato de Allan Ramsay',creditUrl:'https://commons.wikimedia.org/wiki/File:Allan_Ramsay_-_Jean-Jacques_Rousseau_(1712_-_1778)_-_Google_Art_Project.jpg'},
 {id:'montesquieu',type:'thinker',name:'Montesquieu',x:535,y:455,area:'Século XVIII',life:'1689–1755',work:'O espírito das leis',summary:'Compara leis, costumes e formas de governo; associa liberdade política a limites institucionais e à distribuição do poder.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/e/e4/Charles_Montesquieu.jpg',credit:'Retrato histórico de Montesquieu',creditUrl:'https://commons.wikimedia.org/wiki/File:Charles_Montesquieu.jpg'},
 {id:'burke',type:'thinker',name:'Edmund Burke',x:535,y:615,area:'Século XVIII',life:'1729–1797',work:'Reflexões sobre a Revolução na França',summary:'Defende prudência política, continuidade institucional e reforma gradual. Sua crítica à abstração revolucionária torna-se referência para debates conservadores.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/5/50/Burke.jpg',credit:'Retrato histórico de Edmund Burke',creditUrl:'https://commons.wikimedia.org/wiki/File:Burke.jpg'},
 {id:'smith',type:'thinker',name:'Adam Smith',x:755,y:115,area:'Século XVIII',life:'1723–1790',work:'A riqueza das nações',summary:'Investiga divisão do trabalho, produtividade, mercados e comércio, sem separar a economia das condições morais, jurídicas e institucionais.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/AdamSmith.jpg/1280px-AdamSmith.jpg',credit:'Retrato histórico de Adam Smith',creditUrl:'https://commons.wikimedia.org/wiki/File:AdamSmith.jpg'},
 {id:'marx',type:'thinker',name:'Karl Marx',x:755,y:285,area:'Século XIX',life:'1818–1883',work:'O capital',summary:'Analisa capital, trabalho assalariado, classes, acumulação e crise. Sua crítica dialoga diretamente com a economia política clássica e suas categorias.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/f/fc/Karl_Marx.jpg',credit:'Retrato histórico de Karl Marx',creditUrl:'https://commons.wikimedia.org/wiki/File:Karl_Marx.jpg'},
 {id:'tocqueville',type:'thinker',name:'Tocqueville',x:755,y:455,area:'Século XIX',life:'1805–1859',work:'A democracia na América',summary:'Examina igualdade de condições, associações, costumes, centralização e riscos democráticos. Interessa-se pelas condições sociais que sustentam a liberdade.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/5/5b/Portrait_of_Alexis_de_Tocqueville.jpg',credit:'Retrato histórico de Alexis de Tocqueville',creditUrl:'https://commons.wikimedia.org/wiki/File:Portrait_of_Alexis_de_Tocqueville.jpg'},
 {id:'luxemburg',type:'thinker',name:'Rosa Luxemburg',x:755,y:615,area:'Séculos XIX–XX',life:'1871–1919',work:'A acumulação do capital; Reforma ou revolução',summary:'Debate acumulação capitalista, imperialismo, organização popular e democracia. Desenvolve e critica problemas internos da tradição marxista.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Rosa_Luxemburg.jpg/1280px-Rosa_Luxemburg.jpg',credit:'Fotografia histórica de Rosa Luxemburg',creditUrl:'https://commons.wikimedia.org/wiki/File:Rosa_Luxemburg.jpg'},
 {id:'weber',type:'thinker',name:'Max Weber',x:975,y:115,area:'Séculos XIX–XX',life:'1864–1920',work:'Economia e sociedade; A política como vocação',summary:'Investiga dominação, legitimidade, burocracia e racionalização. Distingue formas de autoridade e analisa a organização do Estado moderno.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/4/40/Max_Weber_1878.jpg',credit:'Fotografia histórica de Max Weber',creditUrl:'https://commons.wikimedia.org/wiki/File:Max_Weber_1878.jpg'},
 {id:'mill',type:'thinker',name:'John Stuart Mill',x:975,y:285,area:'Século XIX',life:'1806–1873',work:'Sobre a liberdade; Governo representativo',summary:'Defende liberdade de pensamento e limites ao poder social; discute representação, participação e diversidade de opiniões.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/JohnStuartMill.jpg/960px-JohnStuartMill.jpg',credit:'Retrato histórico de John Stuart Mill',creditUrl:'https://commons.wikimedia.org/wiki/File:JohnStuartMill.jpg'},
 {id:'arendt',type:'thinker',name:'Hannah Arendt',x:975,y:455,area:'Século XX',life:'1906–1975',work:'A condição humana; As origens do totalitarismo',summary:'Distingue poder e violência e investiga ação, pluralidade e espaço público. A liberdade política depende da possibilidade de agir em comum.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/8/81/Hannah_Arendt_1924.jpg',credit:'Fotografia de Hannah Arendt, 1924',creditUrl:'https://commons.wikimedia.org/wiki/File:Hannah_Arendt_1924.jpg'},
 {id:'gramsci',type:'thinker',name:'Antonio Gramsci',x:975,y:615,area:'Século XX',life:'1891–1937',work:'Cadernos do cárcere',summary:'Analisa hegemonia, sociedade civil, consentimento e direção intelectual e moral. Amplia a análise das relações entre Estado e sociedade.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://upload.wikimedia.org/wikipedia/commons/e/e6/Gramsci.png',credit:'Retrato histórico de Antonio Gramsci',creditUrl:'https://commons.wikimedia.org/wiki/File:Gramsci.png'},
 {id:'rawls',type:'thinker',name:'John Rawls',x:1120,y:285,area:'Século XX',life:'1921–2002',work:'Uma teoria da justiça',summary:'Formula princípios de justiça para a estrutura básica da sociedade, articulando liberdades iguais, oportunidades e distribuição.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/John_Rawls_%281971_photo_portrait%29.jpg/960px-John_Rawls_%281971_photo_portrait%29.jpg',credit:'Fotografia de John Rawls, 1971',creditUrl:'https://commons.wikimedia.org/wiki/File:John_Rawls_(1971_photo_portrait).jpg'},
 {id:'dahl',type:'thinker',name:'Robert Dahl',x:1120,y:455,area:'Século XX',life:'1915–2014',work:'Poliarquia; Sobre a democracia',summary:'Examina pluralismo, competição, participação e as instituições que tornam regimes democráticos mais inclusivos e responsivos.',url:'/biblioteca/#pensadores-na-biblioteca',portrait:'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Robert_A._Dahl_in_the_Classroom_%28cropped%29.jpg/960px-Robert_A._Dahl_in_the_Classroom_%28cropped%29.jpg',credit:'Fotografia de arquivo de Robert A. Dahl',creditUrl:'https://commons.wikimedia.org/wiki/File:Robert_A._Dahl_in_the_Classroom_(cropped).jpg'},
 {id:'state',type:'concept',name:'Estado',x:215,y:190,area:'Instituições',summary:'Forma histórica de organização do poder, da administração e da autoridade territorial.',url:'/biblioteca/#estado',work:'Conceito transversal'},
 {id:'sovereignty',type:'concept',name:'Soberania',x:430,y:365,area:'Autoridade',summary:'Problema da autoridade política suprema, de seus limites, titularidade e reconhecimento.',url:'/biblioteca/#estado',work:'Conceito transversal'},
 {id:'legitimacy',type:'concept',name:'Legitimidade',x:1120,y:115,area:'Autoridade política',summary:'Critério normativo ou crença social que sustenta a autoridade e diferencia poder efetivo de poder justificável.',url:'/biblioteca/#estado',work:'Conceito transversal'},
 {id:'economy',type:'concept',name:'Economia política',x:860,y:190,area:'Produção e distribuição',summary:'Campo que investiga as relações entre produção, riqueza, trabalho, mercados, instituições e poder.',url:'/biblioteca/economia-politica.html',work:'Campo de estudo'},
 {id:'class',type:'concept',name:'Classe social',x:860,y:365,area:'Estratificação',summary:'Posições sociais relacionadas às condições de produção, propriedade, trabalho e distribuição de recursos.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Conceito transversal'},
 {id:'democracy',type:'concept',name:'Democracia',x:1120,y:615,area:'Regimes',summary:'Regime e prática política que envolvem participação, competição, pluralismo, direitos e responsabilização.',url:'/biblioteca/#democracia',work:'Conceito transversal'},
 {id:'hegemony',type:'concept',name:'Hegemonia',x:860,y:615,area:'Poder e cultura',summary:'Forma de direção que combina consentimento, organização, cultura e relações de força na sociedade civil.',url:'/biblioteca/#pensadores-na-biblioteca',work:'Conceito transversal'}
];
const graphEdges=[
 {from:'plato',to:'aristotle',label:'Academia e interlocução crítica',kind:'documented',basis:'Aristóteles estudou na Academia de Platão por cerca de duas décadas e desenvolveu argumentos próprios em diálogo crítico com seu mestre.',source:'https://plato.stanford.edu/entries/aristotle/',sourceLabel:'Stanford Encyclopedia of Philosophy · Aristotle'},
 {from:'confucius',to:'plato',label:'virtude, educação e governo',kind:'comparison',basis:'Comparação temática entre tradições distintas sobre formação moral e governo. Não implica contato histórico nem influência.',source:'https://plato.stanford.edu/entries/confucius/',sourceLabel:'Stanford Encyclopedia of Philosophy · Confucius'},
 {from:'hobbes',to:'locke',label:'contrato, consentimento e autoridade',kind:'dialogue',basis:'Ambos mobilizam o vocabulário do contrato, mas divergem sobre a origem, os limites e a extensão da autoridade política.',source:'https://plato.stanford.edu/entries/legitimacy/',sourceLabel:'Stanford Encyclopedia of Philosophy · Political Legitimacy'},
 {from:'locke',to:'rousseau',label:'consentimento e soberania popular',kind:'comparison',basis:'As teorias do contrato social permitem uma comparação entre consentimento, vontade geral e titularidade da soberania; não se afirma influência direta entre os dois autores.',source:'https://plato.stanford.edu/entries/contractarianism/',sourceLabel:'Stanford Encyclopedia of Philosophy · Contractarianism'},
 {from:'locke',to:'montesquieu',label:'limites e distribuição do poder',kind:'comparison',basis:'Comparação entre governo limitado, separação de funções e prevenção do despotismo. A conexão é conceitual e não presume uma cadeia linear de influência.',source:'https://plato.stanford.edu/entries/montesquieu/',sourceLabel:'Stanford Encyclopedia of Philosophy · Montesquieu'},
 {from:'smith',to:'marx',label:'economia política clássica e crítica',kind:'dialogue',basis:'Marx discute e critica a economia política clássica, incluindo Smith, ao desenvolver sua análise de valor, trabalho, capital e acumulação.',source:'https://www.marxists.org/archive/marx/works/1867-c1/',sourceLabel:'Karl Marx · O capital, Livro I'},
 {from:'marx',to:'luxemburg',label:'tradição marxista e debate sobre acumulação',kind:'tradition',basis:'Luxemburg desenvolve problemas da acumulação e da expansão capitalista no interior da tradição marxista, apresentando teses próprias e controversas.',source:'https://www.marxists.org/archive/luxemburg/1913/accumulation-capital/',sourceLabel:'Rosa Luxemburg · A acumulação do capital'},
 {from:'marx',to:'gramsci',label:'tradição marxista e hegemonia',kind:'tradition',basis:'Gramsci trabalha a partir do marxismo e reelabora a análise das relações entre estrutura, Estado, sociedade civil e consentimento.',source:'https://www.marxists.org/archive/gramsci/prison_notebooks/',sourceLabel:'Antonio Gramsci · Cadernos do cárcere'},
 {from:'tocqueville',to:'mill',label:'leitura e interlocução sobre democracia',kind:'documented',basis:'Mill escreveu e publicou avaliações da democracia norte-americana de Tocqueville. A conexão é documental, não apenas uma semelhança temática.',source:'https://oll.libertyfund.org/titles/mill-the-collected-works-of-john-stuart-mill-volume-xviii-essays-on-politics-and-society-part-i',sourceLabel:'John Stuart Mill · Essays on Politics and Society'},
 {from:'locke',to:'rawls',label:'contratualismo e justiça política',kind:'comparison',basis:'Rawls retoma a tradição do contrato social, mas a transforma por meio da posição original e do véu da ignorância. A linha indica filiação problemática, não equivalência teórica.',source:'https://www.hup.harvard.edu/books/9780674000780',sourceLabel:'John Rawls · A Theory of Justice'},
 {from:'ibn-khaldun',to:'weber',label:'sociologia histórica do poder',kind:'comparison',basis:'Comparação entre explicações da formação estatal, autoridade, coesão social e organização administrativa. Não é atribuída influência direta.',source:'https://www.britannica.com/biography/Ibn-Khaldun',sourceLabel:'Encyclopaedia Britannica · Ibn Khaldun'},
 {from:'arendt',to:'weber',label:'poder, dominação e legitimidade',kind:'comparison',basis:'Aproximação crítica entre a distinção arendtiana entre poder e violência e a análise weberiana da dominação e da legitimidade.',source:'https://plato.stanford.edu/entries/legitimacy/',sourceLabel:'Stanford Encyclopedia of Philosophy · Political Legitimacy'},
 {from:'dahl',to:'arendt',label:'pluralismo, participação e espaço público',kind:'comparison',basis:'Comparação entre a abordagem institucional da poliarquia e a ênfase arendtiana na ação e na pluralidade política.',source:'https://yalebooks.yale.edu/book/9780300204636/on-democracy/',sourceLabel:'Robert Dahl · On Democracy'},
 {from:'burke',to:'mill',label:'reforma institucional e liberdade',kind:'comparison',basis:'Contraste entre prudência e continuidade institucional em Burke e a defesa milliana da liberdade individual e do debate público.',source:'https://plato.stanford.edu/entries/mill/',sourceLabel:'Stanford Encyclopedia of Philosophy · John Stuart Mill'},
 {from:'rousseau',to:'tocqueville',label:'soberania popular e democracia moderna',kind:'comparison',basis:'Comparação entre soberania popular e vontade geral em Rousseau e a análise tocquevilliana da igualdade de condições e dos costumes democráticos.',source:'https://www.gutenberg.org/ebooks/815',sourceLabel:'Alexis de Tocqueville · Democracy in America'},
 {from:'hobbes',to:'sovereignty',label:'autoridade soberana',kind:'concept',basis:'A soberania é o princípio organizador da solução hobbesiana para a insegurança e o conflito.',source:'https://www.gutenberg.org/ebooks/3207',sourceLabel:'Thomas Hobbes · Leviatã'},
 {from:'rousseau',to:'sovereignty',label:'soberania popular',kind:'concept',basis:'A soberania reside no povo e não pode ser alienada ou representada sem perda de seu sentido normativo.',source:'https://www.gutenberg.org/ebooks/46333',sourceLabel:'Jean-Jacques Rousseau · Do contrato social'},
 {from:'weber',to:'legitimacy',label:'tipos de dominação legítima',kind:'concept',basis:'Weber distingue formas tradicional, carismática e legal-racional de crença na legitimidade da dominação.',source:'https://plato.stanford.edu/entries/legitimacy/',sourceLabel:'Stanford Encyclopedia of Philosophy · Political Legitimacy'},
 {from:'locke',to:'legitimacy',label:'consentimento e limites do governo',kind:'concept',basis:'Para Locke, o consentimento é central à justificação do poder político e à legitimidade do governo.',source:'https://plato.stanford.edu/entries/legitimacy/',sourceLabel:'Stanford Encyclopedia of Philosophy · Political Legitimacy'},
 {from:'smith',to:'economy',label:'mercados, trabalho e riqueza',kind:'concept',basis:'A economia política de Smith articula divisão do trabalho, produtividade, comércio, justiça e instituições.',source:'https://www.econlib.org/library/Smith/smWN.html',sourceLabel:'Adam Smith · A riqueza das nações'},
 {from:'marx',to:'class',label:'classes e relações de produção',kind:'concept',basis:'A análise de classe é relacionada às relações de produção, propriedade e apropriação do excedente.',source:'https://www.marxists.org/archive/marx/works/1867-c1/',sourceLabel:'Karl Marx · O capital'},
 {from:'gramsci',to:'hegemony',label:'hegemonia e sociedade civil',kind:'concept',basis:'Hegemonia descreve direção política e cultural, combinando consentimento, organização e relações de força.',source:'https://www.marxists.org/archive/gramsci/prison_notebooks/',sourceLabel:'Antonio Gramsci · Cadernos do cárcere'},
 {from:'arendt',to:'democracy',label:'ação, pluralidade e espaço público',kind:'concept',basis:'A liberdade política é associada à ação entre pessoas plurais e à existência de espaços públicos.',source:'https://www.loc.gov/exhibits/archives/arendt.html',sourceLabel:'Library of Congress · Hannah Arendt'},
 {from:'dahl',to:'democracy',label:'pluralismo e competição',kind:'concept',basis:'Dahl identifica garantias institucionais de participação, competição e fontes alternativas de informação.',source:'https://yalebooks.yale.edu/book/9780300204636/on-democracy/',sourceLabel:'Robert Dahl · On Democracy'},
 {from:'machiavelli',to:'state',label:'stato, fundação e conservação da ordem política',kind:'concept',basis:'Machiavel analisa a fundação, aquisição e conservação dos domínios políticos e a relação entre força, conflito e instituições. A ligação aponta para seu vocabulário de stato e para a formação da reflexão moderna sobre o Estado, sem atribuir a ele sozinho a criação do conceito.',source:'https://plato.stanford.edu/entries/machiavelli/',sourceLabel:'Stanford Encyclopedia of Philosophy · Niccolò Machiavelli'}
];
function initConstellation(){
 const svg=$('#av-knowledge-graph');if(!svg)return;
 const filter='[data-graph-filter]',search=$('#av-graph-search'),detail=$('#av-graph-detail'),relations=$('#av-graph-relations'),open=$('#av-graph-open'),graphList=$('#av-graph-list'),graphResults=$('#av-graph-results');
 let mode='all',relationMode='all',query='',selected='plato',zoom=1,panX=0,panY=0,drag=null,viewMode=window.matchMedia('(max-width:760px)').matches?'list':'map';
 const baseWidth=1200,baseHeight=760;
 const ns=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 function normalizeGraphText(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');}
 function nodeBy(id){return graphNodes.find(n=>n.id===id);}
 function relationKindLabel(kind){return ({documented:'Vínculo documentado',dialogue:'Debate e crítica',tradition:'Tradição intelectual',comparison:'Comparação temática',concept:'Relação conceitual'})[kind]||'Relação';}
 function nodeVisible(node){
  if(!node)return false;
  if(mode==='all'||node.type===mode)return true;
  if(mode!=='concept')return false;
  return graphEdges.some(edge=>{
   const otherId=edge.from===node.id?edge.to:edge.to===node.id?edge.from:null;
   const other=nodeBy(otherId);return !!other&&other.type==='concept';
  });
 }
 function queryMatches(node){
  if(!node)return false;
  if(!query)return true;
  const ownText=normalizeGraphText([node.name,node.summary,node.area,node.life,node.work].join(' '));
  if(ownText.includes(query))return true;
  return graphEdges.some(edge=>{
   if(edge.from!==node.id&&edge.to!==node.id)return false;
   return normalizeGraphText([edge.label,edge.basis,edge.sourceLabel,edge.source].join(' ')).includes(query);
  });
 }

 function visibleGraphNodes(){return graphNodes.filter(node=>nodeVisible(node)&&queryMatches(node));}
 function visibleGraphEdges(){return graphEdges.filter(edge=>edgeVisible(edge));}
 function renderGraphList(){
  if(!graphList)return;
  const items=visibleGraphNodes();
  if(!items.length){
   graphList.innerHTML='<div class="av-graph-list-empty"><strong>Nenhum registro encontrado.</strong><span>Ajuste a busca ou os filtros para continuar.</span></div>';
   return;
  }
  graphList.innerHTML=items.map(node=>{
   const count=graphEdges.filter(edge=>edge.from===node.id||edge.to===node.id).length;
   const portrait=node.portrait?'<img src="'+esc(node.portrait)+'" alt="" loading="lazy" decoding="async">':'<span class="av-graph-list-initial">'+esc(node.name.slice(0,1))+'</span>';
   const meta=[node.life,node.area].filter(Boolean).join(' · ');
   return '<button type="button" class="av-graph-list-card '+node.type+(node.id===selected?' is-active':'')+'" data-graph-related="'+esc(node.id)+'" aria-pressed="'+String(node.id===selected)+'">'+
    '<span class="av-graph-list-avatar '+node.type+'">'+portrait+'</span>'+
    '<span class="av-graph-list-copy"><small>'+(node.type==='thinker'?'PENSADOR':'CONCEITO')+'</small><strong>'+esc(node.name)+'</strong><span>'+esc(meta)+'</span><em>'+esc(node.summary||'Relação conceitual no mapa.')+'</em></span>'+
    '<span class="av-graph-list-count"><strong>'+String(count).padStart(2,'0')+'</strong><small>vínculos</small><i aria-hidden="true">↗</i></span></button>';
  }).join('');
 }
 function updateGraphView(){
  const listMode=viewMode==='list';
  if(svg)svg.hidden=listMode;
  if(graphList)graphList.hidden=!listMode;
  $('[data-graph-view]').forEach(button=>{
   const active=button.dataset.graphView===viewMode;
   button.setAttribute('aria-pressed',String(active));
   button.classList.toggle('is-active',active);
  });
  $('.av-graph-stage')?.classList.toggle('is-list-view',listMode);
 }
 function updateGraphResults(){
  const nodes=visibleGraphNodes().length,edges=visibleGraphEdges().length;
  if(graphResults)graphResults.textContent=nodes+' '+(nodes===1?'registro':'registros')+' · '+edges+' '+(edges===1?'relação visível':'relações visíveis');
  const thinkers=$('[data-graph-stat="thinkers"]'),concepts=$('[data-graph-stat="concepts"]'),totalRelations=$('[data-graph-stat="relations"]');
  if(thinkers)thinkers.textContent=String(graphNodes.filter(node=>node.type==='thinker').length).padStart(2,'0');
  if(concepts)concepts.textContent=String(graphNodes.filter(node=>node.type==='concept').length).padStart(2,'0');
  if(totalRelations)totalRelations.textContent=String(graphEdges.length).padStart(2,'0');
 }
 function edgeVisible(edge){
  const a=nodeBy(edge.from),b=nodeBy(edge.to);
  const nodePass=mode==='all'||
   (mode==='thinker'&&a.type==='thinker'&&b.type==='thinker')||
   (mode==='concept'&&(a.type==='concept'||b.type==='concept'));
  const relationPass=relationMode==='all'||edge.kind===relationMode;
  const queryPass=!query||normalizeGraphText([a.name,a.summary,a.area,b.name,b.summary,b.area,edge.label,edge.basis,edge.sourceLabel].join(' ')).includes(query);
  return nodePass&&relationPass&&queryPass;
 }
 function applyView(){
  const w=baseWidth/zoom,h=baseHeight/zoom;
  const maxPanX=Math.max(0,(baseWidth-w)/2),maxPanY=Math.max(0,(baseHeight-h)/2);
  panX=Math.max(-maxPanX,Math.min(maxPanX,panX));panY=Math.max(-maxPanY,Math.min(maxPanY,panY));
  svg.setAttribute('viewBox',((baseWidth-w)/2-panX)+' '+((baseHeight-h)/2-panY)+' '+w+' '+h);
 }
 function selectNode(id){
  const item=nodeBy(id);if(!item)return;
  if(!nodeVisible(item)||!queryMatches(item)){
   selected=id;
   if(!nodeVisible(item)){
    mode='all';
    $(filter).forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.graphFilter==='all')));
   }
   if(!queryMatches(item)){
    query='';
    if(search)search.value='';
   }
   render();return;
  }
  selected=id;
  $$('[data-graph-node]',svg).forEach(g=>g.classList.toggle('is-active',g.dataset.graphNode===id));
  $$('[data-graph-edge-group]',svg).forEach(g=>{const edge=graphEdges[+g.dataset.graphEdgeGroup];g.classList.toggle('is-related',edge.from===id||edge.to===id)});
  if(open)open.hidden=false;
  const links=graphEdges.map((edge,index)=>({edge,index})).filter(x=>x.edge.from===id||x.edge.to===id);
  if(detail){
   detail.querySelector('small').textContent=(item.type==='thinker'?'PENSADOR':'CONCEITO')+' · '+item.area;
   detail.querySelector('h3').textContent=item.name;
   detail.querySelector('p').textContent=item.summary;
   const portrait=item.portrait?'<figure class="av-graph-portrait"><img src="'+esc(item.portrait)+'" alt="'+esc('Imagem de '+item.name)+'" loading="eager" decoding="async"><figcaption>'+esc(item.credit||'Imagem de acervo')+' · <a href="'+esc(item.creditUrl||'#')+'" target="_blank" rel="noopener noreferrer">procedência ↗</a></figcaption></figure>':'';
   const work=item.work?'<div class="av-graph-work"><small>OBRA / REFERÊNCIA DE LEITURA</small><strong>'+esc(item.work)+'</strong></div>':'';
   const cards=links.map(({edge,index})=>{
    const other=nodeBy(edge.from===id?edge.to:edge.from);
    const direction=edge.from===id?'parte de':'converge em';
    return '<article class="av-graph-relation-card '+esc(edge.kind)+'"><button type="button" data-graph-related="'+esc(other.id)+'"><span>'+esc(relationKindLabel(edge.kind))+'</span><b>'+esc(other.name)+'</b><i>'+esc(edge.label)+'</i></button><p>'+esc(edge.basis)+'</p><a href="'+esc(edge.source)+'" target="_blank" rel="noopener noreferrer">'+esc(edge.sourceLabel||'Consultar referência')+' ↗</a><small class="av-graph-relation-direction">A conexão '+direction+' este registro.</small></article>';
   }).join('');
   relations.innerHTML=portrait+work+'<div class="av-graph-rel-list"><small>CONEXÕES E FUNDAMENTOS · '+links.length+'</small>'+cards+'</div>';
   open.href=item.url||'/biblioteca/';open.innerHTML='Abrir registro completo <span aria-hidden="true">↗</span>';
  }
  renderGraphList();updateGraphResults();
 }
 function render(){
  svg.replaceChildren();
  const defs=ns('defs');
  const arrow=ns('marker',{id:'av-graph-arrow',viewBox:'0 0 10 10',refX:'8',refY:'5',markerWidth:'6',markerHeight:'6',orient:'auto'});
  arrow.append(ns('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:'#c9a77e'}));defs.append(arrow);
  const flow=ns('linearGradient',{id:'av-graph-flow',x1:'0%',y1:'0%',x2:'100%',y2:'0%'});
  [['0%','#762b48'],['52%','#b38b68'],['100%','#e1cfad']].forEach(stop=>flow.append(ns('stop',{offset:stop[0],'stop-color':stop[1]})));
  defs.append(flow);
  const nodeGlow=ns('radialGradient',{id:'av-graph-node-glow',cx:'35%',cy:'22%',r:'90%'});
  [['0%','#50303f'],['65%','#211a20'],['100%','#100e11']].forEach(stop=>nodeGlow.append(ns('stop',{offset:stop[0],'stop-color':stop[1]})));
  defs.append(nodeGlow);
  const halo=ns('filter',{id:'av-graph-halo',x:'-90%',y:'-90%',width:'280%',height:'280%'});
  halo.append(ns('feGaussianBlur',{stdDeviation:'3',result:'blur'}));
  const merge=ns('feMerge');merge.append(ns('feMergeNode',{in:'blur'}));merge.append(ns('feMergeNode',{in:'SourceGraphic'}));halo.append(merge);defs.append(halo);
  graphNodes.filter(n=>n.type==='thinker'&&n.portrait).forEach(n=>{
   const clip=ns('clipPath',{id:'clip-graph-'+n.id});clip.append(ns('circle',{cx:n.x,cy:n.y,r:22}));defs.append(clip);
  });
  svg.append(defs);
  const chronology=ns('g',{class:'av-graph-chronology','aria-hidden':'true'});
  chronology.append(ns('path',{d:'M 42 726 H 1158',class:'av-graph-chronology-line'}));
  const chronologyTicks=[
   [105,'ANTIGUIDADE'],[325,'SÉC. XIV–XVII'],[535,'SÉCS. XVII–XVIII'],
   [755,'SÉCS. XVIII–XX'],[975,'SÉCS. XIX–XX'],[1120,'SÉC. XX']
  ];
  chronologyTicks.forEach(([x,label])=>{
   chronology.append(ns('line',{x1:x,y1:720,x2:x,y2:732,class:'av-graph-chronology-tick'}));
   const tick=ns('text',{x,y:746,'text-anchor':'middle',class:'av-graph-chronology-label'});tick.textContent=label;chronology.append(tick);
  });
  const chronologyNote=ns('text',{x:42,y:711,class:'av-graph-chronology-note'});chronologyNote.textContent='EIXO CRONOLÓGICO APROXIMADO · AS LIGAÇÕES IDENTIFICAM DIÁLOGOS DOCUMENTADOS, TRADIÇÕES OU COMPARAÇÕES';chronology.append(chronologyNote);
  svg.append(chronology);
  const clusters=[
   {x:18,y:38,w:185,h:675,title:'TRADIÇÕES ANTIGAS'},
   {x:230,y:38,w:420,h:675,title:'ESTADO · SOBERANIA · LEIS'},
   {x:670,y:38,w:250,h:675,title:'ECONOMIA POLÍTICA'},
   {x:940,y:38,w:245,h:675,title:'DEMOCRACIA · PODER'}
  ];
  clusters.forEach(c=>{
   svg.append(ns('rect',{x:c.x,y:c.y,width:c.w,height:c.h,rx:13,class:'av-graph-cluster'}));
   const label=ns('text',{x:c.x+14,y:c.y+22,class:'av-graph-cluster-label'});label.textContent=c.title;svg.append(label);
  });
  graphEdges.forEach((edge,i)=>{
   const a=nodeBy(edge.from),b=nodeBy(edge.to);if(!a||!b)return;
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len,bend=(i%2===0?1:-1)*Math.min(34,len*.12);
   const inset=(node)=>node.type==='thinker'?22:Math.min(45/(Math.abs(ux)||1e-6),18/(Math.abs(uy)||1e-6));
   const startInset=inset(a),endInset=inset(b);
   const sx=a.x+ux*startInset,sy=a.y+uy*startInset,ex=b.x-ux*endInset,ey=b.y-uy*endInset;
   const cx=(a.x+b.x)/2-(dy/len)*bend,cy=(a.y+b.y)/2+(dx/len)*bend;
   const d='M '+sx+' '+sy+' Q '+cx+' '+cy+' '+ex+' '+ey;
   const group=ns('g',{class:'av-graph-edge-group '+edge.kind+(edgeVisible(edge)?'':' is-muted'),'data-graph-edge-group':i,role:'button',tabindex:edgeVisible(edge)?'0':'-1','aria-label':a.name+' — '+edge.label+' — '+b.name});
   const path=ns('path',{d,class:'av-graph-edge'+(edge.kind==='documented'?' is-directed':'')+(edgeVisible(edge)?'':' is-muted'),'marker-end':edge.kind==='documented'?'url(#av-graph-arrow)':'none'});
   group.append(path);
   const title=ns('title');title.textContent=edge.label+' — '+edge.basis;group.append(title);
   const t=ns('text',{x:cx,y:cy-5,class:'av-graph-edge-label'});t.textContent=edge.label;group.append(t);
   group.addEventListener('click',()=>selectNode(edge.from));
   group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(edge.from)}});
   svg.append(group);
  });
  const fallbackNode=graphNodes.find(node=>nodeVisible(node)&&queryMatches(node));
  if(fallbackNode&&(!nodeVisible(nodeBy(selected))||!queryMatches(nodeBy(selected))))selected=fallbackNode.id;
  graphNodes.forEach(n=>{
   const visible=nodeVisible(n)&&queryMatches(n);
   const g=ns('g',{class:'av-graph-node '+n.type+(visible?'':' is-filtered')+(n.id===selected?' is-active':''),'data-graph-node':n.id,role:'button',tabindex:visible?'0':'-1','aria-label':n.name+', '+(n.type==='thinker'?'pensador':'conceito')+', '+n.area});
   if(n.type==='thinker'){
    g.append(ns('circle',{cx:n.x,cy:n.y,r:29,class:'av-graph-node-halo'}));
    g.append(ns('circle',{cx:n.x,cy:n.y,r:25,class:'av-graph-node-ring'}));
    g.append(ns('image',{href:n.portrait,x:n.x-22,y:n.y-22,width:44,height:44,'clip-path':'url(#clip-graph-'+n.id+')',preserveAspectRatio:'xMidYMid slice',class:'av-graph-node-image'}));
    g.append(ns('circle',{cx:n.x,cy:n.y,r:22,class:'av-graph-node-image-ring'}));
   }else{
    g.append(ns('rect',{x:n.x-45,y:n.y-18,width:90,height:36,rx:5,class:'av-graph-concept-node'}));
    const cat=ns('text',{x:n.x,y:n.y+3,'text-anchor':'middle',class:'av-graph-concept-label'});cat.textContent=n.name;g.append(cat);
   }
   if(n.type==='thinker'){
    const name=n.name.length>17?n.name.split(' ').slice(-2).join(' '):n.name;
    const t=ns('text',{x:n.x,y:n.y+42,'text-anchor':'middle',class:'av-graph-node-label'});t.textContent=name;g.append(t);
    const area=ns('text',{x:n.x,y:n.y+54,'text-anchor':'middle',class:'av-graph-node-era'});area.textContent=n.area;g.append(area);
   }
   const title=ns('title');title.textContent=n.name+' · '+n.area;g.append(title);
   g.addEventListener('click',()=>selectNode(n.id));
   g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(n.id)}});
   svg.append(g);
  });
  applyView();
  if(visibleGraphNodes().length)selectNode(selected);
  else if(detail){
   detail.classList.remove('has-selection');
   const emptyTitle=detail.querySelector('h3'),emptyText=detail.querySelector('.av-graph-detail-empty p');
   if(emptyTitle)emptyTitle.textContent='Nenhum registro encontrado.';
   if(emptyText)emptyText.textContent='Tente outro termo ou ajuste os filtros para continuar a investigação.';
   if(relations)relations.replaceChildren();
   if(open)open.hidden=true;
  }
  updateGraphView();renderGraphList();updateGraphResults();
 }
 $('[data-graph-view]').forEach(button=>button.addEventListener('click',()=>{viewMode=button.dataset.graphView;updateGraphView();renderGraphList()}));
 graphList?.addEventListener('click',event=>{const button=event.target.closest('[data-graph-related]');if(button)selectNode(button.dataset.graphRelated)});
 $(filter).forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.graphFilter;$$ (filter).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));
 $$('[data-graph-relation]').forEach(b=>b.addEventListener('click',()=>{relationMode=b.dataset.graphRelation;$$('[data-graph-relation]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));
 if(search)search.addEventListener('input',()=>{query=normalizeGraphText(search.value.trim());render()});
 relations?.addEventListener('click',event=>{const button=event.target.closest('[data-graph-related]');if(button)selectNode(button.dataset.graphRelated)});
 $$('[data-graph-zoom]').forEach(btn=>btn.addEventListener('click',()=>{zoom=Math.max(.85,Math.min(2.15,zoom+(Number(btn.dataset.graphZoom)||0)*.18));applyView()}));
 $('[data-graph-reset]')?.addEventListener('click',()=>{zoom=1;panX=0;panY=0;applyView()});
 svg.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.85,Math.min(2.15,zoom*(e.deltaY<0?1.1:.91)));applyView()},{passive:false});
 svg.addEventListener('pointerdown',e=>{if(e.target.closest('[data-graph-node]'))return;if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,panX,panY};svg.classList.add('is-panning');svg.setPointerCapture(e.pointerId)});
 svg.addEventListener('pointermove',e=>{if(!drag)return;const rect=svg.getBoundingClientRect(),w=baseWidth/zoom,h=baseHeight/zoom;panX=drag.panX-(e.clientX-drag.x)*w/rect.width;panY=drag.panY-(e.clientY-drag.y)*h/rect.height;applyView()});
 const stopDrag=()=>{drag=null;svg.classList.remove('is-panning')};
 svg.addEventListener('pointerup',stopDrag);svg.addEventListener('pointercancel',stopDrag);svg.addEventListener('lostpointercapture',stopDrag);
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)&&rootContains()){e.preventDefault();search?.focus()}});
 function rootContains(){return !!svg.closest('[data-av-experience="thinker-constellation"]')?.isConnected;}
 render();
}


/* 03 — Global timeline, with regional simultaneity and an explicit comparison mode */
const timelinePeriods=[
 {name:'Atenas, cidadania e mundo antigo',range:'c. 508 a.C. – século V',context:'A experiência da pólis, a expansão de Roma e diferentes formas de autoridade ajudam a situar as perguntas clássicas sobre cidadania, constituição e vida política.',events:[
  {date:'c. 508–507 a.C.',title:'Reformas de Clístenes em Atenas',region:'Europa',text:'Reorganização da participação cívica ateniense, frequentemente associada a uma etapa decisiva da formação democrática.',source:'https://www.britannica.com/biography/Cleisthenes',label:'Contexto histórico'},
  {date:'séculos VI–III a.C.',title:'Pensamento político chinês clássico',region:'Ásia',text:'Confucionistas, moístas, daoístas e legalistas formularam respostas distintas à guerra, à autoridade, à virtude, ao ritual, à lei e à administração.',source:'https://plato.stanford.edu/entries/chinese-social-political/',label:'História das ideias'},
  {date:'509 a.C.–476 d.C.',title:'República romana e transformação imperial',region:'Europa',text:'Conflitos sociais, expansão territorial e concentração de poder transformaram instituições republicanas e deram lugar ao principado e ao Império romano do Ocidente.',source:'https://www.britannica.com/place/ancient-Rome/The-Roman-Republic',label:'Instituições e história política'}
 ]},
 {name:'Cartas, direitos e limites do poder',range:'séculos XIII–XV',context:'Conflitos entre monarquias, elites e comunidades produziram documentos e arranjos que passaram a integrar debates sobre limites jurídicos da autoridade.',events:[
  {date:'1215',title:'Magna Carta',region:'Europa',text:'Documento inglês que estabeleceu compromissos entre o rei e barões; sua recepção posterior tornou-se importante para a história dos limites do poder.',source:'https://www.bl.uk/magna-carta/articles/magna-carta-1215',label:'Documento histórico'}
 ]},
 {name:'Soberania e Estado moderno',range:'séculos XVI–XVII',context:'Guerras, reformas religiosas e disputas sobre autoridade acompanharam a consolidação de formas modernas de Estado e novos debates sobre soberania.',events:[
  {date:'séculos XV–XVIII',title:'Expansão imperial e colonialismo atlântico',region:'Global',text:'Conquista, colonização, escravização e extração de recursos reorganizaram territórios e relações de poder, enquanto sociedades indígenas e africanas resistiram e negociaram condições de sobrevivência.',source:'https://www.britannica.com/topic/colonialism',label:'História global'},
  {date:'1642–1689',title:'Revoluções inglesas e rearranjo constitucional',region:'Europa',text:'Guerras civis, Commonwealth, Restauração e Revolução Gloriosa alteraram a relação entre Coroa e Parlamento e alimentaram debates sobre prerrogativa, representação e limites do poder.',source:'https://www.britannica.com/event/English-Civil-Wars',label:'Instituições e constitucionalismo'},
  {date:'1648',title:'Paz de Vestfália',region:'Europa',text:'Conjunto de tratados que encerrou a Guerra dos Trinta Anos e reorganizou relações políticas europeias; não deve ser tratado como origem única e instantânea do Estado soberano moderno.',source:'https://www.britannica.com/event/Peace-of-Westphalia',label:'Tratados e ordem política'}
 ]},
 {name:'Revoluções atlânticas',range:'1776–1804',context:'Declarações, revoluções e constituições colocaram em disputa representação, direitos, soberania popular e formas de governo.',events:[
  {date:'1776',title:'Declaração de Independência dos Estados Unidos',region:'Américas',text:'Documento político que articulou argumentos sobre direitos, consentimento e ruptura com a autoridade britânica.',source:'https://www.archives.gov/founding-docs/declaration-transcript',label:'Fonte primária'},
  {date:'1789',title:'Revolução Francesa',region:'Europa',text:'Transformação política que alterou estruturas do Antigo Regime e ampliou disputas sobre cidadania, soberania e representação.',source:'https://www.britannica.com/event/French-Revolution',label:'Transformação política'},
  {date:'1791–1804',title:'Revolução Haitiana e independência',region:'Américas',text:'A revolta de pessoas escravizadas e livres de cor tornou-se uma revolução antiescravista e anticolonial, culminando na independência do Haiti em 1804.',source:'https://www.today.duke.edu/showcase/haitideclaration/declarationstext.html',label:'Documento histórico e tradução acadêmica'}
 ]},
 {name:'Industrialização e questão social',range:'séculos XVIII–XX',context:'Abolicionismos, restaurações, industrialização, expansão dos mercados, imperialismo e movimentos sociais transformaram o debate sobre trabalho, propriedade, soberania e igualdade.',events:[
  {date:'séculos XVIII–XIX',title:'Abolicionismos e emancipações',region:'Global',text:'A abolição resultou de mobilizações políticas, resistência de pessoas escravizadas, fugas, quilombos, ações judiciais e mudanças institucionais em diferentes sociedades atlânticas.',source:'https://www.britannica.com/topic/abolitionism-European-and-American-social-movement',label:'História social e política'},
  {date:'1814–1815',title:'Congresso de Viena e equilíbrio europeu',region:'Europa',text:'As potências reunidas após as guerras napoleônicas negociaram fronteiras, restaurações e mecanismos de equilíbrio, sem eliminar disputas nacionais e liberais.',source:'https://www.britannica.com/event/Congress-of-Vienna',label:'Diplomacia e ordem internacional'},
  {date:'1848',title:'Publicação do Manifesto Comunista',region:'Europa',text:'Texto de Marx e Engels inserido nas revoluções europeias de 1848 e nos debates sobre classes, capitalismo e transformação social.',source:'https://www.marxists.org/archive/marx/works/1848/communist-manifesto/',label:'Obra política'},
  {date:'1848',title:'Revoluções europeias',region:'Europa',text:'Ondas revolucionárias com demandas distintas por constituição, representação, direitos e transformações sociais.',source:'https://www.britannica.com/event/Revolutions-of-1848',label:'Movimento histórico'},
  {date:'1880–1914',title:'Imperialismo e partilha colonial da África',region:'África',text:'A expansão imperial articulou competição entre potências, interesses econômicos e hierarquias raciais; tratados e fronteiras coloniais foram impostos em meio a resistências africanas diversas.',source:'https://www.britannica.com/event/Scramble-for-Africa',label:'História imperial e africana'}
 ]},
 {name:'Guerras e rupturas da ordem',range:'1914–1918',context:'Conflitos de escala mundial, revoluções e colapso de impérios modificaram profundamente a política, as fronteiras e a organização econômica.',events:[
  {date:'1914–1918',title:'Primeira Guerra Mundial',region:'Global',text:'Conflito global que contribuiu para a desintegração de impérios, mudanças territoriais e reorganização das relações internacionais.',source:'https://www.britannica.com/event/World-War-I',label:'História global'},
  {date:'1917–1922',title:'Revoluções russas e formação do Estado soviético',region:'Europa',text:'A queda do czarismo, a tomada do poder pelos bolcheviques e a guerra civil produziram uma nova forma de Estado e disputas sobre partido, revolução e organização econômica.',source:'https://www.britannica.com/event/Russian-Revolution',label:'Revolução e formação do Estado'},
  {date:'1922–1945',title:'Fascismo, nazismo e Holocausto',region:'Europa',text:'Regimes totalitários destruíram instituições plurais, perseguiram opositores e converteram racismo, antissemitismo e expansionismo em políticas estatais de violência e extermínio.',source:'https://encyclopedia.ushmm.org/content/en/article/introduction-to-the-holocaust',label:'Memória histórica e documentação'},
  {date:'1939–1945',title:'Segunda Guerra Mundial',region:'Global',text:'A guerra transformou a ordem internacional, ampliou a destruição civil e militar e abriu caminho para a criação da ONU e para novos debates sobre direitos humanos e responsabilização.',source:'https://www.britannica.com/event/World-War-II',label:'História global'}
 ]},
 {name:'Instituições multilaterais e pós-guerra',range:'1944–1948',context:'A reconstrução do pós-guerra acompanhou a criação de instituições multilaterais e novas normas para a cooperação e a proteção internacional.',events:[
  {date:'1944',title:'Conferência de Bretton Woods',region:'Global',text:'Encontro que definiu bases institucionais para o sistema monetário internacional do pós-guerra.',source:'https://www.imf.org/external/about/histcoop.htm',label:'Instituições econômicas'},
  {date:'1945',title:'Carta das Nações Unidas',region:'Global',text:'Tratado fundador da ONU, que estabeleceu propósitos e princípios para a organização internacional.',source:'https://www.un.org/en/about-us/un-charter/full-text',label:'Documento institucional'},
  {date:'1945–1975',title:'Descolonização afro-asiática e novos Estados',region:'Global',text:'Independências ocorreram por negociação, guerra e mobilização política; novos Estados enfrentaram fronteiras coloniais, desigualdades estruturais e disputas sobre desenvolvimento e não alinhamento.',source:'https://www.un.org/en/global-issues/decolonization/',label:'Fonte institucional · Nações Unidas'},
  {date:'1949',title:'Revolução Chinesa e fundação da República Popular',region:'Ásia',text:'A vitória comunista encerrou a fase principal da guerra civil e fundou a República Popular da China, alterando o equilíbrio político asiático e a Guerra Fria.',source:'https://history.state.gov/milestones/1945-1952/chinese-rev',label:'Fonte institucional · história diplomática'}
 ]},
 {name:'Autoritarismo e transições democráticas',range:'1960–1991',context:'Ditaduras, repressão transnacional, mobilização social e transições constitucionais alteraram regimes e instituições nas Américas e na Europa.',events:[
  {date:'1960–1990',title:'Ditaduras latino-americanas e Operação Condor',region:'Américas',text:'Regimes autoritários suspenderam direitos e competição política; a coordenação repressiva transnacional conectou órgãos de segurança de diferentes países sul-americanos.',source:'https://nsarchive.gwu.edu/project/operation-condor',label:'Arquivo documental'},
  {date:'1988',title:'Constituição da República Federativa do Brasil',region:'Brasil',text:'A Constituição de 1988 reorganizou o Estado brasileiro e estabeleceu direitos e instituições da ordem democrática vigente.',source:'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',label:'Fonte constitucional'},
  {date:'1989',title:'Queda do Muro de Berlim',region:'Europa',text:'A abertura do Muro tornou-se símbolo da crise dos regimes comunistas do Leste Europeu e do fim da divisão da Alemanha.',source:'https://www.bpb.de/themen/deutsche-teilung/berliner-mauer/',label:'Transformação geopolítica'}
 ]},
 {name:'Reconfiguração global e crises',range:'1991–2008',context:'A dissolução da União Soviética e crises financeiras posteriores reconfiguraram debates sobre globalização, integração econômica e governança.',events:[
  {date:'1991',title:'Dissolução da União Soviética',region:'Global',text:'Fim formal da URSS e reorganização de Estados e relações internacionais na Eurásia.',source:'https://www.britannica.com/event/the-collapse-of-the-Soviet-Union',label:'Mudança geopolítica'},
  {date:'2001–2021',title:'11 de setembro e as guerras no Afeganistão e no Iraque',region:'Global',text:'Os atentados de 2001 reorientaram políticas de segurança e intervenções militares. As guerras posteriores tiveram fundamentos jurídicos, objetivos e consequências distintas, debatidos por instituições e sociedades afetadas.',source:'https://history.state.gov/milestones/2001-2008/afghanistan',label:'Fonte institucional · história diplomática'},
  {date:'2008',title:'Crise financeira global',region:'Global',text:'Crise sistêmica que expôs fragilidades financeiras e reacendeu debates sobre regulação, risco e papel do Estado.',source:'https://www.federalreservehistory.org/essays/great-recession-and-its-aftermath',label:'História econômica'}
 ]},
 {name:'Mundo contemporâneo',range:'2010–2026',context:'Protestos, compromissos climáticos, choques sanitários, transformações tecnológicas e disputas geopolíticas colocam à prova instituições, direitos e formas de cooperação internacional.',events:[
  {date:'2010–2012',title:'Primavera Árabe: protestos e trajetórias divergentes',region:'África',text:'Mobilizações contra autoritarismo, corrupção, desemprego e violência estatal produziram trajetórias nacionais divergentes, com transições, repressões e conflitos.',source:'https://www.britannica.com/event/Arab-Spring',label:'História política contemporânea'},
  {date:'2015',title:'Acordo de Paris e governança climática global',region:'Global',text:'O acordo estabeleceu um marco multilateral para compromissos nacionais de redução de emissões e adaptação, com mecanismos de transparência e ciclos de atualização; sua eficácia depende da implementação e do financiamento.',source:'https://unfccc.int/process-and-meetings/the-paris-agreement',label:'Tratado internacional'},
  {date:'2020',title:'Pandemia de COVID-19',region:'Global',text:'Crise sanitária global com impactos sobre saúde pública, mobilidade, produção e coordenação institucional.',source:'https://www.who.int/emergencies/diseases/novel-coronavirus-2019',label:'Saúde global'}
 ]}
];

const commonsVisual=(file,alt,credit,license='Licença conforme ficha de origem')=>({
 src:'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file)+'?width=1280',
 alt,caption:file.replace(/\\.(jpg|jpeg|png)$/i,'').replace(/_/g,' '),credit,license,
 page:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file.replace(/ /g,'_'))
});
const timelinePeriodVisuals=[
 commonsVisual('Raphael School of Athens.jpg','A Escola de Atenas, afresco de Rafael, evoca o pensamento clássico e a formação da filosofia política.','Rafael · c. 1509–1511'),
 commonsVisual('Magna Carta (1215) - BL Cotton MS Augustus II 106.jpg','Manuscrito da Magna Carta, documento inglês de 1215.','British Library · manuscrito de 1215'),
 commonsVisual('Westfaelischer Friede in Muenster (Gerard Terborch 1648).jpg','Pintura histórica da ratificação do Tratado de Münster, parte da Paz de Vestfália.','Gerard ter Borch · 1648'),
 commonsVisual('Jacques-Louis David - Serment du Jeu de paume, le 20 juin 1789 - P67 - musée Carnavalet - 3.jpg','Jacques-Louis David representa o Juramento do Jogo da Péla, episódio político da Revolução Francesa.','Jacques-Louis David · 1789'),
 commonsVisual('Eisenwalzwerk (Moderne Cyklopen) - Adolf Friedrich Erdmann von Menzel (Alte Nationalgalerie).jpg','A usina de laminagem de ferro, pintura de Adolf von Menzel sobre trabalho industrial.','Adolf von Menzel · 1872–1875'),
 commonsVisual('Aerial Photography on the Western Front, 1916. HU100394.jpg','Fotografia aérea de trincheiras na Frente Ocidental durante a Primeira Guerra Mundial.','No. 10 Squadron RFC · 9 jun. 1916'),
 commonsVisual('Frank Forde signing the UN Charter.jpg','Frank Forde assina a Carta das Nações Unidas em nome da Austrália.','Department of Information, Australian Government · 26 jun. 1945'),
 commonsVisual('Assembleia Constituinte (37023751884).jpg','Plenário da Assembleia Nacional Constituinte brasileira durante a aprovação do projeto de Constituição.','Arquivo/Senado Federal · 22 set. 1988','CC BY 2.0'),
 commonsVisual('Soviet Union change 1991-08-25.png','Mapa da transformação territorial da União Soviética em 1991.','Golbez · 2016 · CC BY-SA 4.0','CC BY-SA 4.0'),
 commonsVisual('Tahrir Square on April 1 2011.jpg','Manifestantes ocupam a Praça Tahrir, no Cairo, durante a Primavera Árabe.','Lilian Wagdy · 1 abr. 2011 · CC BY 2.0','CC BY 2.0')
];
const timelineEventVisuals={
 'Reformas de Clístenes em Atenas':commonsVisual('Raphael School of Athens.jpg','A Escola de Atenas, representação renascentista da tradição filosófica grega — não retrato de Clístenes.','Rafael · c. 1509–1511'),
 'Pensamento político chinês clássico':commonsVisual('Confucius3.jpg','Confúcio e seus estudantes em uma representação pictórica da dinastia Qing, posterior ao período clássico.','Autor não identificado · dinastia Qing'),
 'República romana e transformação imperial':commonsVisual('Ancient ruins of The Roman Forum.jpg','Ruínas do Fórum Romano, centro cívico e político da Roma antiga.','RonFost · CC BY-SA 4.0','CC BY-SA 4.0'),
 'Magna Carta':commonsVisual('Magna Carta (1215) - BL Cotton MS Augustus II 106.jpg','Manuscrito da Magna Carta preservado pela British Library.','British Library · 1215'),
 'Expansão imperial e colonialismo atlântico':commonsVisual('16th century Portuguese Spanish trade routes.png','Mapa das rotas oceânicas portuguesas e espanholas no século XVI.','Uxbona · mapa derivado de dados topográficos NASA · domínio público'),
 'Revoluções inglesas e rearranjo constitucional':commonsVisual('The Execution of Charles I of England.jpg','Pintura do século XVII que representa a execução de Carlos I e a crise constitucional inglesa.','Autor não identificado · c. 1649'),
 'Paz de Vestfália':commonsVisual('Westfaelischer Friede in Muenster (Gerard Terborch 1648).jpg','Ratificação do Tratado de Münster em 1648, parte da Paz de Vestfália.','Gerard ter Borch · 1648'),
 'Declaração de Independência dos Estados Unidos':commonsVisual('Declaration of Independence (1819), by John Trumbull.jpg','John Trumbull representa a apresentação da Declaração de Independência ao Congresso Continental.','John Trumbull · 1819'),
 'Revolução Francesa':commonsVisual('Storming the bastille.jpg','Gravura colorida do assalto à Bastilha, em 14 de julho de 1789.','Gravura histórica · 1789'),
 'Revolução Haitiana e independência':commonsVisual('Toussaint Louverture par Pierre-Charles Baquoy.jpg','Gravura de Toussaint Louverture produzida em 1802 por Pierre-Charles Baquoy.','Pierre-Charles Baquoy · 1802'),
 'Abolicionismos e emancipações':commonsVisual('EndOfSlaveTrade.jpg','Gravura que registra a abolição britânica do tráfico transatlântico de escravizados em 1807.','Gravura histórica · 1807'),
 'Congresso de Viena e equilíbrio europeu':commonsVisual('CongressVienna.jpg','Jean-Baptiste Isabey retrata o Congresso de Viena, reunião diplomática de 1814–1815.','Jean-Baptiste Isabey · 1814–1815'),
 'Publicação do Manifesto Comunista':commonsVisual('Communist-manifesto--first-page.jpg','Primeira página de uma edição do Manifesto Comunista publicada em fevereiro de 1848.','Karl Marx e Friedrich Engels · 1848'),
 'Revoluções europeias':commonsVisual('Paris-Feb-1848.jpg','Pintura histórica das barricadas e da revolução de fevereiro de 1848 em Paris.','Imagem histórica · 1848'),
 'Imperialismo e partilha colonial da África':commonsVisual('Africa after the Berlin Conference.jpg','Mapa político da África após a Conferência de Berlim, com reivindicações coloniais em 1885.','Justus Perthes · 1885'),
 'Primeira Guerra Mundial':commonsVisual('Aerial Photography on the Western Front, 1916. HU100394.jpg','Fotografia aérea das trincheiras britânicas e alemãs na Frente Ocidental.','No. 10 Squadron RFC · 1916'),
 'Revoluções russas e formação do Estado soviético':commonsVisual('The Attack on the Winter Palace, Petrograd, 1917 Art.IWMART992.jpg','Representação artística do ataque ao Palácio de Inverno em Petrogrado, em 1917.','E. Barnard Lintott · 1917'),
 'Fascismo, nazismo e Holocausto':commonsVisual('Birkenau gate.JPG','Portão de Auschwitz II-Birkenau, fotografado como registro memorial do local histórico.','Michel Zacharz · 2006 · CC BY-SA 2.5','CC BY-SA 2.5'),
 'Segunda Guerra Mundial':commonsVisual('Normandy landings.jpg','Desembarque aliado na Normandia durante a Segunda Guerra Mundial.','U.S. Army · 6 jun. 1944 · domínio público'),
 'Conferência de Bretton Woods':commonsVisual('Coe Bretton Woods 1944.jpg','Participantes reunidos após a abertura da Conferência de Bretton Woods.','National Archives and Records Administration · 1944 · domínio público'),
 'Carta das Nações Unidas':commonsVisual('Frank Forde signing the UN Charter.jpg','Frank Forde assina a Carta da ONU em nome da Austrália.','Australian Government, Department of Information · 1945 · domínio público'),
 'Descolonização afro-asiática e novos Estados':commonsVisual("Ghana's Independence Arch.jpg",'Arco da Independência em Acra, memorial da independência de Gana em 1957; fotografia de 2017.','Fkoku · 2017 · CC BY-SA 4.0','CC BY-SA 4.0'),
 'Revolução Chinesa e fundação da República Popular':commonsVisual('Mao Proclaiming New China.JPG','Registro fotográfico da proclamação da República Popular da China em 1 de outubro de 1949.','Registro histórico · 1949'),
 'Ditaduras latino-americanas e Operação Condor':commonsVisual('Operation Condor Foundation Act, “Minutes of the Conclusion of the First Interamerican Meeting on National Intelligence,” Secret, November 28, 1975.png','Ata desclassificada que documenta a fundação da Operação Condor em 28 de novembro de 1975.','LAR1984 · 2020 · CC BY-SA 4.0','CC BY-SA 4.0'),
 'Constituição da República Federativa do Brasil':commonsVisual('Assembleia Constituinte (37023751884).jpg','Plenário da Assembleia Nacional Constituinte em 22 de setembro de 1988.','Arquivo/Senado Federal · 1988 · CC BY 2.0','CC BY 2.0'),
 'Queda do Muro de Berlim':commonsVisual('0618 1989 Berlin Mauer (28 dec) (14122161677).jpg','Registro da abertura e transformação do Muro de Berlim em dezembro de 1989.','Aad van der Drift · 28 dez. 1989 · CC BY 2.0','CC BY 2.0'),
 'Dissolução da União Soviética':commonsVisual('Soviet Union change 1991-08-25.png','Mapa da transformação territorial da União Soviética durante sua dissolução em 1991.','Golbez · CC BY-SA 4.0','CC BY-SA 4.0'),
 '11 de setembro e as guerras no Afeganistão e no Iraque':commonsVisual('2001afghan.jpg','Mapa da situação no Afeganistão antes de outubro de 2001; visual de contexto geopolítico, não dos atentados.','Mapa histórico · CC BY-SA 3.0','CC BY-SA 3.0'),
 'Crise financeira global':{kind:'financial',alt:'Ilustração editorial original da AVANTY sobre instabilidade financeira, mercados e transmissão sistêmica.'},
 'Primavera Árabe: protestos e trajetórias divergentes':commonsVisual('Tahrir Square on April 1 2011.jpg','Manifestação popular na Praça Tahrir, Cairo, em 1 de abril de 2011.','Lilian Wagdy · 2011 · CC BY 2.0','CC BY 2.0'),
 'Acordo de Paris e governança climática global':commonsVisual('Adoption of the Paris Agreement (26122982356).jpg','Delegados celebram a adoção do Acordo de Paris na COP21, em 12 de dezembro de 2015.','UNclimatechange · 2015 · CC BY 2.0','CC BY 2.0'),
 'Pandemia de COVID-19':commonsVisual('Regent Street Central London UK COVID 19 Empty Street.jpg','Regent Street, em Londres, durante o lockdown de maio de 2020.','Kwh1050 · 23 mai. 2020 · CC BY-SA 4.0','CC BY-SA 4.0')
};

function initTimeline(){
 const root=$('[data-av-experience="global-timeline"]');if(!root)return;
 const range=$('#av-timeline-range'),title=$('#av-timeline-period'),context=$('#av-timeline-context'),eventsBox=$('#av-timeline-events'),compare=$('#av-timeline-compare'),second=$('#av-timeline-second'),compareOut=$('#av-timeline-compare-output');
 let region='all';
 second.innerHTML=timelinePeriods.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join('');
 second.value='3';
 function imageURL(art){return art?.src||(art?.file?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(art.file)+'?width=1280':'');}
 function imageCredit(art){return '<figcaption><span>'+esc(art.credit||art.license||'Wikimedia Commons')+'</span><a href="'+esc(art.page||'https://commons.wikimedia.org/')+'" target="_blank" rel="noopener noreferrer">ORIGEM ↗</a></figcaption>';}
 function renderTimelineArt(art,kind){
  if(art?.kind==='financial')return '<figure class="'+kind+' av-financial-art" aria-label="'+esc(art.alt)+'"><svg viewBox="0 0 720 360" role="img" aria-label="'+esc(art.alt)+'"><defs><linearGradient id="av-market-wine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bd8d73"/><stop offset=".48" stop-color="#71364c"/><stop offset="1" stop-color="#21171d"/></linearGradient></defs><rect width="720" height="360" fill="url(#av-market-wine)"/><g fill="none" stroke="#e5d1b5" opacity=".55"><path d="M0 70H720M0 145H720M0 220H720M0 295H720M90 0V360M210 0V360M330 0V360M450 0V360M570 0V360" stroke-width="1"/><path d="M34 92L118 70 180 95 246 82 302 130 360 112 423 167 482 151 536 246 610 230 684 291" stroke="#f0c9b8" stroke-width="5"/><path d="M34 310L118 275 180 290 246 225 302 243 360 178 423 210 482 152 536 180 610 94 684 68" stroke="#c7c0aa" stroke-width="2" stroke-dasharray="6 8"/></g><g fill="#f4e7d6" font-family="Georgia,serif"><text x="38" y="42" font-size="19" letter-spacing="5">SYSTEMIC SHOCK</text><text x="38" y="337" font-size="13" letter-spacing="3">CREDIT · LIQUIDITY · CONTAGION</text></g></svg><figcaption><span>Ilustração editorial original AVANTY · 2008</span><span>Mercados e transmissão sistêmica</span></figcaption></figure>';
  const src=imageURL(art);if(!src)return '<figure class="'+kind+' av-art-unavailable" aria-hidden="true"></figure>';
  return '<figure class="'+kind+'"><img src="'+esc(src)+'" alt="'+esc(art.alt||'Imagem histórica de referência')+'" loading="lazy" decoding="async"><div class="av-art-image-shade" aria-hidden="true"></div>'+imageCredit(art)+'</figure>';
 }
 function renderEvents(index){
  const p=timelinePeriods[index],list=p.events.filter(e=>region==='all'||e.region===region);
  return '<div class="av-era-block"><div class="av-era-block-head"><small>'+esc(p.range)+'</small><strong>'+esc(p.name)+'</strong></div><div class="av-era-events">'+(list.length?list.map(e=>{const art=timelineEventVisuals[e.title]||timelinePeriodVisuals[index];return '<article class="av-era-event"><div class="av-event-date">'+esc(e.date)+'</div><div class="av-event-main">'+renderTimelineArt(art,'av-event-art')+'<span>'+esc(e.region)+' · '+esc(e.label)+'</span><h3>'+esc(e.title)+'</h3><p>'+esc(e.text)+'</p><a class="av-event-source" href="'+esc(e.source)+'" target="_blank" rel="noopener noreferrer">CONSULTAR FONTE HISTÓRICA ↗</a></div></article>';}).join(''):'<p class="av-timeline-empty">Não há eventos deste recorte para o filtro regional selecionado.</p>')+'</div></div>';
 }
 function render(){
  const i=+range.value,p=timelinePeriods[i];title.textContent=p.name;
  const eraArt=timelinePeriodVisuals[i]||timelinePeriodVisuals[0];
  context.innerHTML=renderTimelineArt(eraArt,'av-timeline-era-art')+'<div class="av-timeline-context-copy"><span>'+esc(p.range)+'</span><p>'+esc(p.context)+'</p></div>';
  eventsBox.innerHTML=renderEvents(i);
  $$('.av-timeline-era-art img,.av-event-art img',root).forEach(img=>img.addEventListener('error',()=>img.closest('figure')?.classList.add('is-unavailable'),{once:true}));
  second.disabled=!compare.checked;compareOut.hidden=!compare.checked;
  if(compare.checked){const j=+second.value;compareOut.innerHTML='<div><small>PERÍODO A</small>'+renderEvents(i)+'</div><div><small>PERÍODO B</small>'+renderEvents(j)+'</div>';$$('.av-event-art img',compareOut).forEach(img=>img.addEventListener('error',()=>img.closest('figure')?.classList.add('is-unavailable'),{once:true}));}
 }
 range.addEventListener('input',render);compare.addEventListener('change',render);second.addEventListener('change',render);
 $$('[data-timeline-region]').forEach(b=>b.addEventListener('click',()=>{region=b.dataset.timelineRegion;$$('[data-timeline-region]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));
 render();
}


/* 03B — Formation map filters and accessible, non-linear reading route. */
function initFormationMap(){
 const root=$('[data-formation-map]');if(!root)return;
 const cards=$$('[data-formation-field]',root),filters=$$('[data-formation-filter]',root);
 const search=$('[data-search]',root),count=$('#formation-map-count',root),empty=$('#formation-map-empty',root);
 let active='all';
 const normalizeText=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
 function update(){
  const query=normalizeText(search?search.value.trim():'');
  cards.forEach(card=>{const domainMatch=active==='all'||card.dataset.fieldDomain===active;const textMatch=!query||normalizeText(card.textContent||'').includes(query);card.classList.toggle('is-domain-filtered',!(domainMatch&&textMatch))});
  const shown=cards.filter(card=>!card.classList.contains('is-domain-filtered')).length;
  if(count)count.textContent=String(shown).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0')+' CAMPOS VISÍVEIS';
  if(empty)empty.hidden=shown!==0;
  filters.forEach(button=>{const selected=button.dataset.formationFilter===active;button.setAttribute('aria-pressed',String(selected));button.classList.toggle('is-active',selected)});
 }
 filters.forEach(button=>button.addEventListener('click',()=>{active=button.dataset.formationFilter||'all';update()}));
 if(search)search.addEventListener('input',update);
 update();
}

function initFormationSequence(){
 const root=$('[data-formation-sequence]');if(!root)return;
 const steps=$$('[data-formation-step]',root),number=$('#formation-sequence-number',root),
  period=$('#formation-sequence-period',root),era=$('#formation-sequence-era',root),
  name=$('#formation-sequence-name',root),description=$('#formation-sequence-description',root),
  question=$('#formation-sequence-question',root),link=$('#formation-sequence-link',root),
  count=$('#formation-sequence-count',root),fill=$('#formation-sequence-progress-fill',root),
  progress=root.querySelector('[role="progressbar"]'),prev=$('[data-formation-prev]',root),next=$('[data-formation-next]',root);
 const route=[
  {period:'ANTIGUIDADE · SÉC. V A.C. A SÉC. V',era:'A CIDADE COMO PRIMEIRO LABORATÓRIO POLÍTICO',name:'Polis, cidadania e virtude',description:'Platão e Aristóteles investigam justiça, regimes, constituição, cidadania e finalidade da comunidade política. A vida coletiva torna-se uma pergunta filosófica sobre o que é uma cidade justa.',question:'O que faz de uma comunidade uma comunidade justa?',href:'#filosofia',cta:'Abrir Filosofia política'},
  {period:'RENASCIMENTO · SÉC. XV–XVI',era:'O PODER VISTO POR DENTRO DA HISTÓRIA',name:'Estado, conflito e razão de Estado',description:'Maquiavel desloca a análise para a ação política, os conflitos, a fundação e a conservação do poder. A política passa a ser examinada também por suas circunstâncias, instituições e relações de força.',question:'Como uma ordem política nasce, se conserva e se transforma?',href:'#estado',cta:'Investigar Estado e instituições'},
  {period:'MODERNIDADE · SÉC. XVII–XVIII',era:'SOBERANIA, DIREITOS E CONTRATO',name:'Soberania, direitos e contrato',description:'Hobbes, Locke, Montesquieu e Rousseau discutem autoridade, consentimento, liberdade e limites institucionais. A pergunta passa a incluir como o poder pode ser constituído e contido.',question:'Como obedecer às leis sem entregar a liberdade?',href:'#direito',cta:'Explorar direito e constituição'},
  {period:'SÉCULO XIX · INDUSTRIALIZAÇÃO E NAÇÃO',era:'A SOCIEDADE, O TRABALHO E A DESIGUALDADE',name:'Capital, classe, nação e democracia',description:'Marx, Tocqueville, Mill e outros autores examinam industrialização, representação, igualdade social, trabalho e conflito. A economia e as novas formas de participação entram no centro da análise política.',question:'Como a economia transforma a sociedade e as instituições?',href:'#economia',cta:'Investigar economia política'},
  {period:'SÉCULOS XX–XXI · ORDEM CONTEMPORÂNEA',era:'BUROCRACIA, HEGEMONIA E ORDEM GLOBAL',name:'Burocracia, hegemonia e ordem global',description:'Weber, Gramsci, Arendt, Dahl, Foucault e teorias contemporâneas ampliam os objetos e métodos. Poder, cultura, democracia, instituições e relações internacionais passam a ser lidos em escalas conectadas.',question:'Como as estruturas de poder se reproduzem — e como podem mudar?',href:'#ri',cta:'Abrir relações internacionais'}
 ];
 let active=0;
 function select(index,focus){
  active=Math.max(0,Math.min(route.length-1,index));
  const item=route[active];
  steps.forEach((button,i)=>{
   const selected=i===active;
   button.setAttribute('aria-pressed',String(selected));
   button.classList.toggle('is-active',selected);
   button.tabIndex=selected?0:-1;
  });
  number.textContent=String(active+1).padStart(2,'0');
  period.textContent=item.period;
  era.textContent=item.era;
  name.textContent=item.name;
  description.textContent=item.description;
  question.textContent=item.question;
  link.href=item.href;
  link.innerHTML=esc(item.cta)+' <span aria-hidden="true">↗</span>';
  count.textContent=String(active+1).padStart(2,'0')+' / '+String(route.length).padStart(2,'0');
  if(fill)fill.style.width=(active/(route.length-1)*100)+'%';
  if(progress)progress.setAttribute('aria-valuenow',String(active+1));
  if(prev)prev.disabled=active===0;
  if(next)next.disabled=active===route.length-1;
  if(focus)steps[active].focus();
 }
 steps.forEach((button,i)=>{
  button.addEventListener('click',()=>select(i,false));
  button.addEventListener('keydown',event=>{
   let target=i;
   if(event.key==='ArrowRight')target=(i+1)%steps.length;
   else if(event.key==='ArrowLeft')target=(i-1+steps.length)%steps.length;
   else if(event.key==='Home')target=0;
   else if(event.key==='End')target=steps.length-1;
   else return;
   event.preventDefault();select(target,true);
  });
 });
 prev?.addEventListener('click',()=>select(active-1,false));
 next?.addEventListener('click',()=>select(active+1,false));
 select(0,false);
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
const authorPortraitDirectory={"plato":{"url":"https://upload.wikimedia.org/wikipedia/commons/d/db/Plato_bust.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Busto de Platão","credit":"Busto clássico","creditUrl":"https://commons.wikimedia.org/wiki/File:Plato_bust.png"},"aristotle":{"url":"https://upload.wikimedia.org/wikipedia/commons/6/65/Aristotle.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Representação histórica de Aristóteles","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Aristotle.jpg"},"machiavelli":{"url":"https://upload.wikimedia.org/wikipedia/commons/d/dd/Niccolo_Machiavelli.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de Nicolau Maquiavel","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Niccolo_Machiavelli.jpg"},"hobbes":{"url":"https://upload.wikimedia.org/wikipedia/commons/d/d8/Thomas_Hobbes_%28portrait%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de Thomas Hobbes","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Thomas_Hobbes_(portrait).jpg"},"locke":{"url":"https://upload.wikimedia.org/wikipedia/commons/8/8a/JohnLocke.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de John Locke","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:JohnLocke.jpg"},"rousseau":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Allan_Ramsay_-_Jean-Jacques_Rousseau_%281712_-_1778%29_-_Google_Art_Project.jpg/1280px-Allan_Ramsay_-_Jean-Jacques_Rousseau_%281712_-_1778%29_-_Google_Art_Project.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail","alt":"Retrato de Jean-Jacques Rousseau","credit":"Retrato de Allan Ramsay","creditUrl":"https://commons.wikimedia.org/wiki/File:Allan_Ramsay_-_Jean-Jacques_Rousseau_(1712_-_1778)_-_Google_Art_Project.jpg"},"smith":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/AdamSmith.jpg/1280px-AdamSmith.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail","alt":"Retrato de Adam Smith","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:AdamSmith.jpg"},"marx":{"url":"https://upload.wikimedia.org/wikipedia/commons/f/fc/Karl_Marx.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de Karl Marx","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Karl_Marx.jpg"},"weber":{"url":"https://upload.wikimedia.org/wikipedia/commons/4/40/Max_Weber_1878.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato fotográfico de Max Weber","credit":"Fotografia histórica","creditUrl":"https://commons.wikimedia.org/wiki/File:Max_Weber_1878.jpg"},"arendt":{"url":"https://upload.wikimedia.org/wikipedia/commons/8/81/Hannah_Arendt_1924.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato fotográfico de Hannah Arendt","credit":"Fotografia de 1924","creditUrl":"https://commons.wikimedia.org/wiki/File:Hannah_Arendt_1924.jpg"},"dahl":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Robert_A._Dahl_in_the_Classroom_%28cropped%29.jpg/960px-Robert_A._Dahl_in_the_Classroom_%28cropped%29.jpg","alt":"Robert A. Dahl em sala de aula","credit":"Fotografia de arquivo","creditUrl":"https://commons.wikimedia.org/wiki/File:Robert_A._Dahl_in_the_Classroom_(cropped).jpg"},"rawls":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/John_Rawls_%281971_photo_portrait%29.jpg/960px-John_Rawls_%281971_photo_portrait%29.jpg","alt":"Retrato fotográfico de John Rawls","credit":"Fotografia de 1971","creditUrl":"https://commons.wikimedia.org/wiki/File:John_Rawls_(1971_photo_portrait).jpg"},"confucius":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Portrait_of_Konfucius%2C_18th_century.jpg/960px-Portrait_of_Konfucius%2C_18th_century.jpg","alt":"Representação pictórica posterior de Confúcio","credit":"Pintura chinesa do século XVIII","creditUrl":"https://commons.wikimedia.org/wiki/File:Portrait_of_Konfucius%2C_18th_century.jpg"},"montesquieu":{"url":"https://upload.wikimedia.org/wikipedia/commons/e/e4/Charles_Montesquieu.jpg","alt":"Retrato de Montesquieu","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Charles_Montesquieu.jpg"},"mill":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/JohnStuartMill.jpg/960px-JohnStuartMill.jpg","alt":"Retrato de John Stuart Mill","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:JohnStuartMill.jpg"},"burke":{"url":"https://upload.wikimedia.org/wikipedia/commons/5/50/Burke.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de Edmund Burke","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Burke.jpg"},"ibn-khaldun":{"url":"https://upload.wikimedia.org/wikipedia/commons/0/03/Ibn_Khald%C5%ABn.jpg","alt":"Representação imaginária de Ibn Khaldun","credit":"Imagem imaginária · não é retrato contemporâneo","creditUrl":"https://commons.wikimedia.org/wiki/File:Ibn_Khald%25C5%25ABn.jpg"},"tocqueville":{"url":"https://upload.wikimedia.org/wikipedia/commons/5/5b/Portrait_of_Alexis_de_Tocqueville.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de Alexis de Tocqueville","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Portrait_of_Alexis_de_Tocqueville.jpg"},"luxemburg":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Rosa_Luxemburg.jpg/1280px-Rosa_Luxemburg.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail","alt":"Retrato fotográfico de Rosa Luxemburg","credit":"Fotografia histórica","creditUrl":"https://commons.wikimedia.org/wiki/File:Rosa_Luxemburg.jpg"},"gramsci":{"url":"https://upload.wikimedia.org/wikipedia/commons/e/e6/Gramsci.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled","alt":"Retrato de Antonio Gramsci","credit":"Retrato histórico","creditUrl":"https://commons.wikimedia.org/wiki/File:Gramsci.png"}};
function authorThumb(url,width){
 // Wikimedia: usa a miniatura redimensionada (rápida e nítida) em vez do arquivo original.
 const m=String(url||'').match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^?\/]+)(\?.*)?$/i);
 if(!m)return url;
 const file=m[3],ext=(file.split('.').pop()||'').toLowerCase();
 if(!/^(jpe?g|png|webp)$/.test(ext))return url;
 return m[1]+'/thumb/'+m[2]+'/'+file+'/'+width+'px-'+file;
}
function authorInitials(name){
 const parts=String(name||'').split(/\s+/).filter(Boolean);
 return ((parts[0]||'')[0]||'')+((parts.length>1?parts[parts.length-1]:'')[0]||'');
}
function authorPortraitMarkup(person){
 const portrait=authorPortraitDirectory[person.id];
 const mono='<span class="av-portrait-monogram" aria-hidden="true">'+esc(authorInitials(person.name).toUpperCase())+'</span>';
 if(!portrait)return '<figure class="av-author-portrait av-author-portrait-missing" role="img" aria-label="Retrato não cadastrado"><div class="av-portrait-mat">'+mono+'</div><figcaption><span>Retrato não disponível</span></figcaption></figure>';
 return '<figure class="av-author-portrait"><div class="av-portrait-mat">'+mono+'<img src="'+esc(authorThumb(portrait.url,560))+'" data-full="'+esc(portrait.url)+'" alt="'+esc(portrait.alt)+'" loading="lazy" decoding="async"></div><figcaption><span>'+esc(portrait.credit)+'</span><a href="'+esc(portrait.creditUrl)+'" target="_blank" rel="noopener noreferrer">Origem da imagem ↗</a></figcaption></figure>';
}
function bindPortraitFallback(scope){
 Array.prototype.forEach.call((scope||document).querySelectorAll('.av-author-portrait img'),function(img){
  if(img.__bound)return;img.__bound=true;
  const fail=function(){
   if(!img.__retried&&img.dataset.full&&img.src!==img.dataset.full){img.__retried=true;img.src=img.dataset.full;return;}
   const fig=img.closest('.av-author-portrait');if(fig)fig.classList.add('av-author-portrait-missing');img.remove();
  };
  img.addEventListener('error',fail);
  if(img.complete&&img.naturalWidth===0)fail();
 });
}
function initAuthorCompare(){
 const root=$('[data-av-experience="author-comparison"]');if(!root)return;
 const a=$('#av-author-a'),b=$('#av-author-b'),lens=$('#av-author-lens'),out=$('#av-author-comparison');let mode='visual';
 [a,b].forEach(sel=>{sel.innerHTML=authors.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('')});a.value='hobbes';b.value='locke';
 const dimensions=[['state','Estado'],['freedom','Liberdade'],['equality','Igualdade'],['economy','Economia'],['institutions','Instituições']];
 function render(){const A=authors.find(x=>x.id===a.value),B=authors.find(x=>x.id===b.value);if(!A||!B)return;
  const visibleDimensions=lens.value==='all'?dimensions:dimensions.filter(([key])=>key===lens.value);
  if(mode==='visual'){out.innerHTML='<div class="av-author-pair"><article><span>'+esc(A.life)+'</span><h3>'+esc(A.name)+'</h3>'+authorPortraitMarkup(A)+'<small>'+esc(A.work)+'</small><p>'+esc(A.question)+'</p></article><div class="av-author-axis">'+visibleDimensions.map(([k,label])=>'<div><small>'+label+'</small><section><span>'+esc(A.name)+'</span><p>'+esc(A[k])+'</p><span>'+esc(B.name)+'</span><p>'+esc(B[k])+'</p></section></div>').join('')+'</div><article><span>'+esc(B.life)+'</span><h3>'+esc(B.name)+'</h3>'+authorPortraitMarkup(B)+'<small>'+esc(B.work)+'</small><p>'+esc(B.question)+'</p></article></div>';}
  else if(mode==='analytical'){out.innerHTML='<div class="av-author-analysis"><article><small>PONTO DE PARTIDA</small><h3>'+esc(A.name)+'</h3>'+authorPortraitMarkup(A)+'<p>'+esc(A.question)+'</p>'+visibleDimensions.map(([k,label])=>'<p><b>'+label+'</b><br>'+esc(A[k])+'</p>').join('')+'</article><div class="av-author-analysis-divider">EM<br>CONTRASTE</div><article><small>PONTO DE PARTIDA</small><h3>'+esc(B.name)+'</h3>'+authorPortraitMarkup(B)+'<p>'+esc(B.question)+'</p>'+visibleDimensions.map(([k,label])=>'<p><b>'+label+'</b><br>'+esc(B[k])+'</p>').join('')+'</article><p class="av-author-synthesis"><b>TENSÃO PARA INVESTIGAR</b> Quais pressupostos, problemas, conceitos e consequências institucionais diferenciam as duas abordagens? A comparação não elimina diferenças de época, gênero textual e contexto.</p></div>';}
  else {out.innerHTML='<div class="av-author-sources"><article><span>REFERÊNCIA PRINCIPAL</span><h3>'+esc(A.name)+'</h3>'+authorPortraitMarkup(A)+'<p>'+esc(A.work)+'</p><a href="'+esc(A.source)+'" target="_blank" rel="noopener">Consultar referência ↗</a><small>Consulte também os registros e materiais do autor na Biblioteca AVANTY.</small></article><article><span>REFERÊNCIA PRINCIPAL</span><h3>'+esc(B.name)+'</h3>'+authorPortraitMarkup(B)+'<p>'+esc(B.work)+'</p><a href="'+esc(B.source)+'" target="_blank" rel="noopener">Consultar referência ↗</a><small>Consulte também os registros e materiais do autor na Biblioteca AVANTY.</small></article></div>';}
 bindPortraitFallback(out);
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
 'NY.GDP.PCAP.CD':{label:'PIB per capita em dólares correntes',unit:'USD',scale:1e3,suffix:' mil dólares',digits:2},
 'NE.TRD.GNFS.ZS':{label:'Comércio exterior (% do PIB)',unit:'%',scale:1,suffix:'%',digits:2},
 'BX.KLT.DINV.WD.GD.ZS':{label:'Investimento estrangeiro direto (% do PIB)',unit:'%',scale:1,suffix:'%',digits:2},
 'SI.POV.GINI':{label:'Índice de Gini',unit:'pontos',scale:1,suffix:' pontos',digits:2}
};
/* 08 — Systems maps distinguish mechanisms, hypotheses and associations */
const systemsData = {"institutions":{"title":"Instituições e desenvolvimento","question":"Como instituições moldam incentivos e capacidades de desenvolvimento?","summary":"Regras previsíveis, capacidade de implementação, investimento e distribuição interagem no tempo. O modelo separa mecanismos discutidos na literatura de hipóteses contextuais e associações que ainda exigem investigação.","image":"https://upload.wikimedia.org/wikipedia/commons/5/5c/1911_Britannica-Architecture-Palace_of_Westminster.png","imageAlt":"Gravura histórica do Palácio de Westminster.","imageCaption":"Palácio de Westminster · Encyclopaedia Britannica · 1911","imageSource":"https://commons.wikimedia.org/wiki/File:1911_Britannica-Architecture-Palace_of_Westminster.png","source":"https://www.worldbank.org/en/publication/wdr2017","sourceLabel":"World Development Report 2017 · Governance and the Law","nodes":[["institutions","Instituições",130,310,"Regras formais e informais que estruturam autoridade, incentivos e coordenação.","ESTRUTURA INSTITUCIONAL"],["rules","Previsibilidade das regras",350,125,"Estabilidade, aplicação e credibilidade das regras que organizam decisões.","INCENTIVOS E COMPROMISSO"],["capacity","Capacidade estatal",350,495,"Recursos, competência administrativa e capacidade de formular e executar políticas.","IMPLEMENTAÇÃO"],["investment","Investimento",590,125,"Formação de capital público e privado, condicionada por risco, retorno e horizonte temporal.","DECISÃO ECONÔMICA"],["infrastructure","Infraestrutura",590,495,"Redes físicas e serviços que conectam pessoas, empresas, mercados e territórios.","CAPACIDADE PRODUTIVA"],["productivity","Produtividade",840,125,"Eficiência com que trabalho, capital, conhecimento e tecnologia geram bens e serviços.","RESULTADO ECONÔMICO"],["distribution","Distribuição de ganhos",840,495,"Forma como renda, oportunidades, custos e benefícios se distribuem entre grupos e regiões.","RESULTADO DISTRIBUTIVO"],["trust","Confiança e cooperação",1080,310,"Expectativas sobre reciprocidade, cumprimento de regras e capacidade de ação coletiva.","RETROALIMENTAÇÃO SOCIAL"]],"edges":[["institutions","rules","mechanism","regras críveis estruturam expectativas","+","O WDR 2017 destaca compromisso crível, coordenação e cooperação como funções das instituições.","O desenho e a aplicação das regras podem reduzir incerteza; seus efeitos dependem de poder, implementação e contexto.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["capacity","rules","mechanism","capacidade sustenta implementação","+","Regras formais produzem efeitos distintos conforme a capacidade de aplicação e execução institucional.","A capacidade estatal influencia a distância entre norma, implementação e resultado observado.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["rules","investment","hypothesis","previsibilidade pode reduzir incerteza","+","A literatura institucional formula a hipótese de que regras previsíveis alteram horizontes de investimento e percepção de risco.","O efeito precisa ser testado considerando estabilidade macroeconômica, acesso a crédito, demanda e estrutura de mercado.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["investment","infrastructure","hypothesis","capital pode financiar infraestrutura","+","Investimento público e privado pode ampliar infraestrutura; composição, financiamento e seleção de projetos alteram o resultado.","A conexão é hipótese contextual: não presume que todo investimento se converta em infraestrutura produtiva.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["infrastructure","productivity","mechanism","conectividade pode reduzir custos","+","Infraestrutura e conectividade podem diminuir custos de transporte, comunicação e coordenação.","O mecanismo depende de qualidade, manutenção, acesso e complementaridade com capital humano e instituições.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["productivity","distribution","association","produtividade e distribuição observadas","±","Ganhos de produtividade e distribuição de renda são fenômenos relacionados, mas não equivalentes.","A direção e a intensidade dependem de salários, propriedade, tributação, tecnologia e mercado de trabalho.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["distribution","trust","hypothesis","desigualdade percebida pode afetar confiança","−","A literatura sobre cooperação e assimetria de poder permite formular hipóteses sobre distribuição, confiança e ação coletiva.","Não é lei universal: confiança também depende de identidade, participação, história e qualidade institucional.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["trust","institutions","association","confiança e desempenho institucional","±","Confiança e instituições podem apresentar relações de mão dupla em diferentes contextos.","A seta organiza uma trilha de investigação e não estabelece causalidade unidirecional.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["capacity","infrastructure","mechanism","capacidade coordena execução","+","Planejamento, compras, regulação e manutenção condicionam a execução de projetos e a prestação de serviços.","A capacidade de implementação liga desenho institucional à entrega de infraestrutura.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"]],"scenarios":{"investment":{"nodes":["rules","investment","infrastructure","productivity","distribution"],"text":"Investigue como previsibilidade, decisão de investimento e infraestrutura podem se relacionar a produtividade e distribuição. Cada elo exige indicadores e explicações alternativas."},"trust":{"nodes":["distribution","trust","institutions","rules","investment"],"text":"O percurso começa por uma hipótese sobre distribuição e confiança e acompanha possíveis retroalimentações sobre instituições, previsibilidade e decisão de investimento. Não representa uma sequência causal já demonstrada."},"rules":{"nodes":["institutions","rules","investment","infrastructure","productivity"],"text":"O percurso destaca como instituições e regras podem estruturar incentivos, investimento e condições de produtividade. O caminho é teórico e precisa de teste empírico."}}},"legitimacy":{"title":"Poder e legitimidade","question":"Por que uma autoridade é reconhecida como legítima — e quando deixa de sê-lo?","summary":"O modelo distingue autoridade, regras, prestação de contas, confiança, consentimento e obediência. Reúne conceitos normativos e sociológicos sem reduzir legitimidade a popularidade ou capacidade coercitiva.","image":"https://upload.wikimedia.org/wikipedia/commons/d/d8/Thomas_Hobbes_%28portrait%29.jpg","imageAlt":"Retrato histórico de Thomas Hobbes, autor do Leviatã.","imageCaption":"Thomas Hobbes · retrato histórico","imageSource":"https://commons.wikimedia.org/wiki/File:Thomas_Hobbes_(portrait).jpg","source":"https://plato.stanford.edu/entries/legitimacy/","sourceLabel":"Stanford Encyclopedia of Philosophy · Political Legitimacy","nodes":[["authority","Autoridade",130,310,"Capacidade reconhecida de emitir decisões e orientar condutas.","PODER POLÍTICO"],["law","Legalidade e regras",350,125,"Normas que delimitam competências, procedimentos e limites ao exercício do poder.","QUADRO JURÍDICO"],["coercion","Coerção",350,495,"Uso ou ameaça de sanção para obter conformidade; não é sinônimo de legitimidade.","RECURSO DE PODER"],["accountability","Prestação de contas",590,125,"Mecanismos de explicação, fiscalização, contestação e responsabilização.","CONTROLE INSTITUCIONAL"],["participation","Participação",590,495,"Canais pelos quais cidadãos e grupos podem influenciar decisões e contestar autoridades.","INCLUSÃO POLÍTICA"],["legitimacy","Legitimidade",840,125,"Justificação normativa e/ou crença social que sustenta a aceitação da autoridade.","RECONHECIMENTO"],["trust","Confiança pública",840,495,"Expectativa de que autoridades e instituições agirão de modo confiável ou justificável.","RELAÇÃO SOCIAL"],["compliance","Conformidade",1080,310,"Adesão às decisões e regras, que pode decorrer de consentimento, hábito, cálculo ou coerção.","COMPORTAMENTO POLÍTICO"]],"edges":[["authority","law","mechanism","competências delimitadas por regras","+","Concepções legais de autoridade relacionam poderes a competências e procedimentos instituídos.","A legalidade ordena a autoridade, mas não resolve sozinha a questão normativa da legitimidade.","https://plato.stanford.edu/entries/legitimacy/","SEP · Political Legitimacy"],["law","accountability","mechanism","regras habilitam controles","+","Constituições e leis podem criar mecanismos de fiscalização, revisão e responsabilização.","A existência formal de controles não garante sua independência ou eficácia.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["participation","legitimacy","hypothesis","participação pode reforçar reconhecimento","+","Participação e inclusão podem contribuir para o reconhecimento de decisões como justificáveis.","O efeito depende de representatividade, informação, igualdade de acesso e resposta institucional.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["accountability","legitimacy","hypothesis","controle pode elevar justificabilidade","+","Mecanismos de responsabilização podem tornar o poder mais contestável e justificável.","A hipótese exige avaliar independência, transparência e capacidade real de correção.","https://plato.stanford.edu/entries/legitimacy/","SEP · Political Legitimacy"],["legitimacy","compliance","mechanism","reconhecimento favorece adesão voluntária","+","A aceitação da autoridade pode contribuir para conformidade sem uso contínuo de coerção.","É um mecanismo sociopolítico proposto; motivos individuais e institucionais variam.","https://plato.stanford.edu/entries/legitimacy/","SEP · Political Legitimacy"],["coercion","compliance","association","sanção e conformidade observadas","±","Coerção pode produzir conformidade observável, mas não equivale a consentimento ou legitimidade.","A associação pode esconder resistência, adaptação estratégica ou custos de repressão.","https://plato.stanford.edu/entries/legitimacy/","SEP · Political Legitimacy"],["trust","legitimacy","association","confiança e reconhecimento","±","Confiança pública e legitimidade podem reforçar-se ou divergir conforme o contexto.","A relação não é unidirecional nem pode ser inferida apenas por medidas de confiança.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["compliance","authority","association","adesão e estabilidade da autoridade","±","A conformidade pode sustentar a operação da autoridade, mas também ocorrer sob coerção ou falta de alternativas.","A linha não presume que obediência prove legitimidade.","https://plato.stanford.edu/entries/legitimacy/","SEP · Political Legitimacy"],["accountability","trust","hypothesis","controle percebido pode afetar confiança","+","Transparência e possibilidade de contestar decisões podem alterar a confiança pública.","A hipótese depende de desempenho, imparcialidade e expectativas sociais.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"]],"scenarios":{"investment":{"nodes":["authority","law","accountability","legitimacy","compliance"],"text":"Investigue como autoridade, regras e controles podem estruturar reconhecimento e conformidade; obediência não deve ser tratada como prova de legitimidade."},"trust":{"nodes":["accountability","trust","legitimacy","compliance"],"text":"O percurso destaca hipóteses sobre prestação de contas, confiança, reconhecimento e conformidade. A associação pode ser recíproca e contextual."},"rules":{"nodes":["authority","law","accountability","legitimacy","compliance"],"text":"O percurso parte da autoridade e das regras e segue até o reconhecimento e a adesão. Para testá-lo, é necessário distinguir legalidade, legitimidade normativa e crença social."}}},"world":{"title":"Comércio e ordem mundial","question":"Como regras, redes produtivas e assimetrias distribuem ganhos e vulnerabilidades no comércio mundial?","summary":"O modelo acompanha regras comerciais, acesso a mercados, cadeias globais de valor, investimento, aprendizado produtivo e distribuição. As conexões indicam canais possíveis e não presumem ganhos automáticos ou equivalentes entre países.","image":"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Map_of_the_world_as_known_to_the_ancients.jpg/1280px-Map_of_the_world_as_known_to_the_ancients.jpg","imageAlt":"Mapa histórico do mundo conhecido na Antiguidade.","imageCaption":"Cartografia histórica · representação do mundo antigo","imageSource":"https://commons.wikimedia.org/wiki/File:Map_of_the_world_as_known_to_the_ancients.jpg","source":"https://www.worldbank.org/en/publication/wdr2020","sourceLabel":"World Development Report 2020 · Global Value Chains","nodes":[["rules","Regras comerciais",130,310,"Acordos, padrões, tarifas e instituições que organizam acesso e previsibilidade no comércio.","GOVERNANÇA COMERCIAL"],["connectivity","Conectividade",350,125,"Infraestrutura logística, digital e institucional que conecta empresas e territórios.","INTEGRAÇÃO"],["policy","Política industrial e comercial",350,495,"Políticas públicas que influenciam capacidades, concorrência, aprendizagem e inserção produtiva.","ESCOLHAS DE POLÍTICA"],["market-access","Acesso a mercados",590,125,"Condições para vender bens e serviços em mercados externos.","OPORTUNIDADE COMERCIAL"],["supply-chains","Cadeias produtivas",590,495,"Etapas de produção, serviços, logística e fornecedores distribuídos entre empresas e países.","ORGANIZAÇÃO PRODUTIVA"],["investment","Investimento",840,125,"Capital que pode ampliar capacidade produtiva, tecnologia e infraestrutura.","FORMAÇÃO DE CAPITAL"],["upgrading","Aprendizado e upgrading",840,495,"Aumento de capacidade, produtividade ou valor agregado dentro das redes produtivas.","CAPACIDADE DINÂMICA"],["distribution","Distribuição e vulnerabilidade",1080,310,"Distribuição de ganhos, empregos, riscos e dependências entre empresas, grupos e países.","EFEITOS DISTRIBUTIVOS"]],"edges":[["rules","market-access","mechanism","regras estruturam acesso","+","Regras e padrões influenciam condições de entrada, comércio e previsibilidade.","O efeito varia conforme capacidade regulatória, poder de barganha e desenho dos acordos.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["connectivity","supply-chains","mechanism","conectividade permite coordenação","+","Logística, transporte e infraestrutura digital permitem coordenar etapas de produção distantes.","Custos, confiabilidade e capacidade local condicionam o alcance do mecanismo.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["market-access","investment","hypothesis","acesso pode atrair investimento","+","A possibilidade de alcançar mercados maiores pode influenciar localização e escala de investimento.","É necessário considerar estabilidade, custos, tecnologia, demanda e políticas nacionais.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["investment","supply-chains","hypothesis","capital pode integrar fornecedores","+","Investimento pode ampliar capacidade e integrar empresas a redes produtivas.","A integração depende de qualificação, escala, infraestrutura, padrões e relações entre empresas líderes e fornecedores.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["supply-chains","upgrading","hypothesis","participação pode facilitar aprendizagem","+","A participação em cadeias pode abrir canais de aprendizagem, tecnologia e padrões de qualidade.","Upgrading não é automático: depende de capacidades locais, governança da cadeia e estratégia empresarial.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["upgrading","distribution","association","upgrading e ganhos observados","±","A melhora de capacidades pode relacionar-se à distribuição de valor e oportunidades.","O resultado distributivo varia conforme salários, poder de negociação, propriedade, tributação e posição na cadeia.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["policy","upgrading","mechanism","políticas moldam capacidades","+","Educação, infraestrutura, regulação e políticas de competição influenciam as condições de aprendizagem produtiva.","Não existe uma receita única; instrumentos e resultados variam por setor e contexto.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"],["distribution","policy","hypothesis","ganhos e custos influenciam respostas políticas","±","A distribuição de benefícios e vulnerabilidades pode alterar coalizões e prioridades de política.","A seta é uma hipótese político-econômica, não uma regularidade universal.","https://www.worldbank.org/en/publication/wdr2017","World Bank · WDR 2017"],["rules","policy","association","regras e espaço de política","±","Regras internacionais e políticas domésticas interagem na definição do espaço de decisão.","A associação exige leitura específica do acordo, do setor e das capacidades estatais.","https://www.worldbank.org/en/publication/wdr2020","World Bank · WDR 2020"]],"scenarios":{"investment":{"nodes":["rules","market-access","investment","supply-chains","upgrading","distribution"],"text":"O caminho destaca uma hipótese entre acesso a mercados, investimento, integração produtiva, aprendizagem e distribuição. Cada etapa deve ser observada com evidências e desagregação por setor."},"trust":{"nodes":["distribution","policy","upgrading","distribution"],"text":"O percurso fecha um circuito de investigação: resultados distributivos podem influenciar respostas de política; políticas podem alterar capacidades produtivas; e os ganhos dessas capacidades podem voltar a afetar a distribuição."},"rules":{"nodes":["rules","market-access","investment","supply-chains","upgrading"],"text":"O trajeto segue de regras e acesso a mercados para investimento e participação em cadeias, terminando em aprendizagem produtiva. Não implica que abertura, por si só, gere upgrading."}}}};
function initSystems(){
 const root=$('[data-av-experience="systems-causality"]');if(!root)return;
 const one=id=>$('#'+id,root),svg=one('av-system-graph'),select=one('av-system-model'),detail=one('av-system-detail'),reset=one('av-system-reset'),shock=one('av-system-shock'),trace=one('av-system-trace'),scenario=one('av-system-scenario-output'),newInput=one('av-system-new-variable'),relationLabel=one('av-system-relation-label'),relationSign=one('av-system-relation-sign'),addButton=one('av-system-add'),saveButton=one('av-system-save'),saveStatus=one('av-system-save-status'),links=one('av-system-links');
 const storeKey='avanty.systems.custom.v2',legacyStoreKey='avanty.systems.custom.v1',width=1200,height=650;
 if(!svg||!select||!detail||!reset||!shock||!trace||!scenario||!newInput||!relationLabel||!relationSign||!addButton||!saveButton||!saveStatus||!links)return;
 const baseData=JSON.parse(JSON.stringify(systemsData));
 let activeNode='institutions',activeEdge=-1,visibleTypes=new Set(['mechanism','hypothesis','association']),highlight=[],zoom=1,panX=0,panY=0,drag=null;
 const ns=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 const current=()=>systemsData[select.value]||systemsData.institutions;
 const nodeBy=(data,id)=>data.nodes.find(n=>n[0]===id);
 const typeName=type=>({mechanism:'MECANISMO TEÓRICO',hypothesis:'HIPÓTESE A TESTAR',association:'ASSOCIAÇÃO · SEM INFERÊNCIA CAUSAL'})[type]||'RELAÇÃO';
 const signName=sign=>({'+':'favorece / tende a ampliar','−':'reduz / tende a inibir','±':'sinal condicional / variável','?':'sinal ainda não definido'})[sign]||'sinal não especificado';
 function resetModelData(model){systemsData[model]=JSON.parse(JSON.stringify(baseData[model]));}
 function loadCustom(model){
  resetModelData(model);
  try{
   const all=JSON.parse(localStorage.getItem(storeKey)||'{}')||{},data=systemsData[model];
   let saved=all[model]||{};
   if((!Array.isArray(saved.nodes)||!saved.nodes.length)&&(!Array.isArray(saved.edges)||!saved.edges.length)){
    const legacyAll=JSON.parse(localStorage.getItem(legacyStoreKey)||'{}')||{},legacy=legacyAll[model];
    if(legacy&&((Array.isArray(legacy.nodes)&&legacy.nodes.length)||(Array.isArray(legacy.edges)&&legacy.edges.length))){
     saved={nodes:Array.isArray(legacy.nodes)?legacy.nodes:[],edges:Array.isArray(legacy.edges)?legacy.edges:[]};
     all[model]=saved;
     localStorage.setItem(storeKey,JSON.stringify(all));
     saveStatus.textContent='Configurações de relações da versão anterior recuperadas neste dispositivo.';
    }
   }
   (saved.nodes||[]).forEach(n=>{if(Array.isArray(n)&&String(n[0]).startsWith('custom-')&&!data.nodes.some(x=>x[0]===n[0]))data.nodes.push(n)});
   (saved.edges||[]).forEach(e=>{if(Array.isArray(e)&&data.nodes.some(x=>x[0]===e[0])&&data.nodes.some(x=>x[0]===e[1]))data.edges.push(e)});
  }catch(e){saveStatus.textContent='Não foi possível ler ou migrar a configuração local anterior.';}
 }
 function updateContext(){
  const data=current(),img=one('av-system-art-image'),caption=one('av-system-art-caption'),source=one('av-system-art-source'),question=one('av-system-question'),overview=one('av-system-overview'),overviewSource=one('av-system-overview-source');
  if(img){img.src=data.image;img.alt=data.imageAlt;img.classList.remove('is-unavailable');img.onerror=()=>img.closest('figure')?.classList.add('is-image-unavailable');}
  if(caption)caption.textContent=data.imageCaption;
  if(source){source.href=data.imageSource;source.textContent='Procedência da imagem ↗';}
  if(question)question.textContent=data.question;
  if(overview)overview.textContent=data.summary;
  if(overviewSource){overviewSource.href=data.source;overviewSource.textContent=data.sourceLabel+' ↗';}
 }
 function applyView(){
  const w=width/zoom,h=height/zoom,maxX=Math.max(0,(width-w)/2),maxY=Math.max(0,(height-h)/2);
  panX=Math.max(-maxX,Math.min(maxX,panX));panY=Math.max(-maxY,Math.min(maxY,panY));
  svg.setAttribute('viewBox',((width-w)/2-panX)+' '+((height-h)/2-panY)+' '+w+' '+h);
 }
 function relationPath(a,b,index){
  const dx=b[2]-a[2],dy=b[3]-a[3],len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len,bend=(index%2===0?1:-1)*Math.min(48,len*.13);
  const inset=Math.min(83/(Math.abs(ux)||1e-6),31/(Math.abs(uy)||1e-6));
  const sx=a[2]+ux*inset,sy=a[3]+uy*inset,ex=b[2]-ux*inset,ey=b[3]-uy*inset;
  const cx=(a[2]+b[2])/2-(dy/len)*bend,cy=(a[3]+b[3])/2+(dx/len)*bend;
  return {d:'M '+sx+' '+sy+' Q '+cx+' '+cy+' '+ex+' '+ey,cx,cy};
 }
 function sourceLink(url,label){
  return url&&label?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
 }
 function edgeCard(edge,index,fromId){
  const other=nodeBy(current(),edge[0]===fromId?edge[1]:edge[0]);
  const direction=edge[0]===fromId?'PARTE DESTA VARIÁVEL →':'← CHEGA A ESTA VARIÁVEL';
  return '<article class="av-system-relation-card '+esc(edge[2])+'"><button type="button" data-system-edge-select="'+index+'"><span>'+esc(typeName(edge[2]))+' · '+esc(edge[4]||'?')+'</span><b>'+esc(other?other[1]:edge[1])+'</b><i>'+esc(edge[3])+'</i></button><p>'+esc(edge[6]||edge[5]||'Relação proposta para investigação.')+'</p><small>'+direction+' · '+esc(signName(edge[4]||'?'))+'</small>'+sourceLink(edge[7],edge[8])+'</article>';
 }
 function selectNode(id){
  const data=current(),node=nodeBy(data,id)||data.nodes[0];if(!node)return;
  activeNode=node[0];activeEdge=-1;
  $$('[data-system-node]',svg).forEach(g=>g.classList.toggle('is-active',g.dataset.systemNode===activeNode));
  $$('[data-system-edge-group]',svg).forEach(g=>g.classList.remove('is-selected'));
  const incident=data.edges.map((e,i)=>({e,i})).filter(x=>x.e[0]===activeNode||x.e[1]===activeNode);
  detail.querySelector('small').textContent='VARIÁVEL · '+data.title.toUpperCase()+' · '+String(node[5]||'').toUpperCase();
  detail.querySelector('h3').textContent=node[1];
  detail.querySelector('p').textContent=node[4];
  links.innerHTML='<small>RELAÇÕES QUE ENTRAM E SAEM · '+incident.length+'</small>'+incident.map(x=>edgeCard(x.e,x.i,activeNode)).join('');
 }
 function selectEdge(index){
  const data=current(),edge=data.edges[index];if(!edge)return;
  activeEdge=index;
  $$('[data-system-edge-group]',svg).forEach(g=>g.classList.toggle('is-selected',+g.dataset.systemEdgeGroup===index));
  const a=nodeBy(data,edge[0]),b=nodeBy(data,edge[1]);
  detail.querySelector('small').textContent=typeName(edge[2])+' · CONEXÃO '+String(index+1).padStart(2,'0');
  detail.querySelector('h3').textContent=(a?a[1]:edge[0])+' → '+(b?b[1]:edge[1]);
  detail.querySelector('p').textContent=edge[3]+'. Sinal interpretativo: '+signName(edge[4]||'?')+'.';
  links.innerHTML='<article class="av-system-edge-explanation"><span>BASE / EVIDÊNCIA</span><p>'+esc(edge[5]||'Proposição a investigar; requer validação empírica.')+'</p><span>INTERPRETAÇÃO E LIMITE</span><p>'+esc(edge[6]||'Não interpretar a direção visual como causalidade estabelecida.')+'</p>'+sourceLink(edge[7],edge[8])+'</article>';
 }
 function render(){
  const data=current();svg.replaceChildren();
  const defs=ns('defs'),marker=ns('marker',{id:'av-system-arrow',viewBox:'0 0 10 10',refX:'8',refY:'5',markerWidth:'6',markerHeight:'6',orient:'auto'});
  marker.append(ns('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:'#c8a77e'}));defs.append(marker);
  const grid=ns('pattern',{id:'av-system-grid',width:'38',height:'38',patternUnits:'userSpaceOnUse'});
  grid.append(ns('path',{d:'M 38 0 L 0 0 0 38',fill:'none',stroke:'rgba(191,160,126,.075)','stroke-width':'1'}));defs.append(grid);
  const spectrum=ns('linearGradient',{id:'av-system-spectrum',x1:'0%',y1:'0%',x2:'100%',y2:'0%'});
  [['0%','#8b526b'],['48%','#d7b68c'],['100%','#7fa49d']].forEach(stop=>spectrum.append(ns('stop',{offset:stop[0],'stop-color':stop[1]})));
  defs.append(spectrum);
  const glow=ns('filter',{id:'av-system-glow',x:'-80%',y:'-80%',width:'260%',height:'260%'});
  glow.append(ns('feGaussianBlur',{stdDeviation:'2.4',result:'blur'}));
  const merge=ns('feMerge');merge.append(ns('feMergeNode',{in:'blur'}));merge.append(ns('feMergeNode',{in:'SourceGraphic'}));glow.append(merge);defs.append(glow);
  svg.append(defs,ns('rect',{x:0,y:0,width:width,height:height,fill:'url(#av-system-grid)'}));
  const clusters=[
   {x:22,y:32,w:252,h:586,title:'REGRAS / CAPACIDADE'},
   {x:300,y:32,w:300,h:586,title:'INCENTIVOS / RECURSOS'},
   {x:626,y:32,w:260,h:586,title:'RESULTADOS'},
   {x:912,y:32,w:266,h:586,title:'RETROALIMENTAÇÃO'}
  ];
  clusters.forEach(c=>{svg.append(ns('rect',{x:c.x,y:c.y,width:c.w,height:c.h,rx:8,class:'av-system-cluster'}));const t=ns('text',{x:c.x+14,y:c.y+22,class:'av-system-cluster-label'});t.textContent=c.title;svg.append(t);});
  data.edges.forEach((edge,index)=>{
   const a=nodeBy(data,edge[0]),b=nodeBy(data,edge[1]);if(!a||!b)return;
   const curve=relationPath(a,b,index),visible=visibleTypes.has(edge[2]),traced=highlight.includes(index);
   const group=ns('g',{class:'av-system-edge-group '+edge[2]+(traced?' is-traced':'')+(visible?'':' is-hidden')+(activeEdge===index?' is-selected':''),'data-system-edge-group':index,role:'button',tabindex:visible?'0':'-1','aria-label':a[1]+' '+edge[3]+' '+b[1]});
   const path=ns('path',{d:curve.d,class:'av-system-edge '+edge[2]+(traced?' is-traced':'')+(visible?'':' is-hidden'),'marker-end':'url(#av-system-arrow)'});
   group.append(path);
   const title=ns('title');title.textContent=a[1]+' → '+b[1]+' · '+edge[3]+' · '+typeName(edge[2]);group.append(title);
   const label=ns('text',{x:curve.cx,y:curve.cy-8,class:'av-system-edge-label'});label.textContent=edge[3];group.append(label);
   group.addEventListener('click',()=>selectEdge(index));group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectEdge(index)}});
   svg.append(group);
  });
  data.nodes.forEach(node=>{
   const g=ns('g',{class:'av-system-node'+(node[0]===activeNode?' is-active':''),'data-system-node':node[0],role:'button',tabindex:'0','aria-label':node[1]+', '+(node[5]||'variável')});
   g.append(ns('rect',{x:node[2]-83,y:node[3]-31,width:166,height:62,rx:7,class:'av-system-node-core'}));
   g.append(ns('circle',{cx:node[2]-67,cy:node[3],r:4,class:'av-system-node-beacon'}));
   const label=ns('text',{x:node[2]+5,y:node[3]-1,'text-anchor':'middle',class:'av-system-node-label'});label.textContent=node[1];g.append(label);
   const role=ns('text',{x:node[2]+5,y:node[3]+16,'text-anchor':'middle',class:'av-system-node-role'});role.textContent=node[5]||'VARIÁVEL';g.append(role);
   g.addEventListener('click',()=>selectNode(node[0]));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNode(node[0])}});
   svg.append(g);
  });
  applyView();
  if(activeEdge>=0)selectEdge(activeEdge);else selectNode(activeNode);
 }
 function saveCustom(){
  const data=current(),nodes=data.nodes.filter(n=>String(n[0]).startsWith('custom-')),edges=data.edges.filter(e=>String(e[0]).startsWith('custom-')||String(e[1]).startsWith('custom-'));
  try{const all=JSON.parse(localStorage.getItem(storeKey)||'{}');all[select.value]={nodes,edges};localStorage.setItem(storeKey,JSON.stringify(all));saveStatus.textContent='Configuração salva neste dispositivo.';}
  catch(e){saveStatus.textContent='Não foi possível salvar neste navegador.';}
 }
 links.addEventListener('click',event=>{const btn=event.target.closest('[data-system-edge-select]');if(btn)selectEdge(+btn.dataset.systemEdgeSelect)});
 addButton.addEventListener('click',()=>{
  const label=(newInput.value||'').trim().replace(/\s+/g,' ');
  if(label.length<2){saveStatus.textContent='Digite um nome com pelo menos dois caracteres.';newInput.focus();return;}
  const data=current(),existing=data.nodes.filter(n=>String(n[0]).startsWith('custom-'));
  if(existing.length>=5){saveStatus.textContent='Limite de cinco variáveis personalizadas neste mapa.';return;}
  const active=nodeBy(data,activeNode)||data.nodes[0],offsets=[[155,-92],[155,92],[-155,-92],[-155,92],[0,145]],offset=offsets[existing.length];
  let x=active[2]+offset[0],y=active[3]+offset[1];
  if(x<95)x=active[2]+145;if(x>1105)x=active[2]-145;if(y<82)y=active[3]+115;if(y>570)y=active[3]-115;
  x=Math.max(95,Math.min(1105,x));y=Math.max(82,Math.min(570,y));
  const id='custom-'+Date.now().toString(36),relation=(relationLabel.value||'relação proposta pelo pesquisador').trim().replace(/\s+/g,' ').slice(0,48),sign=relationSign.value||'?';
  data.nodes.push([id,label,x,y,'Variável adicionada pelo visitante. A conexão é uma hipótese de investigação, não causalidade demonstrada.','VARIÁVEL DO PESQUISADOR','','']);
  data.edges.push([active[0],id,'hypothesis',relation,({positivo:'+',negativo:'−',condicional:'±',indeterminado:'?'}[sign]||'?'),'Conexão proposta pelo pesquisador; ainda não possui evidência externa associada.','Hipótese criada localmente para orientar uma investigação. Deve receber fonte, operacionalização e teste antes de qualquer conclusão.','','']);
  newInput.value='';relationLabel.value='';highlight=[];activeEdge=-1;activeNode=id;render();
  saveStatus.textContent='Hipótese adicionada. Salve para mantê-la neste dispositivo.';
 });
 saveButton.addEventListener('click',saveCustom);
 newInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addButton.click()}});
 select.addEventListener('change',()=>{
  loadCustom(select.value);activeNode=current().nodes[0][0];activeEdge=-1;highlight=[];zoom=1;panX=0;panY=0;updateContext();render();
  scenario.textContent='Modelo selecionado: '+current().title+'. Selecione variáveis e examine as ligações.';
 });
 $$('[data-system-layer]').forEach(button=>button.addEventListener('click',()=>{
  const type=button.dataset.systemLayer;if(visibleTypes.has(type))visibleTypes.delete(type);else visibleTypes.add(type);
  button.setAttribute('aria-pressed',String(visibleTypes.has(type)));render();
 }));
 reset.addEventListener('click',()=>{
  visibleTypes=new Set(['mechanism','hypothesis','association']);$$('[data-system-layer]').forEach(b=>b.setAttribute('aria-pressed','true'));
  highlight=[];activeEdge=-1;zoom=1;panX=0;panY=0;render();scenario.textContent='Mapa restaurado. Suas variáveis personalizadas permanecem disponíveis.';
 });
 trace.addEventListener('click',()=>{
  const route=current().scenarios[shock.value]||current().scenarios.investment,data=current();
  highlight=[];
  for(let i=0;i<route.nodes.length-1;i++){const index=data.edges.findIndex(e=>e[0]===route.nodes[i]&&e[1]===route.nodes[i+1]);if(index>=0)highlight.push(index);}
  activeEdge=-1;activeNode=route.nodes[0]||data.nodes[0][0];render();
  scenario.textContent=route.nodes.map(id=>nodeBy(data,id)?.[1]).filter(Boolean).join('  →  ')+'. '+route.text+' O percurso é uma hipótese interpretativa, não uma previsão quantitativa nem uma prova causal.';
 });
 svg.addEventListener('wheel',event=>{event.preventDefault();zoom=Math.max(.85,Math.min(1.8,zoom*(event.deltaY<0?1.08:.92)));applyView()},{passive:false});
 svg.addEventListener('pointerdown',event=>{if(event.target.closest('[data-system-node],[data-system-edge-group]'))return;if(event.button!==0)return;drag={x:event.clientX,y:event.clientY,panX,panY};svg.classList.add('is-panning');svg.setPointerCapture(event.pointerId)});
 svg.addEventListener('pointermove',event=>{if(!drag)return;const rect=svg.getBoundingClientRect(),w=width/zoom,h=height/zoom;panX=drag.panX-(event.clientX-drag.x)*w/rect.width;panY=drag.panY-(event.clientY-drag.y)*h/rect.height;applyView()});
 const stopDrag=()=>{drag=null;svg.classList.remove('is-panning')};svg.addEventListener('pointerup',stopDrag);svg.addEventListener('pointercancel',stopDrag);svg.addEventListener('lostpointercapture',stopDrag);
 loadCustom(select.value);updateContext();render();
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
 // Export the legacy reading queue only; research notes live in the canonical Research Desk notebook.
 if(!document.documentElement.dataset.avReadingQueueExportBound){
  document.documentElement.dataset.avReadingQueueExportBound='true';
  document.addEventListener('click',function(event){
   const button=event.target&&event.target.closest?event.target.closest('#export-notes'):null;
   if(!button)return;
   event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
   let saved={items:[]};
   try{saved=JSON.parse(localStorage.getItem('avanty.study.v1')||'{}')}catch(error){}
   const items=Array.isArray(saved.items)?saved.items:[];
   const body='AVANTY — LISTA DE LEITURAS\n\n'+(items.length?items.map(item=>'- '+String(item.title||'Leitura')+' ('+String(item.kind||'Referência')+')').join('\n'):'Nenhuma leitura guardada.');
   const blob=new Blob(['\uFEFF'+body],{type:'text/plain;charset=utf-8'});
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download='avanty-lista-de-leituras.txt';
   document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  },true);
 }
 const one=s=>$(s,root),all=s=>Array.from(root.querySelectorAll(s));
 const tablist=one('.av-studio-tabs[role="tablist"]');
 const tabs=tablist?Array.from(tablist.querySelectorAll('[role="tab"][data-studio-tab]')):[];
 const panels=all('[role="tabpanel"][data-studio-panel]');
 const panelByKey=new Map();
 panels.forEach(panel=>{const key=panel.dataset.studioPanel;if(key&&!panelByKey.has(key))panelByKey.set(key,panel)});
 const validTabs=tabs.filter(tab=>panelByKey.has(tab.dataset.studioTab));
 const activate=(button,focus=false)=>{
  if(!button||!validTabs.includes(button))return false;
  const activePanel=panelByKey.get(button.dataset.studioTab);if(!activePanel)return false;
  validTabs.forEach(tab=>{const active=tab===button;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;tab.classList.toggle('is-active',active);const panel=panelByKey.get(tab.dataset.studioTab);if(panel){if(tab.id)panel.setAttribute('aria-labelledby',tab.id);if(panel.id)tab.setAttribute('aria-controls',panel.id)}});
  panels.forEach(panel=>{const active=panel===activePanel;panel.hidden=!active;panel.setAttribute('aria-hidden',String(!active));panel.inert=!active});
  root.dataset.studioActiveTab=button.dataset.studioTab;if(focus)button.focus();return true;
 };
 if(tablist&&root.dataset.studioTabsBound!=='true'){
  tablist.addEventListener('click',event=>{const button=event.target&&event.target.closest?event.target.closest('[role="tab"][data-studio-tab]'):null;if(!button||!tablist.contains(button))return;if(activate(button))event.preventDefault()});
  tablist.addEventListener('keydown',event=>{const current=event.target&&event.target.closest?event.target.closest('[role="tab"][data-studio-tab]'):null;const index=validTabs.indexOf(current);if(index<0)return;let next=index;if(event.key==='ArrowRight')next=(index+1)%validTabs.length;else if(event.key==='ArrowLeft')next=(index-1+validTabs.length)%validTabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=validTabs.length-1;else return;event.preventDefault();activate(validTabs[next],true)});
  root.dataset.studioTabsBound='true';
 }
 const initial=validTabs.find(tab=>tab.getAttribute('aria-selected')==='true')||validTabs[0];if(initial)activate(initial);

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
 const ideologyOptions=Object.entries(data).map(([id,item])=>{
  const option=document.createElement('option');option.value=id;option.textContent=item.name;return option;
 });
 [a,b].forEach(select=>{
  const previous=select.value;
  select.replaceChildren(...ideologyOptions.map(option=>option.cloneNode(true)));
  if(data[previous])select.value=previous;
 });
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
 try{
  const legacy=JSON.parse(localStorage.getItem('avanty.study.v1')||'{}');
  const legacyNote=legacy&&typeof legacy.note==='string'?legacy.note.trim():'';
  if(legacyNote&&!notes.some(note=>note.id==='legacy-caderno-migration-v1')){
   notes.unshift({id:'legacy-caderno-migration-v1',title:'Anotações do caderno anterior',body:legacyNote.slice(0,12000),date:'Migrado do caderno anterior'});
   notes=notes.slice(0,100);
   localStorage.setItem(storageKey,JSON.stringify(notes));
  }
 }catch(e){}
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

 // Comparative country profiles use eight World Bank indicators with explicit units and scales.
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
   const baseUrl='https://api.worldbank.org/v2/country/'+codes.join(';')+'/indicator/'+encodeURIComponent(indicatorCode)+'?format=json&date='+startYear+':'+endYear+'&per_page=1000';
   const fetchPage=async page=>{
    const response=await fetch(baseUrl+'&page='+page,{headers:{Accept:'application/json'},cache:'no-store'});
    if(!response.ok)throw new Error(meta.label+' · HTTP '+response.status);
    const payload=await response.json();
    if(!Array.isArray(payload)||!payload[0]||!(payload[1]===null||Array.isArray(payload[1])))throw new Error(meta.label+' · formato de resposta inválido');
    return payload;
   };
   const firstPayload=await fetchPage(1),metadata=firstPayload[0]||{};
   const pageCount=Math.min(100,Math.max(1,Number(metadata.pages)||1));
   const remaining=await Promise.all(Array.from({length:pageCount-1},(_,index)=>fetchPage(index+2)));
   const rows=[...(Array.isArray(firstPayload[1])?firstPayload[1]:[]),...remaining.flatMap(payload=>Array.isArray(payload[1])?payload[1]:[])].filter(row=>row.value!==null&&Number.isFinite(Number(row.value)));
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


function initFormationStudio(){
 const root=$('[data-formation-studio]');if(!root)return;
 const tabs=$$('[data-method-step]',root),kicker=$('#formation-method-kicker',root),title=$('#formation-method-title',root),
  desc=$('#formation-method-description',root),question=$('#formation-method-question',root),
  count=$('#formation-method-count',root),next=$('[data-method-next]',root);
 const steps=[
  {label:'OBSERVAÇÃO',symbol:'⌖',title:'Separe a tese da evidência.',description:'Identifique a afirmação central do autor. Depois, procure os argumentos, os dados e os exemplos usados para sustentá-la.',question:'O que o autor quer que eu aceite como verdadeiro?'},
  {label:'CONTEXTO',symbol:'◷',title:'Devolva a ideia ao seu tempo.',description:'Localize o autor, o problema histórico, as instituições e as circunstâncias em que a ideia surgiu. Evite ler o passado como se fosse o presente.',question:'Que condições históricas tornaram essa ideia possível?'},
  {label:'CONFRONTO',symbol:'⇄',title:'Coloque interpretações em diálogo.',description:'Compare uma fonte primária com uma interpretação acadêmica e procure uma objeção consistente. Uma ideia fica mais nítida quando encontra resistência.',question:'Qual é o melhor argumento contra essa posição?'},
  {label:'SÍNTESE',symbol:'✳',title:'Formule uma conclusão provisória.',description:'Escreva com suas palavras o que mudou no seu entendimento. Separe o que sabe, o que infere e o que ainda precisa investigar.',question:'Que conclusão consigo defender com as evidências disponíveis?'}
 ];
 const symbol=$('.formation-method-symbol',root);let active=0;
 function select(i){active=(i+steps.length)%steps.length;const s=steps[active];tabs.forEach((t,j)=>{t.setAttribute('aria-selected',String(j===active));t.tabIndex=j===active?0:-1});kicker.textContent='ETAPA 0'+(active+1)+' · '+s.label;symbol.textContent=s.symbol;title.textContent=s.title;desc.textContent=s.description;question.textContent=s.question;count.textContent='0'+(active+1)+' / 04';}
 tabs.forEach((t,i)=>t.addEventListener('click',()=>select(i)));
 if(next)next.addEventListener('click',()=>select(active+1));
 select(0);
}
function initFormationNotebook(){
 const root=$('[data-formation-notebook]');if(!root)return;
 const q=$('#formation-notebook-question',root),notes=$('#formation-notebook-notes',root),
  status=$('#formation-notebook-status',root),clear=$('[data-notebook-clear]',root);
 const key='avanty-formation-notebook-v1';
 function updateStatus(saved){const empty=!q.value.trim()&&!notes.value.trim();status.textContent=empty?'Rascunho local · ainda vazio':(saved?'Salvo neste navegador · '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'Alterações ainda não salvas');}
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){q.value=saved.question||'';notes.value=saved.notes||'';updateStatus(true)}}catch(_){status.textContent='Rascunho disponível apenas nesta sessão';}
 function save(){try{localStorage.setItem(key,JSON.stringify({question:q.value,notes:notes.value,updatedAt:Date.now()}));updateStatus(true)}catch(_){updateStatus(false)}}
 q.addEventListener('input',save);notes.addEventListener('input',save);
 if(clear)clear.addEventListener('click',()=>{q.value='';notes.value='';try{localStorage.removeItem(key)}catch(_){}updateStatus(true);q.focus()});
}

function initAll(){initFormationMap();initFormationSequence();initFormationStudio();initFormationNotebook();initHomeAtlas();initConstellation();initTimeline();initPoliticalArchive();initTrilogy();initDilemmas();initAuthorCompare();initSystems();initMethod();initStudyStudio();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll,{once:true});else initAll();
})();