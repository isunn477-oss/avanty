# AVANTY — checklist de implementação, integração e prontidão

**Verificação:** 22/12/2026 (horário de Brasília)  
**Branch:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**HEAD atual da branch (documentação):** `0d43753595ebff5f656596fe7a7607330fe7db2a`  
**Merge commit da árvore de código:** `d08531b0551286bcc9124998ce1b2c64430623d3`  
**Main incorporada:** `0c83ed78a353074bf26e110d557508b7b192f141`  
**PR:** [#55 — plataforma AVANTY](https://github.com/isunn477-oss/avanty/pull/55)

> Este checklist separa implementação no repositório, validação automatizada, homologação externa e publicação. Um build verde não comprova integração real com serviços sem credenciais.

## Veredito

A fundação técnica e os módulos das fases 0–5B estão implementados em código. A branch foi sincronizada com a `main` atual por um merge commit; o GitHub confirma `behind_by=0` e a PR continua `mergeable`. O CI #199 validou o merge ref com 92 testes e build completo. O antigo recurso Caderno foi removido do Laboratório, seus controles legados são bloqueados por guardas de build e o rótulo editorial “CADERNO DE AUTORES” é substituído por “AUTORES EM PERSPECTIVA”.

As fases 6–9 não estão completas. A consulta autenticada ao Vercel continua retornando zero variáveis de ambiente e zero variáveis ocultas de produção. Portanto, a plataforma ainda não está homologada para operação integral.

## Checklist por fase

| Fase | Escopo | Estado verificado |
|---|---|---|
| 0 | Arquitetura e diagnóstico | Concluída e documentada |
| 1 | TypeScript strict, API base, validação, CI e build | Concluída; CI #199 aprovado |
| 2 | PostgreSQL, Drizzle, migrations, repositórios e RBAC/RLS | Código concluído; **cinco migrations SQL**; testes PGlite aprovados; Supabase externo pendente |
| 3 | Contas, sessão server-side, OAuth e MFA | Handlers implementados e testados com provedor simulado; credenciais e homologação reais pendentes; passkeys não implementadas |
| 4 | CMS e governança editorial | Código implementado: rascunho, revisão, publicação, arquivamento, versões, RBAC/RLS e UI editorial; banco real pendente |
| 5A | Perfil e busca | Implementados e cobertos por testes automatizados |
| 5B | Notificações e Storage privado | Implementados e testados; Supabase real, e-mail transacional e push pendentes |
| 6 | Comércio, pagamentos, pedidos, estoque e webhooks | Não implementada |
| 7 | Administração integral e auditoria | Parcial: RBAC e CMS editorial existem; gestão operacional de usuários/pedidos e trilha de auditoria completa pendentes |
| 8 | IA, filas duráveis, PWA, i18n e LGPD integral | Não implementada de forma integral |
| 9 | Segurança operacional, performance e lançamento | Parcial: CSP/headers/Origin/CSRF e testes de código existentes; pentest, WAF/rate limit distribuído, WCAG 2.2 AA, Lighthouse, carga e backup/restore pendentes |

## Evidências atuais

- `package-lock.json` npm v3 está versionado; GitHub Actions e Vercel usam `npm ci`.
- GitHub Actions com `contents: read`, `persist-credentials: false` e sem auto-commit do bot.
- Checkout padrão do workflow usa `refs/pull/55/merge`; a execução valida a árvore integrada, não apenas a branch isolada.
- **GitHub Actions #199: SUCCESS**, job `Types, lint, tests and site build`, merge ref `ce391a4f6dcf6280b00dfdf7e5db88a42b0af29b`; integrou a branch sincronizada com a `main`.
- **GitHub Actions #200: SUCCESS** no HEAD documental `0d437`; 18 arquivos / 92 testes, `AVANTY_BUILD_OK` e auditoria HTML novamente aprovados.
- **18 arquivos / 92 testes aprovados**; OpenAPI 20 paths / 26 operações / 14 rotas de autenticação; Prettier, ESLint, TypeScript e build completo aprovados.
- Build: `AVANTY_BUILD_OK`; 27 páginas; 18 rotas canônicas; 71 imagens; zero IDs HTML duplicados.
- Laboratório: `AVANTY_RESEARCH_DESK_TABS=8`, `AVANTY_LAB_BUILD_INTEGRITY=OK tabs=8 panels=8`.
- Remoção Caderno: `AVANTY_CADERNO_VISIBLE_LABEL_AUDIT=OK replaced=1`; o rótulo CADERNO DE AUTORES foi substituído no build por AUTORES EM PERSPECTIVA. Guardas negativas bloqueiam os antigos controles, CSS e rotinas.
- A expressão “Cadernos do cárcere” permanece somente como título bibliográfico da obra de Antonio Gramsci, não como ferramenta ou opção do site.
- Comparação Git atual: merge base é o HEAD da `main` `0c83ed7`; `behind_by=0`. A branch contém a `main` atual.
- PR #55: aberta, não mesclada, `mergeable=true`; sem reviews ou review threads registrados.
- Produção da `main`: `READY` em https://avanty-chi.vercel.app. Nenhuma publicação em produção foi feita nesta execução.
- Preview da árvore de código sincronizada: deployment `dpl_8uXMYyL3STabhM2ywbFsMx864R1a`, commit `d08531b`, **READY** em https://avanty-4wx1cprxk-synesis4.vercel.app. O commit posterior `0d437` altera apenas documentação; sua própria prévia estava em `QUEUED` na última consulta.

## Pendências externas e módulos ausentes

A consulta ao projeto Vercel retornou **zero variáveis de ambiente e zero variáveis ocultas de produção**.

1. Provisionar Supabase e cadastrar URL, chave pública, segredo de sessão e conexões PostgreSQL nos ambientes adequados.
2. Aplicar as cinco migrations no Supabase e executar `db:status`; testar rollback, RLS e isolamento entre contas reais.
3. Configurar Supabase Auth, templates, SMTP/Resend, SPF/DKIM/DMARC, callbacks OAuth, MFA e allowlist de redirect.
4. Homologar Storage real com upload binário, MIME/conteúdo, tamanho, CORS, URLs assinadas e isolamento entre usuários.
5. Implementar catálogo comercial, variantes, carrinho, checkout, pedidos, estoque, cupons/frete, Mercado Pago, webhooks idempotentes, reembolsos e reconciliação.
6. Implementar administração operacional de usuários/pedidos e trilha de auditoria integral.
7. Implementar e operar e-mail transacional, push, filas/retries/dead-letter e observabilidade.
8. Implementar AI Gateway, PWA, i18n e governança LGPD integral (consentimento, exportação, exclusão, retenção e solicitações do titular).
9. Configurar rate limiting distribuído, WAF, backups, restauração, RPO/RTO e alertas.
10. Realizar pentest, E2E real em navegador, carga, WCAG 2.2 AA, Lighthouse/Web Vitals e inspeção visual manual.
11. Aprovar a PR e executar o merge deliberadamente; depois realizar publicação controlada e smoke tests. Esses passos permanecem separados da validação automatizada.

## Estado dos itens

- [x] Base TypeScript/Zod/API/OpenAPI.
- [x] Lockfile v3 e instalação reproduzível com `npm ci`.
- [x] Workflow de CI endurecido e checkout do merge ref.
- [x] Cinco migrations SQL, Drizzle, runner com checksum e testes PGlite.
- [x] Código de autenticação, sessão server-side, OAuth/MFA handlers.
- [x] CMS, RBAC/RLS, perfil e busca full-text em código.
- [x] Notificações internas e Storage privado em código.
- [x] Build estrutural das 27 páginas e auditoria HTML básica.
- [x] Branch sincronizada com a `main`; zero commits atrás.
- [x] CI #199 aprovou a árvore integrada com 92/92 testes.
- [x] Remoção do Caderno e dos controles antigos; oito abas do Laboratório verificadas.
- [x] Rótulo “CADERNO DE AUTORES” removido do HTML gerado.
- [x] Preview do código sincronizado `d08531b` em `READY`; o commit documental posterior não alterou código.
- [ ] Inspeção visual manual do Preview e testes E2E em navegador.
- [ ] Provisionar Supabase e homologar migrations/RLS em banco real.
- [ ] Homologar Auth/OAuth/MFA/SMTP/Storage com provedores reais.
- [ ] Comércio, pagamentos, operação administrativa e auditoria integral.
- [ ] IA, filas, PWA, i18n e LGPD integral.
- [ ] Pentest, WAF/rate limit distribuído, backups/restore, observabilidade, carga, WCAG e Web Vitals.
- [ ] Aprovação/merge da PR e publicação controlada.

**Conclusão:** a base técnica 0–5B está implementada e testada em ambiente automatizado/simulado; a branch está sincronizada e a integração com a `main` passou no CI. O antigo Caderno foi retirado do Laboratório e o rótulo visível de Caderno de Autores foi corrigido. As fases 6–9 e as integrações reais continuam pendentes. A produção atual segue intacta e `READY`; a PR #55 permanece aberta.