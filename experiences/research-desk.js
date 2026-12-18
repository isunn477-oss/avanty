#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const file = path.join('public', 'laboratorio', 'index.html');
if (!fs.existsSync(file)) throw new Error('Laboratory page not found after original experience injection.');
let html = fs.readFileSync(file, 'utf8');

const focusTab = '<button type="button" role="tab" data-studio-tab="focus" id="av-studio-tab-focus" aria-controls="av-studio-panel-focus" aria-selected="false" tabindex="-1">Sessão de foco</button>';
const extraTabs = [
  '<button type="button" role="tab" data-studio-tab="briefing" id="av-studio-tab-briefing" aria-controls="av-studio-panel-briefing" aria-selected="false" tabindex="-1">Briefing estratégico</button>',
  '<button type="button" role="tab" data-studio-tab="hypothesis" id="av-studio-tab-hypothesis" aria-controls="av-studio-panel-hypothesis" aria-selected="false" tabindex="-1">Oficina de hipóteses</button>',
  '<button type="button" role="tab" data-studio-tab="collections" id="av-studio-tab-collections" aria-controls="av-studio-panel-collections" aria-selected="false" tabindex="-1">Coleções</button>',
  '<button type="button" role="tab" data-studio-tab="country-profile" id="av-studio-tab-country-profile" aria-controls="av-studio-panel-country-profile" aria-selected="false" tabindex="-1">Perfis de países</button>',
  '<button type="button" role="tab" data-studio-tab="report" id="av-studio-tab-report" aria-controls="av-studio-panel-report" aria-selected="false" tabindex="-1">Relatório analítico</button>'
].join('');

if (html.split(focusTab).length !== 2) throw new Error('Expected exactly one focus tab in the canonical Study Studio.');
html = html.replace(focusTab, focusTab + extraTabs);

const focusPanel = '<section class="av-studio-panel" data-studio-panel="focus" id="av-studio-panel-focus"';
const panels = `
 <section class="av-studio-panel" data-studio-panel="briefing" id="av-studio-panel-briefing" aria-labelledby="av-studio-tab-briefing" role="tabpanel" tabindex="0" hidden>
  <div class="av-studio-intro"><span>06 / SÍNTESE ESTRATÉGICA</span><p>Organize o resultado de uma investigação em um documento claro. O instrumento estrutura apenas as informações que você registrar; não cria fatos nem valida evidências por conta própria. Consulte também a <a class="av-studio-context-link" href="/biblioteca/#av-timeline-title">linha do tempo histórica da Biblioteca</a> para situar acontecimentos no tempo.</p></div>
  <div class="av-studio-brief-grid">
   <label>Título do briefing<input id="av-brief-title" type="text" maxlength="120" placeholder="Ex.: Cenários fiscais e investimento público"></label>
   <label>Pergunta central<input id="av-brief-question" type="text" maxlength="240" placeholder="Qual decisão ou problema está em análise?"></label>
   <label>Contexto e recorte<textarea id="av-brief-context" rows="3" maxlength="4000" placeholder="Objeto, período, território e contexto relevante."></textarea></label>
   <label>Principais achados<textarea id="av-brief-findings" rows="3" maxlength="5000" placeholder="Registre os achados que a pesquisa efetivamente sustenta."></textarea></label>
   <label>Evidências e fontes<textarea id="av-brief-evidence" rows="3" maxlength="5000" placeholder="Dados, documentos, referências e links consultados."></textarea></label>
   <label>Limites e incertezas<textarea id="av-brief-limits" rows="3" maxlength="3000" placeholder="Lacunas, controvérsias e limites do método."></textarea></label>
   <label>Implicações ou próximos passos<textarea id="av-brief-next" rows="3" maxlength="3000" placeholder="Questões em aberto, decisões a preparar ou novas verificações."></textarea></label>
  </div>
  <div class="av-studio-actions"><button type="button" class="av-studio-button" id="av-brief-generate">Gerar estrutura</button><button type="button" class="av-studio-button is-quiet" id="av-brief-save">Enviar ao caderno</button><button type="button" class="av-studio-button is-quiet" id="av-brief-export">Exportar briefing (.md)</button></div>
  <pre class="av-studio-report" id="av-brief-preview" aria-live="polite">Preencha os campos e selecione “Gerar estrutura” para organizar o briefing.</pre>
 </section>
 <section class="av-studio-panel" data-studio-panel="hypothesis" id="av-studio-panel-hypothesis" aria-labelledby="av-studio-tab-hypothesis" role="tabpanel" tabindex="0" hidden>
  <div class="av-studio-intro"><span>07 / FORMULAÇÃO E TESTABILIDADE</span><p>Explicite uma hipótese provisória, seu mecanismo, explicações alternativas e o tipo de evidência necessário para avaliá-la. O instrumento não confunde associação com causalidade demonstrada.</p></div>
  <div class="av-studio-brief-grid">
   <label>Hipótese ou proposição<textarea id="av-hypothesis-claim" rows="3" maxlength="2500" placeholder="Escreva uma proposição que possa ser examinada."></textarea></label>
   <label>Fator explicativo<input id="av-hypothesis-cause" maxlength="180" placeholder="Variável explicativa ou condição"></label>
   <label>Resultado a compreender<input id="av-hypothesis-outcome" maxlength="180" placeholder="Resultado ou variável dependente"></label>
   <label>Mecanismo proposto<textarea id="av-hypothesis-mechanism" rows="3" maxlength="3000" placeholder="Como o fator poderia produzir ou influenciar o resultado?"></textarea></label>
   <label>Explicação alternativa<textarea id="av-hypothesis-alternative" rows="3" maxlength="3000" placeholder="Que outro fator poderia explicar a mesma observação?"></textarea></label>
   <label>Indicadores e evidências necessárias<textarea id="av-hypothesis-evidence" rows="3" maxlength="3000" placeholder="Que observações permitiriam examinar a proposição?"></textarea></label>
   <label>Limitações e riscos de inferência<textarea id="av-hypothesis-limits" rows="3" maxlength="3000" placeholder="Seleção, confundimento, mensuração, temporalidade e limites dos dados."></textarea></label>
  </div>
  <div class="av-studio-actions"><button type="button" class="av-studio-button" id="av-hypothesis-generate">Organizar hipótese</button><button type="button" class="av-studio-button is-quiet" id="av-hypothesis-save">Enviar ao caderno</button><button type="button" class="av-studio-button is-quiet" id="av-hypothesis-export">Exportar matriz (.md)</button></div>
  <pre class="av-studio-report" id="av-hypothesis-preview" aria-live="polite">Registre uma proposição e os elementos de seu desenho de investigação.</pre>
  <p class="av-method-note">Uma hipótese organizada não é um resultado empírico. A avaliação depende de fontes adequadas, desenho de pesquisa, operacionalização e exame de explicações concorrentes.</p>
 </section>
 <section class="av-studio-panel" data-studio-panel="collections" id="av-studio-panel-collections" aria-labelledby="av-studio-tab-collections" role="tabpanel" tabindex="0" hidden>
  <div class="av-studio-intro"><span>08 / ARQUIVO DE PESQUISA</span><p>Agrupe notas existentes em coleções temáticas e exporte cada percurso de investigação. Coleções e notas permanecem neste navegador, sem sincronização ou armazenamento em servidor.</p></div>
  <div class="av-studio-collection-create"><label for="av-collection-name">Nova coleção<input id="av-collection-name" type="text" maxlength="80" placeholder="Ex.: Estado e desenvolvimento"></label><button type="button" class="av-studio-button" id="av-collection-create">Criar coleção</button></div>
  <div class="av-studio-collection-toolbar"><label>Coleção ativa<select id="av-collection-select"><option value="">Nenhuma coleção criada</option></select></label><label>Adicionar nota<select id="av-collection-note-select"><option value="">Nenhuma nota disponível</option></select></label><button type="button" class="av-studio-button" id="av-collection-add-note">Adicionar à coleção</button></div>
  <div class="av-studio-actions"><button type="button" class="av-studio-button is-quiet" id="av-collection-export">Exportar coleção (.md)</button><button type="button" class="av-studio-button is-quiet" id="av-collection-delete">Excluir coleção</button></div>
  <div class="av-studio-note-status" id="av-collection-status" role="status">Crie uma coleção para começar a organizar suas notas.</div>
  <div class="av-studio-collection-list" id="av-collection-list"></div>
 </section>
`;
const additionalPanels = `
 <section class="av-studio-panel" data-studio-panel="country-profile" id="av-studio-panel-country-profile" aria-labelledby="av-studio-tab-country-profile" role="tabpanel" tabindex="0" hidden>
  <div class="av-studio-intro"><span>09 / PERFIL ECONÔMICO COMPARADO</span><p>Escolha as séries do Banco Mundial que deseja comparar. Os anos disponíveis podem diferir entre economias e indicadores; cada valor deve ser lido junto ao ano informado. Lacunas não são interpoladas nem estimadas.</p></div>
  <div class="av-studio-collection-toolbar av-country-profile-toolbar">
   <div class="av-country-profile-countries" id="av-country-profile-countries" role="group" aria-label="Economias para comparar">
    <label><input type="checkbox" value="BRA" checked> Brasil</label><label><input type="checkbox" value="USA" checked> Estados Unidos</label><label><input type="checkbox" value="CHN" checked> China</label><label><input type="checkbox" value="DEU"> Alemanha</label><label><input type="checkbox" value="IND"> Índia</label><label><input type="checkbox" value="JPN"> Japão</label><label><input type="checkbox" value="ARG"> Argentina</label><label><input type="checkbox" value="MEX"> México</label><label><input type="checkbox" value="CAN"> Canadá</label><label><input type="checkbox" value="GBR"> Reino Unido</label><label><input type="checkbox" value="FRA"> França</label><label><input type="checkbox" value="ZAF"> África do Sul</label><label><input type="checkbox" value="IDN"> Indonésia</label><label><input type="checkbox" value="KOR"> Coreia do Sul</label><label><input type="checkbox" value="AUS"> Austrália</label><label><input type="checkbox" value="TUR"> Turquia</label>
   </div>
   <fieldset class="av-country-profile-indicators" id="av-country-profile-indicators"><legend>INDICADORES A CONSULTAR</legend>
    <label><input type="checkbox" value="NY.GDP.MKTP.CD" checked> PIB nominal (US$ correntes)</label>
    <label><input type="checkbox" value="NY.GDP.MKTP.KD.ZG" checked> Crescimento do PIB</label>
    <label><input type="checkbox" value="FP.CPI.TOTL.ZG" checked> Inflação ao consumidor</label>
    <label><input type="checkbox" value="SL.UEM.TOTL.ZS" checked> Desemprego total</label>
    <label><input type="checkbox" value="NY.GDP.PCAP.CD"> PIB per capita</label>
    <label><input type="checkbox" value="NE.TRD.GNFS.ZS"> Comércio (% do PIB)</label>
    <label><input type="checkbox" value="BX.KLT.DINV.WD.GD.ZS"> Investimento estrangeiro direto (% do PIB)</label>
    <label><input type="checkbox" value="SI.POV.GINI"> Índice de Gini</label>
   </fieldset>
   <label for="av-country-profile-start">ANO INICIAL<input id="av-country-profile-start" type="number" min="1960" value="2000"></label><label for="av-country-profile-end">ANO FINAL<input id="av-country-profile-end" type="number" min="1960" value="2026"></label>
   <button type="button" class="av-studio-button" id="av-country-profile-run">Consultar perfil</button>
  </div>
  <div class="av-studio-actions"><button type="button" class="av-studio-button is-quiet" id="av-country-profile-export" disabled>Exportar ficha (.csv)</button></div>
  <div class="av-studio-note-status" id="av-country-profile-status" role="status">Selecione uma economia para consultar PIB, crescimento, inflação e desemprego.</div>
  <div class="av-country-profile-grid" id="av-country-profile-results" aria-live="polite"></div>
  <div class="av-studio-privacy"><span>FONTE: BANCO MUNDIAL · WORLD DEVELOPMENT INDICATORS</span><span id="av-country-profile-updated">Os anos disponíveis serão informados por indicador.</span></div>
 </section>
 <section class="av-studio-panel" data-studio-panel="report" id="av-studio-panel-report" aria-labelledby="av-studio-tab-report" role="tabpanel" tabindex="0" hidden>
  <div class="av-studio-intro"><span>10 / DOCUMENTO DE INVESTIGAÇÃO</span><p>Estruture um relatório analítico com método, evidências, interpretação, conclusões, limites e referências. O instrumento organiza somente o conteúdo registrado pelo pesquisador.</p></div>
  <div class="av-studio-brief-grid">
   <label>Título do relatório<input id="av-report-title" maxlength="180" placeholder="Ex.: Instituições e desenvolvimento econômico"></label>
   <label>Síntese executiva<textarea id="av-report-summary" rows="3" maxlength="4000" placeholder="Síntese dos achados efetivamente sustentados."></textarea></label>
   <label>Questão e objetivos<textarea id="av-report-question" rows="3" maxlength="3000" placeholder="Pergunta central, objetivos e recorte."></textarea></label>
   <label>Método e fontes<textarea id="av-report-method" rows="3" maxlength="4000" placeholder="Procedimentos, documentos, indicadores e critérios utilizados."></textarea></label>
   <label>Evidências e resultados<textarea id="av-report-evidence" rows="4" maxlength="6000" placeholder="Dados, documentos, observações e resultados."></textarea></label>
   <label>Análise e interpretação<textarea id="av-report-analysis" rows="4" maxlength="6000" placeholder="Interpretação dos achados e confronto com explicações alternativas."></textarea></label>
   <label>Conclusões e implicações<textarea id="av-report-conclusion" rows="3" maxlength="4000" placeholder="Conclusões proporcionais às evidências."></textarea></label>
   <label>Limitações e questões em aberto<textarea id="av-report-limits" rows="3" maxlength="4000" placeholder="Incertezas, lacunas e limites do desenho de pesquisa."></textarea></label>
   <label>Referências e documentos<textarea id="av-report-references" rows="3" maxlength="5000" placeholder="Referências completas, links e documentos consultados."></textarea></label>
  </div>
  <div class="av-studio-actions"><button type="button" class="av-studio-button" id="av-report-generate">Construir relatório</button><button type="button" class="av-studio-button is-quiet" id="av-report-save">Enviar ao caderno</button><button type="button" class="av-studio-button is-quiet" id="av-report-export">Exportar relatório (.md)</button></div>
  <pre class="av-studio-report" id="av-report-preview" aria-live="polite">Preencha os campos e construa o documento de investigação.</pre>
 </section>
`;
const focusIndex = html.indexOf(focusPanel);
if (focusIndex < 0 || html.indexOf(focusPanel, focusIndex + focusPanel.length) !== -1) throw new Error('Expected exactly one focus panel in the canonical Study Studio.');
const focusEnd = html.indexOf('</section>', focusIndex);
if (focusEnd < 0) throw new Error('Study Studio focus panel closing tag is missing.');
const insertionPoint = focusEnd + '</section>'.length;
html = html.slice(0, insertionPoint) + panels + additionalPanels + html.slice(insertionPoint);
for (const id of ['briefing','hypothesis','collections','country-profile','report']) {
  if (!html.includes('data-studio-tab="' + id + '"') || !html.includes('data-studio-panel="' + id + '"')) {
    throw new Error('Research instrument failed structural check: ' + id);
  }
}
const legacyUiScript = `
<script>
(function(){
  var exportButton=document.getElementById('export-notes');
  if(!exportButton)return;
  document.addEventListener('click',function(event){
    var button=event.target&&event.target.closest?event.target.closest('#export-notes'):null;
    if(!button)return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    var data={items:[]};
    try{data=JSON.parse(localStorage.getItem('avanty.study.v1')||'{}')}catch(error){}
    var items=Array.isArray(data.items)?data.items:[];
    var content='AVANTY — LISTA DE LEITURAS\\n\\n'+(items.length?items.map(function(item){return '- '+String(item.title||'Leitura')+' ('+String(item.kind||'Referência')+')'}).join('\\n'):'Nenhuma leitura guardada.');
    var url=URL.createObjectURL(new Blob(['\\uFEFF'+content],{type:'text/plain;charset=utf-8'}));
    var link=document.createElement('a');link.href=url;link.download='avanty-lista-de-leituras.txt';
    document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  },true);
})();
</script>`;
html=html.replace('</body>',legacyUiScript+'</body>');
fs.writeFileSync(file, html);
console.log('AVANTY_RESEARCH_DESK_TOOLS=5/5');
console.log('AVANTY_RESEARCH_DESK_TABS=10');
