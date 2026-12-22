# AVANTY — Ideias em perspectiva

Plataforma editorial independente dedicada à política, filosofia, economia política, história e relações internacionais.

## Produção

- **Site:** https://avanty-chi.vercel.app
- **Repositório:** https://github.com/isunn477-oss/avanty
- **Produção:** branch `main` → Vercel
- **Saída estática:** `public/`
- **Node:** 26.x

## Arquitetura atual

A apresentação existente permanece em HTML, CSS e JavaScript, com geração estática e CDN. A evolução da plataforma adiciona TypeScript strict, Vercel Functions, PostgreSQL/Supabase e serviços por domínio gradualmente, sem reconstruir o front-end como uma aplicação paralela.

O desenho completo, modelo de dados, integrações e gates estão em [PLATFORM-ARCHITECTURE.md](PLATFORM-ARCHITECTURE.md). O inventário de manutenção do site está em [OPERATIONS.md](OPERATIONS.md).

## Qualidade e build

```bash
npm install
npm run verify
npm run build:site
```

`npm run verify` executa Prettier, ESLint, TypeScript strict e Vitest. `npm run build:site` executa o build estático existente. A Vercel usa `bash scripts/vercel-build.sh` para executar os gates antes do build. O pipeline está em [.github/workflows/quality.yml](.github/workflows/quality.yml).

### API inicial

- `GET /api/v1/health` — liveness do serviço, capacidades configuradas e estado limitado/pronto.
- Métodos não suportados retornam `application/problem+json` e HTTP 405.
- A rota não expõe valores de variáveis de ambiente nem afirma que provedores não configurados estão disponíveis.

## Banco de dados

O modelo Drizzle tipado está em `db/schema/`. As migrações SQL versionadas estão em `supabase/migrations/`. O runner tem checksum SHA-256, transações, advisory lock e ledger privado:

```bash
npm run db:status
npm run db:migrate
```

Configure `DATABASE_URL` apenas para a aplicação e `DATABASE_MIGRATION_URL` apenas para o runner privilegiado. Não use a chave service-role no pool normal da aplicação. Atribuições de papel são administradas no servidor; RLS limita consultas a dados próprios.

A Fase 2 passou por testes PGlite em PostgreSQL embutido. Ainda é necessário criar o projeto Supabase, aplicar as migrações nele e repetir testes de isolamento com usuários reais. O banco externo não foi provisionado e nenhuma migração foi aplicada em produção.

## Estado das integrações

O projeto Vercel foi verificado sem variáveis de ambiente cadastradas. Portanto PostgreSQL/Supabase Auth, pagamentos, e-mail, IA e monitoramento externo permanecem desligados. O modo sandbox não cria contas, pedidos, pagamentos nem mensagens fictícias.

**O código da Fase 3 está implementado, mas o login continua desativado em produção.** O navegador agora chama apenas `/api/v1/auth/*`; tokens de acesso/renovação ficam em cookie de sessão cifrado, `HttpOnly`, `SameSite=Lax` e `Secure` em produção. Os fluxos foram testados com um provedor simulado, não com um projeto Supabase real. Configure o Supabase de homologação, os modelos de e-mail e o segredo de sessão conforme [AUTH-SETUP.md](AUTH-SETUP.md) antes de habilitar autenticação.

Variáveis e modelos de e-mail do Supabase estão documentados em [AUTH-SETUP.md](AUTH-SETUP.md) e [.env.example](.env.example). Nunca inclua uma chave service-role, segredo de pagamento, token de e-mail ou chave privada em código cliente.

## Estado de entrega

- **Fase 0:** arquitetura, rotas, modelo de dados e integrações documentados.
- **Fase 1:** fundação TypeScript/API/qualidade/CI aprovada.
- **Fase 2:** schema Drizzle, migração RBAC e testes PGlite aprovados; integração ao Supabase externo pendente.
- **Fase 3:** endpoints de autenticação, cookie cifrado, renovação, confirmação e recuperação aprovados em testes automatizados; integração Supabase externa, OAuth, MFA e passkeys pendentes.
- **Fases 4–9:** ainda não implementadas.

Resultados de Lighthouse, WCAG, segurança, carga, RPO/RTO e restauração serão reportados somente após medição. Metas de Web Vitals (LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 em p75) não são declaradas como atingidas sem dados reais.

## CMS editorial e identidade (implementação em preview)

A evolução de plataforma acrescenta uma camada de identidade server-side e o **AVANTY Editorial Studio** em `/admin/conteudo/`. O CMS possui rascunhos, revisão, publicação, arquivamento, taxonomia e histórico imutável de versões. O editor não publica diretamente; o servidor/RLS exige papel e permissão adequados. A prévia local usa texto seguro e não executa HTML.

A Fase 3 adiciona login/cadastro/recovery, confirmação de e-mail, OAuth Google/GitHub via PKCE e MFA TOTP. Os tokens de sessão são cifrados e mantidos em cookie `HttpOnly`, não no armazenamento JavaScript. Passkeys/WebAuthn ainda não foram implementadas.

**Estado de produção:** a PR #55 está em preview. A produção ainda não recebeu essa camada. O Supabase externo, SMTP e credenciais OAuth não estão configurados; sem esses serviços o portal mostra indisponibilidade real e não simula usuários. A migração CMS foi validada em PGlite, não aplicada em um banco de produção.

A arquitetura, rotas, entidades, integrações, fases, resultados de CI e pendências estão documentados em [PLATFORM-ARCHITECTURE.md](PLATFORM-ARCHITECTURE.md).


### Fase 5A — perfil e pesquisa

A branch de evolução inclui a página privada de perfil `/conta/perfil/`, API `GET/PATCH /api/v1/profile` com autorização por sessão e RLS, e pesquisa full-text `GET /api/v1/search` limitada ao conteúdo publicado. A pesquisa utiliza tsvector gerado e índice GIN. Notificações e armazenamento privado seguem pendentes na subfase 5B.
