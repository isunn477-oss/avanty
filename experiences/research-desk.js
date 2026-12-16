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
  '<button type="button" role="tab" data-studio-tab="collections" id="av-studio-tab-collections" aria-controls="av-studio-panel-collections" aria-selected="false" tabindex="-1">Coleções</button>'
].join('');

if (html.split(focusTab).length !== 2) throw new Error('Expected exactly one focus tab in the canonical Study Studio.');
html = html.replace(focusTab, focusTab + extraTabs);

const focusPanel = '<section class="av-studio-panel" data-studio-panel="focus" id="av-studio-panel-focus"';
const panels = `
 <section class="av-studio-panel" data-studio-panel="briefing" id="av-studio-panel-briefing" aria-labelledby="av-studio-tab-briefing" role="tabpanel" tabindex="0" hidden>
  <div class="av-studio-intro"><span>06 / SÍNTESE ESTRATÉGICA</span><p>Organize o resultado de uma investigação em um documento claro. O instrumento estrutura apenas as informações que você registrar; não cria fatos nem valida evidências por conta própria.</p></div>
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
const focusIndex = html.indexOf(focusPanel);
if (focusIndex < 0 || html.indexOf(focusPanel, focusIndex + focusPanel.length) !== -1) throw new Error('Expected exactly one focus panel in the canonical Study Studio.');
html = html.slice(0, focusIndex) + panels + html.slice(focusIndex);
for (const id of ['briefing','hypothesis','collections']) {
  if (!html.includes('data-studio-tab="' + id + '"') || !html.includes('data-studio-panel="' + id + '"')) {
    throw new Error('Research instrument failed structural check: ' + id);
  }
}
fs.writeFileSync(file, html);
console.log('AVANTY_RESEARCH_DESK_TOOLS=3/3');
console.log('AVANTY_RESEARCH_DESK_TABS=8');
