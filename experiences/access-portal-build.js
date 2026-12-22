'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('public');
if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error('AVANTY_ACCESS: built homepage missing.');
const pageFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name.endsWith('.html')) pageFiles.push(file);
  }
}
walk(root);

const accessLink = '<a class="avanty-access-link" href="/acesso/" aria-label="Entrar ou criar uma conta">Acesso <span aria-hidden="true">↗</span></a>';
const accessCssTag = '<link rel="stylesheet" href="/assets/avanty-access.css?v=avanty-access-20261222-1">';
const authConfigTag = '<script src="/assets/avanty-auth-config.js?v=avanty-access-20261222-1"></script>';\nconst accessJsTag = '<script defer src="/assets/avanty-access.js?v=avanty-access-20261222-1"></script>';
const assetsDir = path.join(root, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });
fs.copyFileSync(path.resolve('experiences/avanty-access.css'), path.join(assetsDir, 'avanty-access.css'));
fs.copyFileSync(path.resolve('experiences/avanty-access.js'), path.join(assetsDir, 'avanty-access.js'));
let linkedPages = 0;
for (const file of pageFiles) {
  if (file.endsWith(path.join('acesso', 'index.html'))) continue;
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('class="avanty-access-link"') && /<header\b[^>]*>[\s\S]*?<\/header>/i.test(html)) {
    html = html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/i, header => header.replace(/<\/header>/i, accessLink + '</header>'));
    if (!html.includes('/assets/avanty-access.css?v=avanty-access-20261222-1')) html = html.replace('</head>', accessCssTag + '</head>');
    fs.writeFileSync(file, html);
    linkedPages++;
  }
}

const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let portal = homepage;
const main = portal.match(/<main\b[^>]*>[\s\S]*?<\/main>/i);
if (!main) throw new Error('AVANTY_ACCESS: homepage main element missing; refusing to emit a malformed access route.');
const portalMain = `<main id="main-content">
<section class="access-shell" aria-labelledby="access-title">
<div class="access-intro">
<p class="access-kicker">AVANTY · IDENTIDADE E ACESSO</p>
<h1 id="access-title">A inteligência começa com <em>contexto.</em></h1>
<p>Entre para organizar seu percurso, acompanhar estudos e acessar recursos vinculados ao seu perfil.</p>
<div class="access-principles"><span>Autenticação</span><span>Perfil individual</span><span>Permissões explícitas</span></div>
</div>
<div class="access-card">
<div class="access-tabs" role="tablist" aria-label="Opções de acesso">
<button type="button" role="tab" aria-selected="true" data-auth-mode="login">Entrar</button>
<button type="button" role="tab" aria-selected="false" data-auth-mode="signup">Criar conta</button>
<button type="button" role="tab" aria-selected="false" data-auth-mode="recover">Recuperar</button>
</div>
<form id="avanty-auth-form" novalidate>
<label for="auth-name" data-field="name" hidden>Nome de exibição</label>
<input id="auth-name" name="name" autocomplete="name" placeholder="Nome de exibição" data-field="name" hidden>
<label for="auth-email">E-mail</label>
<input id="auth-email" name="email" type="email" autocomplete="email" placeholder="seu@email.com" required>
<label for="auth-password" data-field="password">Senha</label>
<input id="auth-password" name="password" type="password" autocomplete="current-password" minlength="8" placeholder="Mínimo de 8 caracteres" data-field="password" required>
<button class="access-submit" type="submit" id="auth-submit">Entrar na AVANTY <span aria-hidden="true">→</span></button>
<p class="access-status" id="auth-status" role="status" aria-live="polite">A autenticação é feita pelo provedor conectado; nenhum acesso é simulado.</p>
</form>
<div class="access-session" id="auth-session" hidden>
<div><span class="access-session-label">Sessão ativa</span><strong id="auth-user"></strong><span id="auth-role">Perfil: leitor</span></div>
<button type="button" id="auth-signout">Encerrar sessão</button>
</div>
<div class="access-footnote"><span class="access-lock" aria-hidden="true">◈</span> Sessão protegida · Permissões por perfil · Recuperação por e-mail</div>
</div>
</section>
<section class="access-architecture">
<p class="access-kicker">MODELO DE ACESSO</p>
<h2>Uma identidade. <em>Permissões governadas.</em></h2>
<div class="access-grid">
<article><b>01 / Identidade</b><h3>Autenticação verificável</h3><p>Login, cadastro, recuperação de senha e encerramento de sessão por provedor de identidade.</p></article>
<article><b>02 / Perfil</b><h3>Contexto do usuário</h3><p>Perfil individual com nome, preferências e função atribuída. O usuário não eleva a própria permissão.</p></article>
<article><b>03 / Governança</b><h3>Acesso mínimo necessário</h3><p>Leitura e edição protegidas por políticas de banco de dados; papéis não são confiados apenas à interface.</p></article>
</div>
</section>
</main>`;
portal = portal.replace(main[0], portalMain);
portal = portal.replace(/<title>[\s\S]*?<\/title>/i, '<title>AVANTY · Acesso e identidade</title>');
portal = portal.replace(/<meta\s+name=["']description["'][^>]*>/i, '<meta name="description" content="Acesso AVANTY: autenticação, perfil e permissões governadas.">');
portal = portal.replace(/<link\s+rel=["']canonical["'][^>]*>/i, '<link rel="canonical" href="https://avanty-chi.vercel.app/acesso/">');
portal = portal.replace(/<html\b[^>]*>/i, opening => opening.replace(/data-av-page=["'][^"']*["']/i, '').replace(/>$/, ' data-av-page="access">'));
portal = portal.replace(/<\/head>/i, '<link rel="stylesheet" href="/assets/avanty-access.css?v=avanty-access-20261222-1"><script defer src="/assets/avanty-access.js?v=avanty-access-20261222-1"></script></head>');
const accessDir = path.join(root, 'acesso');
fs.mkdirSync(accessDir, { recursive: true });
fs.writeFileSync(path.join(accessDir, 'index.html'), portal);
const config = {
  supabaseUrl: process.env.AVANTY_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  anonKey: process.env.AVANTY_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
};
fs.writeFileSync(path.join(root, 'assets', 'avanty-auth-config.js'), 'window.AVANTY_AUTH_CONFIG = Object.freeze(' + JSON.stringify(config) + ');\\n');
const builtPortal = fs.readFileSync(path.join(accessDir, 'index.html'), 'utf8');
if (!builtPortal.includes('id="avanty-auth-form"') || !builtPortal.includes('data-av-page="access"') || !builtPortal.includes('/assets/avanty-access.js?v=avanty-access-20261222-1')) throw new Error('AVANTY_ACCESS: login form, route identity, or auth runtime missing.');
if (!fs.existsSync(path.join(assetsDir, 'avanty-access.css')) || !fs.existsSync(path.join(assetsDir, 'avanty-access.js'))) throw new Error('AVANTY_ACCESS: portal assets were not emitted.');
console.log('AVANTY_ACCESS_PORTAL=OK page=/acesso/ linked_pages=' + linkedPages + ' auth_provider=' + (config.supabaseUrl && config.anonKey ? 'configured' : 'not-configured') + ' fake_auth=none');
