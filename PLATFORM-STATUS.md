# AVANTY — auditoria de entrega e prontidão

**Atualizado:** 22/12/2026  
**Branch:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**Pull request:** [#55 — plataforma AVANTY](https://github.com/isunn477-oss/avanty/pull/55)

> Este relatório separa implementação em código, teste local, CI, preview e integração real. Nenhuma dessas etapas é usada como substituta de outra.

## Resultado executivo

A arquitetura incremental e a base da plataforma estão no repositório. O build local completo foi executado com Node 26 no snapshot de código `62b7aba`: **36 arquivos de teste, 92 testes aprovados e zero falhas**, além de OpenAPI, Prettier, ESLint, TypeScript e build estático.

O GitHub Actions #179 para o HEAD sincronizado `9fa3c13` estava **pendente** na última consulta. A última versão Vercel em estado `READY` continua sendo o preview antigo do commit `bf94d7c`; o HEAD atual não possui preview visual aprovado. A Vercel reportou `build-rate-limit` nos deployments posteriores.

**A AVANTY ainda não está pronta para produção.** O projeto Supabase não foi provisionado/conectado, as migrations não foram aplicadas a uma base real e faltam configurações externas e gates de lançamento.

## Auditoria da lista original

| Bloco | Situação | Evidência / falta |
|---|---|---|
| 1. Arquitetura | Implementada em código e documentação | Stack existente preservada: HTML/CSS/JS estático, TypeScript strict, Vercel Functions, PostgreSQL/Drizzle e migrations. Rotas e domínios documentados. |
| 2. Performance | Não comprovada | Não há medição Lighthouse mobile, LCP/INP/CLS p75, orçamento de bundle ou teste de carga que comprove as metas. |
| 3. Interface | Parcial | Site existente preservado; perfil, notificações e upload de avatar integrados à página de conta. WCAG 2.2 AA, navegação completa por teclado, temas e estados de todas as rotas ainda precisam de auditoria sistemática. |
| 4. SEO | Parcial / não auditado integralmente | O site estático mantém metadados existentes; sitemap, hreflang, JSON-LD, canonical e redirects precisam de validação completa por rota. |
| 5. Backend e dados | Base implementada | APIs tipadas, Zod, Problem Details, OpenAPI 3.1 (20 caminhos/26 operações), Drizzle, migrations, transações, paginação e RLS em código. Filas duráveis, retry operacional, webhooks idempotentes e testes em banco real pendentes. |
| 6. Contas | Parcial | Cadastro/login, sessão cifrada, renovação, recuperação, OAuth e MFA têm handlers; provedor foi simulado nos testes. Supabase Auth real, SMTP e WebAuthn/passkeys não validados/implementados. |
| 7. Módulos | Parcial | CMS, perfil, busca, notificações e Storage privado em código. Administração/auditoria estão parciais; catálogo comercial, estoque, carrinho, frete, cupons, pedidos, reembolsos, Pix/cartão/assinaturas não implementados. |
| 8. Segurança | Parcial | Cookies HttpOnly/cifrados, RLS, CSP, HSTS, validação e proteção same-origin implementados em código. WAF, DDoS, rate limiting distribuído, auditoria externa e pentest pendentes. |
| 9. LGPD | Pendente/parcial | Minimização e base técnica existem; consentimento, exportação, exclusão, retenção e trilhas de privacidade ainda não estão fechados como fluxo testado. |
| 10. Testes | Testes automatizados locais aprovados | 36 arquivos/92 testes passaram no snapshot indicado. E2E em navegadores, WCAG automatizada/manual, segurança externa e carga não foram executados. |
| 11. Infraestrutura | Parcial | GitHub Actions e build estático aprovados localmente; Supabase, ambientes e segredos, backups/restauração, monitoramento, alertas, RPO/RTO, incidentes e rollback ainda pendentes. |

## Módulos já implementados no branch

### Fundação, banco e identidade
- TypeScript strict, Zod, Vercel Functions, erros padronizados, lint, Prettier, Vitest e CI.
- Drizzle, schema PostgreSQL, migrations versionadas, RBAC e RLS.
- Runner de migrations com checksum, transação e advisory lock.
- Handlers de cadastro, login, sessão, renovação, confirmação, recuperação, senha, logout, OAuth e MFA.
- Cookie de sessão cifrado e protegido; nenhum token de sessão é gravado no Web Storage do navegador.

### Produto editorial e conta
- CMS com rascunho, revisão, publicação, arquivamento e histórico de versões.
- Perfil em `/conta/perfil/`, busca full-text em conteúdo publicado e notificações internas com eventos de revisão/publicação.
- Notificações paginadas, contador de não lidas e marcação de leitura com RLS e destinatário imutável.
- Storage privado `avanty-private`, limite de 5 MiB, allowlist JPEG/PNG/WebP e políticas RLS por pasta UUID.
- API de intenção de upload e URLs assinadas temporárias de download.
- Upload de avatar conectado à interface de perfil: assinatura básica do arquivo no cliente, URL de upload assinada, referência privada persistida e link temporário resolvido quando a página carrega. A remoção também está ligada à interface.

**Limite do Storage:** o fluxo foi testado com mocks/PGlite, não com um projeto Supabase real. A assinatura de arquivo no cliente não substitui inspeção de conteúdo no servidor. Upload binário, download, CORS e validação MIME efetiva precisam de teste em homologação.

## Evidências de qualidade

| Verificação | Resultado |
|---|---|
| OpenAPI | `AVANTY_OPENAPI=OK paths=20 operations=26 authRoutes=14` |
| Prettier | Aprovado no build local |
| ESLint | Aprovado no build local |
| TypeScript | Aprovado no build local |
| Testes | 36 arquivos / 92 testes aprovados / 0 falhas |
| Build estático | Aprovado no build local |
| GitHub Actions #179 | Pendente na última consulta para o HEAD `9fa3c13` |
| Vercel Preview | Último `READY` observado em `bf94d7c`, anterior ao HEAD |
| Produção | Não alterada por esta PR |

A execução local completa foi feita no snapshot `62b7aba`; depois, arquivos TypeScript foram sincronizados com formatação Prettier em commits subsequentes. O CI #179 deve ser considerado a validação remota decisiva desse HEAD. Não declarar o CI atual como verde antes da conclusão do run.

**Lockfile:** ainda não há `package-lock.json` versionado. O CI usa `npm install`; a resolução transitiva não está totalmente congelada.

## Bloqueadores externos — configuração necessária

1. **Supabase:** criar projeto(s) separados para homologação e produção; registrar URL, publishable/anon key e segredo de cookie na Vercel.
2. **PostgreSQL:** configurar `DATABASE_URL` e `DATABASE_MIGRATION_URL`; aplicar as cinco migrations no projeto de homologação e conferir estado/rollback.
3. **RLS:** testar com duas ou mais contas reais, inclusive acesso cruzado negado a perfil, notificações e objetos.
4. **Auth/e-mail:** configurar templates, SMTP/domínio, SPF, DKIM, DMARC, callback OAuth e política MFA; testar cadastro, recuperação, revogação e logout.
5. **Storage:** verificar bucket privado, CORS, upload real, download assinado, limite de tamanho, MIME real e leitura negada entre contas.
6. **Vercel:** resolver o limite de builds `build-rate-limit` ou executar novo preview aprovado; validar visualmente as rotas alteradas.
7. **Operação:** configurar logs, alertas, uptime, erros, Web Vitals, backups e restauração comprovada; definir RPO/RTO e resposta a incidentes.
8. **Lançamento:** rodar testes E2E, acessibilidade, segurança e carga; conferir DNS, HTTPS, CSP e rollback.

## Fases ainda não entregues

- **Comércio/pagamentos:** catálogo comercial, estoque, carrinho, cupom, frete, pedido, reembolso, Pix, cartão e assinatura com provedor sandbox.
- **Administração:** painel operacional completo, gestão de usuários e trilha de auditoria ponta a ponta.
- **E-mail/push e filas:** outbox, worker, retry, dead-letter, SPF/DKIM/DMARC e push.
- **IA:** limites de custo, isolamento de contexto, defesa contra prompt injection, fallback e monitoramento.
- **PWA/i18n/LGPD:** instalação offline, estratégias de cache, idiomas/moedas e fluxos de consentimento/exportação/exclusão.
- **Qualidade final:** Lighthouse mobile ≥90 nas quatro categorias, LCP/INP/CLS p75, WCAG 2.2 AA, testes E2E/segurança/carga e restore testado.

## Portões de liberação

- [x] Arquitetura incremental e mapa de rotas documentados.
- [x] Fundação, CMS, perfil, busca, notificações e base de Storage implementados em código.
- [x] Build local completo e 92 testes aprovados no snapshot auditado.
- [ ] CI #179 concluído com sucesso no HEAD sincronizado.
- [ ] Preview Vercel do HEAD atual em `READY` e inspeção visual.
- [ ] Supabase real configurado, migrations aplicadas e RLS testada com contas reais.
- [ ] Serviços externos, backups, observabilidade e segurança operacional configurados.
- [ ] Lighthouse, WCAG, E2E, carga e restauração aprovados.
- [ ] Revisão final e merge da PR.
- [ ] Deploy e smoke tests de produção.

**Conclusão:** a fundação técnica e os módulos editoriais/conta avançaram substancialmente, mas não é tecnicamente honesto declarar concluída a plataforma inteira ou liberar produção enquanto os portões acima estiverem abertos.
