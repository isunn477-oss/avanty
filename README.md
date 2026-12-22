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

**Não configure credenciais de produção no portal de acesso legado ainda.** A Fase 3 precisa substituir o armazenamento atual de tokens no navegador por sessão gerida pelo servidor em cookies HttpOnly/Secure/SameSite, com expiração, rotação e revogação testadas. Até lá, o portal não deve ser tratado como autenticação pronta para produção.

Variáveis e modelos de e-mail do Supabase estão documentados em [AUTH-SETUP.md](AUTH-SETUP.md) e [.env.example](.env.example). Nunca inclua uma chave service-role, segredo de pagamento, token de e-mail ou chave privada em código cliente.

## Estado de entrega

- **Fase 0:** arquitetura, rotas, modelo de dados e integrações documentados.
- **Fase 1:** fundação TypeScript/API/qualidade/CI aprovada.
- **Fase 2:** schema Drizzle, migração RBAC e testes PGlite aprovados; integração ao Supabase externo pendente.
- **Fases 3–9:** ainda não implementadas.

Resultados de Lighthouse, WCAG, segurança, carga, RPO/RTO e restauração serão reportados somente após medição. Metas de Web Vitals (LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 em p75) não são declaradas como atingidas sem dados reais.
