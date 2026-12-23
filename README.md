# AVANTY — Ideias em perspectiva

Plataforma editorial independente dedicada à política, filosofia, economia política, história e relações internacionais.

## Produção e desenvolvimento

- **Site de produção:** https://avanty-chi.vercel.app
- **Repositório:** https://github.com/isunn477-oss/avanty
- **Produção:** branch `main` → Vercel
- **Saída estática:** `public/`
- **Node.js:** 26.x
- **Plano técnico e arquitetura:** [PLATFORM-ARCHITECTURE.md](PLATFORM-ARCHITECTURE.md)
- **Status verificável, gates e pendências:** [PLATFORM-STATUS.md](PLATFORM-STATUS.md)
- **Inventário operacional histórico:** [OPERATIONS.md](OPERATIONS.md)

A AVANTY preserva a apresentação existente em HTML, CSS e JavaScript. A evolução acrescenta TypeScript strict, Vercel Functions, PostgreSQL/Supabase e serviços por domínio, sem criar uma aplicação paralela nem substituir o front-end existente.

## Qualidade e build

```bash
npm install
npm run verify
npm run build:site
```

- `npm run verify`: Prettier, ESLint, TypeScript strict e Vitest.
- `npm run build:site`: build estático existente.
- `npm run build`: executa a verificação completa e depois o build do site.
- A Vercel e o GitHub Actions usam `npm run build` como comando de validação e construção.

O status do CI e do preview deve ser consultado no [PLATFORM-STATUS.md](PLATFORM-STATUS.md), que registra SHA, execução e deployment observados. Não considerar um resultado antigo como prova do HEAD atual.

## Contrato da API

A especificação OpenAPI 3.1 está versionada em [`openapi.json`](openapi.json). Ela documenta as rotas públicas, autenticação, CMS, perfil e busca, incluindo parâmetros, corpos, respostas e o esquema de sessão por cookie.

Valide a cobertura do contrato em relação ao roteador de autenticação e às rotas implementadas:

```bash
npm run openapi:check
```

O comando é executado como parte de `npm run verify` e do build completo. A documentação não declara integrações externas disponíveis apenas porque a rota está descrita.

## API inicial

- `GET /api/v1/health`: liveness do serviço; `readiness: ready` exige que o banco configurado responda a `SELECT 1`. Se o banco não responder, a rota mantém HTTP 200 para liveness, informa `readiness: limited`, `capabilities.database=false` e `serviceIssues` com `database_unavailable`.
- Respostas de erro usam `application/problem+json`.
- A rota não expõe valores de variáveis de ambiente nem declara provedores não configurados como disponíveis.

## Banco de dados

O schema Drizzle está em `db/schema/`; as migrations SQL versionadas estão em `supabase/migrations/`.

```bash
npm run db:status
npm run db:migrate
```

Configure `DATABASE_URL` para a aplicação e `DATABASE_MIGRATION_URL` somente para o runner privilegiado. Não utilize credenciais service-role no pool normal da aplicação. Atribuições de papéis são administradas no servidor; RLS limita consultas aos dados autorizados.

**Importante:** os testes PGlite validam o comportamento do schema e das políticas em ambiente embutido. Eles não substituem a criação de um projeto Supabase, a aplicação das migrations nele e os testes de isolamento com contas reais.

## Identidade e autenticação

A camada de autenticação inclui cadastro, login, sessão, renovação, confirmação de e-mail, recuperação, atualização de senha e logout. O navegador utiliza endpoints same-origin; tokens não são disponibilizados ao armazenamento JavaScript e a sessão é mantida em cookie cifrado e protegido.

Os fluxos automatizados foram exercitados com provedor simulado. Isso **não** comprova integração externa. Antes de habilitar login em produção, configure Supabase Auth, segredo de sessão, modelos e entrega de e-mail, OAuth providers, callbacks e políticas de MFA conforme [AUTH-SETUP.md](AUTH-SETUP.md).

Passkeys/WebAuthn, proteção antiabuso distribuída e validação completa de revogação com contas reais permanecem pendentes.

## CMS, perfil e busca

A implementação em desenvolvimento inclui:

- CMS editorial em `/admin/conteudo/`, com rascunho, revisão, publicação, arquivamento, taxonomia e histórico de versões.
- Perfil em `/conta/perfil/`, com `GET/PATCH /api/v1/profile`.
- Busca full-text em `GET /api/v1/search`, limitada a conteúdo publicado.
- Caixa de notificações em `GET/PATCH /api/v1/notifications`: eventos editoriais, lista paginada, contador de não lidas e marcação de leitura com RLS por usuário.
- Avatar com upload no perfil: intenção assinada, envio direto ao bucket privado, referência `storage://` vinculada à própria conta, URL temporária de visualização e remoção.

O CMS foi exercitado em testes automatizados/PGlite. Perfil e busca possuem implementação e testes no repositório. A validação com Supabase externo, usuários reais e RLS real ainda é necessária. Não tratar esses módulos como serviços ativos em produção antes dessa validação.

## Estado de entrega

- **Fase 0:** arquitetura, rotas, modelo de dados e integrações documentados.
- **Fase 1:** fundação TypeScript/API/qualidade/CI implementada; CI do commit auditado aprovado.
- **Fase 2:** schema Drizzle, migrations RBAC e testes PGlite implementados; Supabase externo e RLS com contas reais pendentes.
- **Fase 3:** handlers de autenticação e testes automatizados implementados; provedores externos e contas reais pendentes.
- **Fase 4:** CMS implementado e testado localmente; integração externa pendente.
- **Fase 5A:** perfil e pesquisa implementados; validação externa pendente.
- **Fase 5B:** notificações internas, bucket privado, APIs assinadas e upload de avatar no perfil implementados e testados localmente com mocks/PGlite; Supabase real, inspeção MIME no servidor, e-mail transacional e push pendentes.
- **Fase 6:** e-commerce e pagamentos pendentes.
- **Fase 7:** administração e auditoria parcialmente implementadas; escopo restante pendente.
- **Fase 8:** IA, filas, PWA, internacionalização e governança de privacidade pendentes.
- **Fase 9:** segurança externa, WCAG 2.2 AA, Lighthouse, carga, Web Vitals, backup/restauração e E2E em produção não concluídos.

## Situação de publicação

O build local no snapshot `62b7aba` passou com 36 arquivos de teste e 92 testes aprovados. O GitHub Actions #180 passou no HEAD `e3ba8a8`, com 18 arquivos de teste aprovados, OpenAPI, Prettier, lint, TypeScript e build integral. O Preview Vercel mais recente em `READY` é anterior às alterações recentes; deployments posteriores foram limitados por `build-rate-limit`. Isso não significa que a PR foi integrada nem que a produção recebeu as alterações.

O Supabase externo e as variáveis de ambiente ainda precisam ser provisionados e testados. Nenhuma métrica de Lighthouse, WCAG, carga, RPO/RTO, restauração ou Web Vitals deve ser declarada como atingida sem medição documentada.

**Não habilitar autenticação, pagamentos ou recursos privados em produção antes de concluir os gates de integração e segurança.**