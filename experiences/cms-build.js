'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('public');
const homepagePath = path.join(root, 'index.html');
if (!fs.existsSync(homepagePath)) throw new Error('AVANTY_CMS: homepage shell missing.');

const homepage = fs.readFileSync(homepagePath, 'utf8');
const main = homepage.match(/<main\b[^>]*>[\s\S]*?<\/main>/i);
if (!main) throw new Error('AVANTY_CMS: homepage main element missing; refusing to emit a malformed editor.');

const cmsMain = `<main id="main-content">
<section class="cms-shell" aria-labelledby="cms-title">
<header class="cms-heading">
<div>
<p class="cms-kicker">AVANTY · REDAÇÃO E GOVERNANÇA</p>
<h1 id="cms-title">Editorial <em>Studio.</em></h1>
<p class="cms-lede">Rascunho, revisão e publicação com histórico de versões e permissões verificadas no servidor.</p>
</div>
<div class="cms-status"><span id="cms-status-dot" aria-hidden="true"></span><span id="cms-access-status" role="status" aria-live="polite">Verificando identidade e acesso…</span></div>
</header>
<section id="cms-gate" hidden>
<div class="cms-workspace">
<aside class="cms-library" aria-labelledby="cms-library-title">
<div class="cms-panel-head"><div><p class="cms-kicker">ACERVO EDITORIAL</p><h2 id="cms-library-title">Documentos</h2></div><button type="button" id="cms-refresh" class="cms-icon-button" aria-label="Atualizar lista">↻</button></div>
<label for="cms-list-status">Estado editorial</label>
<select id="cms-list-status">
<option value="draft">Rascunhos</option>
<option value="review">Em revisão</option>
<option value="published">Publicados</option>
<option value="archived">Arquivados</option>
</select>
<label for="cms-list-search">Filtrar documentos</label>
<input id="cms-list-search" type="search" placeholder="Título ou slug">
<button type="button" id="cms-new" class="cms-secondary">+ Novo rascunho</button>
<p id="cms-list-status-message" class="cms-muted" role="status" aria-live="polite"></p>
<ul id="cms-items" class="cms-items" aria-label="Documentos editoriais"></ul>
</aside>
<section class="cms-editor-panel" aria-labelledby="cms-editor-title">
<div class="cms-panel-head"><div><p class="cms-kicker">EDITOR DE CONTEÚDO</p><h2 id="cms-editor-title">Novo documento</h2></div><span id="cms-record-status" class="cms-record-status">RASCUNHO</span></div>
<form id="cms-form">
<input id="cms-id" name="id" type="hidden">
<div class="cms-fields-two">
<div><label for="cms-slug">Slug / URL</label><input id="cms-slug" name="slug" required maxlength="180" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="pensamento-politico-moderno"></div>
<div><label for="cms-type">Tipo de conteúdo</label><select id="cms-type" name="contentType" required><option value="essay">Ensaio</option><option value="thinker">Pensador</option><option value="theory">Teoria</option><option value="concept">Conceito</option><option value="event">Evento histórico</option><option value="institution">Instituição</option><option value="document">Documento</option><option value="relation">Relação intelectual</option></select></div>
</div>
<div class="cms-fields-two">
<div><label for="cms-locale">Idioma</label><select id="cms-locale" name="locale"><option value="pt-BR">Português (Brasil)</option><option value="en">English</option><option value="es">Español</option></select></div>
<div><label for="cms-title-field">Título</label><input id="cms-title-field" name="title" required maxlength="240" placeholder="Título editorial"></div>
</div>
<div><label for="cms-summary">Resumo / descrição</label><textarea id="cms-summary" name="summary" rows="3" maxlength="1200" placeholder="Contexto, tese central e síntese do conteúdo"></textarea></div>
<div><label for="cms-body">Corpo em Markdown</label><textarea id="cms-body" name="bodyMarkdown" rows="18" maxlength="250000" spellcheck="true" placeholder="# Título\n\nArgumento, contexto histórico, fontes e relações críticas…"></textarea><p class="cms-muted">Markdown textual. HTML não é executado. Fontes e referências devem ser citadas no conteúdo.</p></div>
<div><label for="cms-change-note">Nota da revisão</label><input id="cms-change-note" name="changeNote" maxlength="500" placeholder="O que mudou nesta versão?"></div>
<div class="cms-actions">
<button type="button" id="cms-preview-button" class="cms-secondary">Pré-visualizar</button>
<button type="button" id="cms-save-draft" class="cms-primary">Salvar rascunho</button>
<button type="button" id="cms-send-review" class="cms-secondary">Enviar para revisão</button>
<button type="button" id="cms-publish" class="cms-primary" hidden>Publicar</button>
<button type="button" id="cms-archive" class="cms-danger" hidden>Arquivar</button>
</div>
<p id="cms-save-status" class="cms-save-status" role="status" aria-live="polite"></p>
</form>
<section id="cms-preview" class="cms-preview" hidden aria-labelledby="cms-preview-title">
<div class="cms-panel-head"><div><p class="cms-kicker">PRÉVIA LOCAL</p><h2 id="cms-preview-title">Pré-visualização</h2></div><button type="button" id="cms-preview-close" class="cms-icon-button" aria-label="Fechar prévia">×</button></div>
<p class="cms-muted">Prévia em texto seguro. O conteúdo não é publicado nem interpretado como HTML.</p>
<article id="cms-preview-content" class="cms-preview-content"></article>
</section>
</section>
</div>
</section>
<section id="cms-denied" class="cms-denied" hidden><p class="cms-kicker">ACESSO RESTRITO</p><h2>O espaço editorial exige uma função autorizada.</h2><p>Entre com sua conta. O servidor verifica as permissões de edição e publicação em cada operação.</p><a href="/acesso/">Entrar na AVANTY ↗</a></section>
</section>
</main>`;
let page = homepage.replace(main[0], cmsMain);
page = page.replace(/<title>[\s\S]*?<\/title>/i, '<title>AVANTY · Editorial Studio</title>');
page = page.replace(/<meta\s+name=["']description["'][^>]*>/i, '<meta name="description" content="AVANTY Editorial Studio: gestão editorial, revisão e publicação governadas.">');
page = page.replace(/<link\s+rel=["']canonical["'][^>]*>/i, '<link rel="canonical" href="https://avanty-chi.vercel.app/admin/conteudo/">');
page = page.replace(/<html\b[^>]*>/i, opening => opening.replace(/data-av-page=["'][^"']*["']/i, '').replace(/>$/, ' data-av-page="cms">'));

page = page.replace('</head>', '<meta name="robots" content="noindex, nofollow">' + '</head>');

const cssTag = '<link rel="stylesheet" href="/assets/avanty-cms.css?v=avanty-cms-20261222-1">';
const jsTag = '<script defer src="/assets/avanty-cms.js?v=avanty-cms-20261222-1"></script>';
if (!page.includes(cssTag)) page = page.replace('</head>', cssTag + '</head>');
if (!page.includes(jsTag)) page = page.replace('</body>', jsTag + '</body>');

const route = path.join(root, 'admin', 'conteudo', 'index.html');
fs.mkdirSync(path.dirname(route), { recursive: true });
fs.writeFileSync(route, page);

const assetsDir = path.join(root, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });
fs.copyFileSync(path.resolve('experiences/avanty-cms.css'), path.join(assetsDir, 'avanty-cms.css'));
fs.copyFileSync(path.resolve('experiences/avanty-cms.js'), path.join(assetsDir, 'avanty-cms.js'));

const emitted = fs.readFileSync(route, 'utf8');
for (const marker of ['cms-form', 'cms-preview-button', 'cms-publish', 'cms-archive', 'avanty-cms.js', 'avanty-cms.css']) {
  if (!emitted.includes(marker)) throw new Error('AVANTY_CMS: emitted route missing required marker ' + marker);
}
console.log('AVANTY_CMS_BUILD=OK route=/admin/conteudo/ editor=server-permissioned preview=safe-text publication=review-gated');