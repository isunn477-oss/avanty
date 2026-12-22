# AVANTY — auditoria de entrega e prontidão

**Atualizado:** 22/12/2026  
**Branch:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**HEAD auditado:** `1181ed7a4b73d78932c41ea7ea345d969e339cfb`  
**Pull request:** [#55 — plataforma AVANTY](https://github.com/isunn477-oss/avanty/pull/55)

> Implementação em código, teste local, CI, Preview e integração de produção são etapas diferentes. Este relatório não confunde uma com outra.

## Resultado executivo

A AVANTY preserva o projeto e sua stack existentes. Na sessão isolada de validação, o runtime **Node 26.15.1** executou `npm ci` e `npm run build` com **exit code 0** e confirmou **36 arquivos de teste, 92 testes aprovados, zero falhas e zero pendências**. Após a atualização para ESLint 10 e a mudança do Vitest para configuração ESM `.mts`, o **GitHub Actions #184 passou no commit `a6c37c5`**: 18 arquivos de teste, **92 testes aprovados**, OpenAPI, Prettier, lint, tipagem e build integral aprovados. Os marcadores de build da Academy, Laboratório, CMS e perfil também passaram.

O workflow #183 havia falhado inicialmente por uma regra mais rigorosa do ESLint 10 sobre uma atribuição redundante no logout. Essa condição foi corrigida e #184 aprovou o código corrigido. O run #184 valida o HEAD atual do branch.

O Preview Vercel do commit `008b1ac` está **`READY`**, mas antecede o HEAD atual. O deployment do HEAD `1181ed7` está **`QUEUED`**. A Vercel informou no PR que o workspace excedeu o limite de **100 deployments no dia**, com janela de liberação de aproximadamente 24 horas. O HEAD atual ainda não foi visualmente homologado; nenhuma alteração foi promovida à produção.

**Conclusão:** a base e os módulos editoriais/conta estão substancialmente implementados e o CI atual está verde. A plataforma completa ainda não está pronta para produção.

## Auditoria dos 11 requisitos

| Requisito | Situação atual | O que falta |
|---|---|---|
| 1. Arquitetura | Implementada em código e documentação | Validação integrada em ambientes reais |
| 2. Performance | Não comprovada | Lighthouse mobile, LCP/INP/CLS p75, bundle budget e carga |
| 3. Interface | Parcial | Auditoria WCAG 2.2 AA, teclado, contraste, temas e estados em todas as rotas |
| 4. SEO | Parcial | Auditar sitemap, hreflang, JSON-LD, canonical, redirects e 404 por rota |
| 5. Backend/dados | Base implementada | Filas duráveis, retries operacionais, webhooks idempotentes e banco real |
| 6. Contas | Parcial | Supabase Auth real, SMTP, OAuth/MFA reais e WebAuthn/passkeys |
| 7. Módulos | Parcial | E-commerce, pagamentos, admin/auditoria completos, e-mail/push |
| 8. Segurança | Parcial | Rate limit distribuído, WAF, anti-DDoS, pentest e auditoria externa |
| 9. LGPD | Pendente/parcial | Consentimento, exportação, exclusão e retenção testados |
| 10. Testes | CI #180 aprovado | E2E browser, WCAG manual, carga e segurança externa |
| 11. Infraestrutura | Parcial | Supabase, backups/restore, RPO/RTO, observabilidade, alertas e rollback |

## Módulos implementados no branch

### Fundação, banco e identidade
- TypeScript strict, Zod, Vercel Functions, Problem Details, OpenAPI 3.1, ESLint, Prettier, Vitest e GitHub Actions.
- PostgreSQL/Drizzle, migrations versionadas, RBAC/RLS e runner com checksum, transação e advisory lock.
- Cadastro, login, sessão, renovação, confirmação, recuperação, senha, logout, OAuth e MFA em código.
- Sessão cifrada em cookie HttpOnly; tokens de sessão não são gravados no Web Storage.

### Conteúdo, perfil e busca
- CMS com rascunho, revisão, publicação, arquivamento e histórico de versões.
- Perfil em `/conta/perfil/` e busca full-text em conteúdo publicado.
- Notificações internas com eventos editoriais, paginação, contador de não lidas, marcação de leitura, RLS e destinatário imutável.
- Upload privado de avatar integrado ao perfil; referência do objeto vinculada à conta e URL temporária para visualização/remover.

### Storage
- Bucket `avanty-private` não público, limite de 5 MiB, allowlist JPEG/PNG/WebP e RLS por pasta UUID.
- APIs para intenção de upload e download assinado temporário.
- Cliente valida assinatura básica do arquivo; isso não substitui inspeção de MIME/conteúdo no servidor.

**Limite:** notificações e Storage foram testados com PGlite/mocks. Nenhuma migration foi aplicada a um projeto Supabase real; upload binário, download, CORS e isolamento precisam de homologação real.

## Evidências confirmadas

| Verificação | Resultado |
|---|---|
| GitHub Actions #180 | **Success** no HEAD `e3ba8a8` |
| Arquivos de teste no CI | 18 aprovados; 92 testes aprovados |
| Teste local completo | Node 26.15.1, `npm ci` + `npm run build` com exit 0; 36 arquivos / 92 testes / zero falhas no checkout `ff1c0a8`; CI #184 atual: 18 arquivos / 92 testes |
| OpenAPI | `AVANTY_OPENAPI=OK paths=20 operations=26 authRoutes=14` |
| Prettier | Aprovado |
| ESLint | Aprovado |
| TypeScript | Aprovado |
| Build estático | `AVANTY_BUILD_OK` |
| Academy | `AVANTY_ACADEMY_BUILD_OK` |
| Laboratório | `AVANTY_LAB_BUILD_INTEGRITY=OK` |
| CMS | `AVANTY_CMS_BUILD=OK` |
| Perfil | `AVANTY_PROFILE_BUILD=OK` |
| Vercel | Preview `008b1ac` READY; deployment do HEAD `1181ed7` QUEUED por quota diária (100 deployments) |
| Produção | Não alterada |

**Lockfile:** `package-lock.json` foi gerado somente dentro do sandbox de validação; `npm ci` passou com ele, mas o arquivo **não foi versionado** no branch. Portanto, a instalação reproduzível foi comprovada em sandbox, mas ainda não está garantida para todos os clones. O CI do branch ainda usa `npm install`. A atualização de ESLint 10.17.0, `@eslint/js` 10.0.1 e `typescript-eslint` 8.76.0 está versionada e aprovada pelo CI #184.

## Bloqueadores externos

1. Provisionar Supabase para homologação e produção e configurar URL, anon/publishable key e segredo de sessão na Vercel.
2. Configurar `DATABASE_URL` e `DATABASE_MIGRATION_URL`; aplicar migrations e validar rollback.
3. Testar RLS com contas reais distintas, incluindo negações de acesso cruzado a perfis, notificações e arquivos.
4. Configurar Supabase Auth, SMTP, domínio e SPF/DKIM/DMARC; cadastrar callbacks OAuth e MFA e testar recuperação/revogação.
5. Testar upload binário real, validação MIME/conteúdo, download assinado, CORS e limites de tamanho.
6. Resolver o limite Vercel `build-rate-limit`, gerar Preview do HEAD e fazer inspeção visual/funcional.
7. Configurar logs, alertas, uptime, erros, Web Vitals, backups e restauração real; definir RPO/RTO e plano de incidentes.
8. Executar E2E, acessibilidade, segurança, carga e smoke tests antes de produção.

## Fases ainda não entregues

- **Comércio/pagamentos:** catálogo, estoque, carrinho, cupons, frete, pedidos, reembolsos, Pix/cartão/assinaturas e webhooks.
- **Administração:** gestão operacional completa, gestão de usuários e trilha de auditoria integral.
- **Comunicação:** SMTP/e-mail transacional, push, outbox, worker, retry e dead-letter.
- **IA:** orçamento de custo, prompt-injection defense, isolamento e fallback.
- **PWA/i18n/LGPD:** offline, instalação, localização de datas/moedas, consentimento, exportação, exclusão e retenção.
- **Lançamento:** Lighthouse mobile ≥90, métricas Core Web Vitals p75, WCAG 2.2 AA, pentest, testes de carga e restore testado.

## Gates de liberação

- [x] Arquitetura e mapa de rotas documentados.
- [x] Fundação, CMS, perfil, busca, notificações e Storage implementados em código.
- [x] Build local completo e 92 testes aprovados no snapshot auditado.
- [x] GitHub Actions #180 aprovado no HEAD atual.
- [ ] Versionar `package-lock.json` e migrar CI para `npm ci` (prova local com lockfile transitório passou; CI atual ainda usa `npm install`).
- [ ] Preview Vercel do HEAD atual em `READY` e inspeção visual (deployment em fila por quota diária da Vercel).
- [ ] Supabase real, migrations aplicadas e RLS com contas reais.
- [ ] Serviços externos, backups, observabilidade e segurança operacional configurados.
- [ ] Lighthouse, WCAG, E2E, carga e restauração aprovados.
- [ ] Revisão, aprovação e merge da PR.
- [ ] Deploy de produção e smoke tests.

**Conclusão:** o CI do HEAD está verde, mas AVANTY não está integralmente concluída nem liberada para lançamento. Não promover a branch até fechar os gates externos e de produção.
