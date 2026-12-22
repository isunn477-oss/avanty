/* AVANTY · tema, títulos editoriais e imagem de abertura por rota */
(function(){
  'use strict';
  var root=document.documentElement, body=document.body;
  var path=location.pathname.replace(/\/+$/,'/')||'/';
  // The build owns titles, descriptions and H1 content. Runtime owns only route behavior.
  // AVANTY_STATIC_EDITORIAL_CONTENT_V1
  var pageIds = {
    '/': 'home',
    '/biblioteca/': 'library',
    '/academia/': 'academy',
    '/laboratorio/': 'lab',
    '/sobre/': 'institution',
    '/metodo/': 'method',
    '/creditos/': 'credits',
    '/biblioteca/teorias-politicas.html': 'currents',
    '/biblioteca/economia-politica.html': 'economy',
    '/biblioteca/estado-democracia.html': 'state',
    '/pensadores/perfis.html': 'thinkers',
    '/academia/formacoes/pensamento/': 'course-thought',
    '/academia/formacoes/mundo/': 'course-world',
    '/academia/formacoes/poder/': 'course-power',
    '/academia/publicacao/': 'publication',
    '/academia/materiais/matrizes-do-pensamento-humano/': 'material-thought',
    '/academia/materiais/ordem-mundial/': 'material-world',
    '/academia/materiais/estado-poder-e-estrategia/': 'material-power'
  };
  var page = { id: pageIds[path] || 'page' };
  if (root.getAttribute('data-av-page') !== page.id) root.setAttribute('data-av-page', page.id);
  /* AVANTY_ACADEMY_SCROLL_UNLOCK_V1 — same-origin runtime; compatible with the site's CSP. */
  if(page.id==='academy'){
    var unlockAcademyDocumentScroll=function(){
      root.classList.add('avanty-academy-scroll');
      if(body)body.classList.add('avanty-academy-scroll-ready');
    };
    unlockAcademyDocumentScroll();
    document.addEventListener('DOMContentLoaded',unlockAcademyDocumentScroll,{once:true});
    window.addEventListener('pageshow',unlockAcademyDocumentScroll);
  }
  // Editorial metadata and headings are rendered statically by the build. Do not rewrite them after paint.
  /* Tema escuro/claro: preferência explícita persistida localmente. */
  var storageKey='avanty-visual-theme';
  var saved=null;
  try{saved=localStorage.getItem(storageKey)}catch(e){}
  function applyTheme(theme){
    var value=theme==='light'?'light':'dark';
    if(root.getAttribute('data-av-theme')!==value)root.setAttribute('data-av-theme',value);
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

  var header=document.querySelector('.header-inner,.academy-header');
  if(header&&!document.querySelector('.fn-theme-toggle')){
    var toggle=document.createElement('button');
    toggle.type='button';toggle.className='fn-theme-toggle';
    toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span>Tema claro</span>';
    toggle.addEventListener('click',function(){applyTheme(root.getAttribute('data-av-theme')==='light'?'dark':'light')});
    header.appendChild(toggle);
    applyTheme(root.getAttribute('data-av-theme'));
  }

  /* AVANTY_IMAGE_OVERLAP_FIX: preserva as imagens em suas posições nativas.
     Não clona imagens do conteúdo nem move figuras para cima de ilustrações existentes. */
  document.querySelectorAll('.fn-hero-plate').forEach(function(node){node.remove();});
  document.querySelectorAll('.fn-hero-has-art').forEach(function(node){node.classList.remove('fn-hero-has-art');});

})();
