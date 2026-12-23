# AVANTY — checklist de implementação, integração e prontidão

**Verificado:** 22/12/2026 (horário de Brasília)  
**Branch:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**HEAD da auditoria:** `10df81c07e76e3a3597f04d72cc9a32e9c8785a4`  
**PR:** [#55 — plataforma AVANTY](https://github.com/isunn477-oss/avanty/pull/55)  
**Main verificada:** `0c83ed78a353074bf26e110d557508b7b192f141`

> Este checklist distingue implementação no repositório, validação automatizada, homologação externa e publicação. Um build verde não comprova integração real com serviços sem credenciais.

## Resultado executivo

A fundação técnica e os módulos centrais das fases 0–5B estão implementados no branch e passam pelos testes automatizados existentes. As fases comerciais e operacionais 6–9 permanecem ausentes ou parciais. A branch está 25 commits atrás da `main`, mas o GitHub atualmente informa que a PR pode ser mesclada. O CI foi ajustado para testar o merge ref da PR e validar a árvore combinada.

## Checklist por fase

| Fase | Escopo | Estado verificado |
|---|---|---|
| 0 | Arquitetura e diagnóstico | Implementada e documentada |
| 1 | TypeScript strict, API base, validação, CI e build | Concluída; CI #195: 18 arquivos / 92 testes aprovados |
| 2 | PostgreSQL, Drizzle, migrations, repositórios e RBAC/RLS | Código concluído; **cinco migrations SQL**; testes PGlite aprovados; Supabase externo pendente |
| 3 | Contas, sessão server-side, OAuth e MFA | Handlers implementados e testados com provedor simulado; credenciais e homologação reais pendentes; passkeys não implementadas |
| 4 | CMS e governança editorial | Implementada no código: rascunho, revisão, publicação, arquivo, versões, permissões e UI editorial; banco real pendente |
| 5A | Perfil e busca | Implementada no código e coberta por testes |
| 5B | Notificações e Storage privado | Implementados no código e cobertos por testes; Supabase real e e-mail transacional/push pendentes |
| 6 | Comércio, pagamentos, pedidos, estoque e webhooks | Não implementada |
| 7 | Administração integral e auditoria | Parcial: RBAC e CMS editorial existem; gestão operacional completa e trilha de auditoria pendentes |
| 8 | IA, filas duráveis, PWA, i18n e LGPD integral | Não implementada de forma integral |
| 9 | Segurança operacional, performance e lançamento | Parcial: hardening e testes de código existentes; pentest, WAF/rate limit distribuído, WCAG 2.2 AA, Lighthouse, carga, backup/restore pendentes |

## Evidências técnicas verificadas

- `package-lock.json` npm lockfile v3 está versionado; `npm ci --no-audit --no-fund` passou em CI e no build Vercel.
- O GitHub Actions foi endurecido: `contents: read`, `persist-credentials: false`, sem auto-commit do bot.
- **Correção de CI:** o workflow agora usa o checkout padrão do evento. Em `pull_request`, isso testa o merge ref GitHub (branch + base `main`), não somente a branch isolada.
- CI #195 no commit `10df81c`: 18 arquivos de teste, 92 testes aprovados; OpenAPI, Prettier, ESLint, TypeScript e build integral aprovados.
- OpenAPI: 20 paths, 26 operações, 14 rotas de autenticação.
- Build: `AVANTY_BUILD_OK`; 27 páginas; 18 rotas canônicas; 71 imagens; zero IDs HTML duplicados; controles nomeados e referências ARIA aprovados.
- Vercel Preview do commit `10df81c`: `READY` em https://avanty-g8xs0778a-synesis4.vercel.app.
- Produção atual da `main`: `READY` em https://avanty-chi.vercel.app, commit `0c83ed7`. Esta execução não publicou nem modificou produção.
- Revisão da PR #55: aberta, não mesclada; sem review threads ou reviews registrados; `mergeable=true` na última consulta.

## Verificação específica da remoção do Caderno

- Na `main` atual, os oito separadores e painéis do Research Desk estão na ordem definida: comparar, pergunta, referência, foco, briefing, hipótese, perfil de país e relatório.
- `build.sh` mantém verificações negativas para impedir que rotinas, CSS e controles antigos de Caderno/coleções reapareçam no bundle do Laboratório.
- A rotina antiga `initFormationNotebook` é removida do bundle legado durante o build; os marcadores `formation-notebook` também são bloqueados pela auditoria.
- Na experiência de pensadores, “Cadernos do cárcere” aparece apenas como título bibliográfico da obra de Antonio Gramsci, não como ferramenta ou opção do site.
- A PR #55 não altera `build.sh`, `experiences/research-desk.js` nem `experiences/av-experiences.js`; o merge de três vias deve preservar as alterações correspondentes que já estão na `main`. O CI atualizado deve confirmar o resultado combinado.

## Bloqueadores externos e módulos ainda não entregues

A consulta autenticada ao projeto Vercel retornou **zero variáveis de ambiente e zero variáveis ocultas de produção**. Consequentemente, não há evidência de integração externa operacional.

1. Provisionar Supabase de desenvolvimento/preview/produção; configurar URL, chave pública, segredo de sessão e conexões PostgreSQL.
2. Aplicar as cinco migrations existentes no Supabase e executar `db:status`; testar RLS, rollback e isolamento com contas reais distintas.
3. Configurar Supabase Auth, templates de e-mail, SMTP/Resend, SPF/DKIM/DMARC, callbacks OAuth Google/GitHub, MFA e redirect allowlist; validar recuperação, renovação e revogação.
4. Homologar Storage externo com arquivos reais: MIME/conteúdo, tamanho, upload, URLs assinadas, CORS e isolamento por usuário.
5. Implementar comércio: produtos/variantes, carrinho, checkout, pedidos, inventário, cupons/frete, integração Mercado Pago, webhooks idempotentes, reembolsos e reconciliação.
6. Implementar administração de usuários/pedidos e trilha de auditoria integral.
7. Implementar e operar e-mail transacional, push, filas/retries/dead-letter e observabilidade.
8. Implementar AI Gateway, PWA, i18n e governança LGPD integral (consentimento, exportação, exclusão, retenção e solicitações do titular).
9. Configurar rate limiting distribuído, WAF, backups e testes de restauração; definir RPO/RTO e alertas.
10. Fazer pentest, E2E real em navegador, teste de carga, WCAG 2.2 AA, Lighthouse/Web Vitals e inspeção visual manual.
11. Revisar o resultado combinado com a `main` e o CI do merge ref; somente depois aprovar e mesclar a PR. Publicação de produção e smoke tests precisam ser uma etapa deliberada separada.

## Estado dos itens

- [x] Base TypeScript/Zod/API/OpenAPI.
- [x] CI read-only e instalação reproduzível com `npm ci`.
- [x] Cinco migrations SQL, Drizzle, runner com checksum e testes PGlite.
- [x] Código de autenticação e sessão server-side, OAuth/MFA handlers.
- [x] CMS e RBAC/RLS em código.
- [x] Perfil e busca full-text.
- [x] Notificações internas e Storage privado em código.
- [x] Build estrutural das 27 páginas e teste automatizado de acessibilidade HTML básica.
- [x] Remoção e guardas contra retorno do antigo Caderno verificadas na `main`.
- [ ] CI do merge ref após o ajuste de checkout do workflow.
- [ ] Sincronização/revisão final da PR contra a `main` (25 commits posteriores).
- [ ] Provisionar/configurar Supabase e homologar as migrations em banco real.
- [ ] Homologar Auth/OAuth/MFA/SMTP/Storage com provedores reais.
- [ ] Comércio, pagamentos, operação administrativa e auditoria integral.
- [ ] IA, filas, PWA, i18n e LGPD integral.
- [ ] Pentest, WAF/rate limit distribuído, backups/restore, observabilidade, E2E, carga, WCAG e Web Vitals.
- [ ] Aprovação e merge deliberado; publicação controlada e smoke tests.

**Conclusão:** as fases 0–5B estão implementadas em código, mas não homologadas em provedores reais. As fases 6–9 não estão completas. A plataforma não está 100% concluída nem pronta para lançamento integral. O site de produção atual continua `READY`; a PR permanece aberta e não mesclada.