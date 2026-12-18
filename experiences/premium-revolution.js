/* AVANTY · tema, títulos editoriais e imagem de abertura por rota */
(function(){
  'use strict';
  var root=document.documentElement, body=document.body;
  var path=location.pathname.replace(/\/+$/,'/')||'/';
  var pageMap={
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
  var page=pageMap[path]||{id:'page',title:document.title,h1:''};
  root.setAttribute('data-av-page',page.id);
  if(page.title)document.title=page.title;
  var desc=document.querySelector('meta[name="description"]');
  if(desc&&page.desc)desc.setAttribute('content',page.desc);

  /* Navegação mais curta e coerente; destinos e ícones originais são preservados. */
  var navLabels={home:'Visão geral',library:'Acervo',academy:'Formação',lab:'Pesquisa',institution:'Instituição'};
  Object.keys(navLabels).forEach(function(key){
    var link=document.querySelector('.nav a[data-nav="'+key+'"]');
    if(!link)return;
    var label=link.querySelector('span:not(.nav-icon)');
    if(label)label.textContent=navLabels[key];
  });

  /* Título principal: texto editorial por rota, sem remover a estrutura da página. */
  var h1=document.querySelector('main h1');
  if(h1&&page.h1){
    h1.textContent=page.h1;
    h1.setAttribute('data-av-title',page.id);
  }
  if(page.desc&&h1){
    var hero=h1.closest('.page-head,.home-hero,.academy-hero,.lab-hero,.institution-hero,.currents-hero,.course-hero')||h1.parentElement;
    if(hero){
      var lead=hero.querySelector(':scope > p, .wrap > p, .lab-wrap > p, .home-lead, .course-lead, .academy-copy > p');
      if(lead)lead.textContent=page.desc;
    }
  }

  /* Tema escuro/claro: preferência explícita persistida localmente. */
  var storageKey='avanty-visual-theme';
  var saved=null;
  try{saved=localStorage.getItem(storageKey)}catch(e){}
  function applyTheme(theme){
    var value=theme==='light'?'light':'dark';
    root.setAttribute('data-av-theme',value);
    var button=document.querySelector('.fn-theme-toggle');
    if(button){
      var light=value==='light';
      button.setAttribute('aria-label',light?'Ativar tema escuro':'Ativar tema claro');
      button.setAttribute('aria-pressed',light?'true':'false');
      button.title=light?'Mudar para tema escuro':'Mudar para tema claro';
      var label=button.querySelector('span');
      if(label)label.textContent=light?'Tema escuro':'Tema claro';
      var icon=button.querySelector('svg');
      if(icon)icon.innerHTML=light?'<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.6 8.6 0 1 0 20.5 14.2Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>';
    }
    try{localStorage.setItem(storageKey,value)}catch(e){}
    var meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.setAttribute('content',value==='light'?'#f3efe8':'#111014');
  }
  applyTheme(saved==='light'?'light':'dark');

  var header=document.querySelector('.header-inner');
  if(header&&!document.querySelector('.fn-theme-toggle')){
    var toggle=document.createElement('button');
    toggle.type='button';toggle.className='fn-theme-toggle';
    toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span>Tema claro</span>';
    toggle.addEventListener('click',function(){applyTheme(root.getAttribute('data-av-theme')==='light'?'dark':'light')});
    header.appendChild(toggle);
    applyTheme(root.getAttribute('data-av-theme'));
  }

  /* A imagem editorial acompanha o assunto e reaproveita o acervo já creditado. */
  function addPlate(){
    if(!h1)return;
    var hero=h1.closest('.page-head,.home-hero,.academy-hero,.lab-hero,.institution-hero,.currents-hero,.course-hero')||h1.parentElement;
    if(!hero||hero.querySelector('.fn-hero-plate,.av-home-artwork,.academy-visual'))return;
    var host=hero.querySelector('.wrap,.lab-wrap,.academy-wrap,.home-hero-shell')||h1.parentElement;
    if(!host)return;
    var figure=null;
    if(page.id==='lab'||page.id==='institution'){
      figure=document.querySelector('.av-context-figure');
      if(figure){figure.classList.add('fn-hero-plate');host.appendChild(figure);}
    }
    if(!figure){
      var imgs=Array.prototype.slice.call(document.querySelectorAll('main img'));
      var img=imgs.find(function(node){
        var src=node.getAttribute('src')||'';
        return src&&!src.includes('avanty-emblem.svg')&&!src.startsWith('data:')&&node.naturalWidth!==0;
      });
      if(img){
        figure=document.createElement('figure');figure.className='fn-hero-plate';
        var clone=img.cloneNode(false);clone.removeAttribute('width');clone.removeAttribute('height');
        clone.loading='lazy';clone.decoding='async';
        figure.appendChild(clone);
        var caption=document.createElement('figcaption');
        caption.textContent=img.alt||'Acervo visual AVANTY';
        figure.appendChild(caption);host.appendChild(figure);
      }
    }
    if(!figure&&(page.id==='method'||page.id==='credits')){
      figure=document.createElement('figure');figure.className='fn-hero-plate fn-hero-diagram';
      figure.setAttribute('aria-label',page.id==='method'?'Princípios do método editorial':'Procedência e atribuição documental');
      figure.innerHTML=page.id==='method'
        ?'<span>PROTOCOLO EDITORIAL · 01—04</span><strong>Fonte.<br>Contexto.<br>Interpretação.</strong><i></i><small>Rigor documental · pluralidade · revisão</small>'
        :'<span>ARQUIVO VISUAL · AVANTY</span><strong>Autoria.<br>Origem.<br>Licença.</strong><i></i><small>Procedência rastreável · atribuição · responsabilidade</small>';
      host.appendChild(figure);
    }
    if(figure){host.classList.add('fn-hero-has-art');hero.classList.add('fn-hero-has-art');}
  }
  addPlate();

  /* O menu móvel mantém seu comportamento nativo e fecha após navegação. */
  var menu=document.querySelector('.menu'),nav=document.querySelector('.nav');
  if(menu&&nav){
    menu.addEventListener('click',function(){
      var open=menu.getAttribute('aria-expanded')==='true';
      menu.setAttribute('aria-expanded',String(!open));
      nav.classList.toggle('fn-mobile-open',!open);
    });
    nav.addEventListener('click',function(e){
      if(e.target.closest('a')){menu.setAttribute('aria-expanded','false');nav.classList.remove('fn-mobile-open')}
    });
  }
})();