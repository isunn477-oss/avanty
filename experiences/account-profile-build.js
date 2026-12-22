'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('public');
const homepagePath = path.join(root, 'index.html');
if (!fs.existsSync(homepagePath)) throw new Error('AVANTY_PROFILE: homepage build missing.');

const assetsDir = path.join(root, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });
fs.copyFileSync(
  path.resolve('experiences/account-profile.css'),
  path.join(assetsDir, 'account-profile.css'),
);
fs.copyFileSync(
  path.resolve('experiences/account-profile.js'),
  path.join(assetsDir, 'account-profile.js'),
);

let page = fs.readFileSync(homepagePath, 'utf8');
const main = page.match(/<main\b[^>]*>[\s\S]*?<\/main>/i);
if (!main) throw new Error('AVANTY_PROFILE: homepage main element missing.');

const profileMain = `<main id="main-content">
<section class="account-profile-shell" aria-labelledby="account-profile-title">
  <header class="account-profile-heading">
    <p class="account-profile-kicker">AVANTY · IDENTIDADE</p>
    <h1 id="account-profile-title">Seu perfil. <em>Seu percurso.</em></h1>
    <p>Gerencie os dados básicos da sua identidade AVANTY. As permissões e o papel da conta são controlados exclusivamente pelo servidor.</p>
  </header>
  <section class="account-profile-card" aria-label="Dados do perfil">
    <form id="account-profile-form" class="account-profile-form" hidden>
      <label for="account-profile-name">Nome de exibição</label>
      <input id="account-profile-name" name="displayName" type="text" autocomplete="nickname" maxlength="80" required>
      <label for="account-profile-avatar">URL segura do avatar (opcional)</label>
      <input id="account-profile-avatar" name="avatarUrl" type="url" inputmode="url" placeholder="https://…" pattern="https://.+" maxlength="2048">
      <label for="account-profile-avatar-file">Ou envie uma imagem de perfil</label>
      <input id="account-profile-avatar-file" name="avatarFile" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="account-profile-avatar-help">
      <p id="account-profile-avatar-help" class="account-profile-help">JPEG, PNG ou WebP · até 5 MB. O arquivo fica em armazenamento privado.</p>
      <img id="account-profile-avatar-preview" class="account-profile-avatar-preview" alt="Prévia da imagem de perfil" hidden>
      <button id="account-profile-avatar-remove" class="account-profile-avatar-remove" type="button" hidden>Remover imagem de perfil</button>
      <button id="account-profile-submit" class="account-profile-submit" type="submit">Salvar perfil</button>
    </form>
    <p id="account-profile-status" class="account-profile-status" role="status" aria-live="polite">Verificando sua identidade…</p>
    <nav class="account-profile-foot" aria-label="Navegação da conta">
      <a href="/acesso/">Acesso e segurança</a>
      <a href="/">Voltar ao início</a>
    </nav>
  </section>
  <section class="account-notifications" aria-labelledby="account-notifications-title">
    <header class="account-notifications-heading">
      <div>
        <p class="account-profile-kicker">AVANTY · ATUALIZAÇÕES</p>
        <h2 id="account-notifications-title">Notificações</h2>
        <p>Acompanhe revisões, publicações e atualizações da sua conta.</p>
      </div>
      <span id="account-notification-unread" class="account-notification-counter" aria-live="polite">0 não lidas</span>
    </header>
    <p id="account-notification-status" class="account-notification-status" role="status" aria-live="polite">Carregando suas notificações…</p>
    <ul id="account-notification-list" class="account-notification-list" aria-label="Notificações da conta" hidden></ul>
    <div class="account-notification-actions">
      <button id="account-notification-retry" class="account-notification-secondary" type="button" hidden>Tentar novamente</button>
      <button id="account-notification-more" class="account-notification-secondary" type="button" hidden>Carregar mais</button>
    </div>
  </section>
</section>
</main>`;
page = page.replace(main[0], profileMain);
page = page.replace(/<title>[\s\S]*?<\/title>/i, '<title>AVANTY · Meu perfil</title>');
page = page.replace(
  /<meta\s+name=["']description["'][^>]*>/i,
  '<meta name="description" content="Gerencie seu perfil e seus dados de identidade na AVANTY.">',
);
page = page.replace(
  '</head>',
  '<meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/assets/account-profile.css?v=avanty-profile-20261222-2"><script defer src="/assets/account-profile.js?v=avanty-profile-20261222-2"></script></head>',
);
page = page.replace(
  /<link\s+rel=["']canonical["'][^>]*>/i,
  '<link rel="canonical" href="https://avanty-chi.vercel.app/conta/perfil/">',
);
page = page.replace(/<html\b[^>]*>/i, (opening) =>
  opening
    .replace(/data-av-page=["'][^"']*["']/i, '')
    .replace(/>$/, ' data-av-page="profile">'),
);

const route = path.join(root, 'conta', 'perfil');
fs.mkdirSync(route, { recursive: true });
fs.writeFileSync(path.join(route, 'index.html'), page);

const built = fs.readFileSync(path.join(route, 'index.html'), 'utf8');
for (const marker of [
  'id="account-profile-form"',
  'name="robots" content="noindex, nofollow"',
  'data-av-page="profile"',
  'id="account-notification-list"',
  'id="account-notification-unread"',
]) {
  if (!built.includes(marker)) {
    throw new Error('AVANTY_PROFILE: expected route marker missing: ' + marker);
  }
}
for (const asset of ['account-profile.css', 'account-profile.js']) {
  if (!fs.existsSync(path.join(assetsDir, asset))) {
    throw new Error('AVANTY_PROFILE: missing built asset ' + asset);
  }
}
const profileRuntime = fs.readFileSync(path.join(assetsDir, 'account-profile.js'), 'utf8');
if (!profileRuntime.includes('/api/v1/profile') || !profileRuntime.includes('/api/v1/notifications') || !profileRuntime.includes('/api/v1/uploads')) {
  throw new Error('AVANTY_PROFILE: profile API client missing.');
}
console.log('AVANTY_PROFILE_BUILD=OK route=/conta/perfil/ private_data=server-authorized');
