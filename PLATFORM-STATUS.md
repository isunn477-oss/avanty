# AVANTY — Status técnico e plano de fechamento

**Atualizado em:** 22/12/2026  
**Branch auditada:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**Commit auditado:** `f66b1b649daeb804a091e0f166b8c19a4a19849c`  
**Pull request:** [#55 — Build AVANTY platform](https://github.com/isunn477-oss/avanty/pull/55)  
**Último preview Vercel READY observado:** [abrir versão de validação](https://avanty-6u5b9dw6c-synesis4.vercel.app) — commit `bf94d7c4102a942a488d3a987cf375deda45a34e`. O HEAD atual `065ad7d` ainda não tem preview Vercel READY associado; portanto, não há validação visual remota deste HEAD.

> Este documento registra evidências observadas. Não transforma implementação local em integração de produção e não autoriza merge ou publicação.

## 1. Evidências confirmadas

| Verificação | Resultado observado |
|---|---|
| GitHub Actions | Workflow `AVANTY Quality Gate` #165 concluído com sucesso no HEAD `065ad7d` |
| Job de qualidade | `Types, lint, tests and site build` concluído com sucesso no commit `cac8ac4` |
| Etapa de validação | `npm run build` concluída com sucesso |
| Vercel Preview | Deployment anterior `dpl_E1dXL77qTKGj2AjSRmS2AYo9j38Y` em estado `READY`; não corresponde ao HEAD atual |
| Commit do preview | `bf94d7c4102a942a488d3a987cf375deda45a34e` (não é o HEAD atual) |
| Build da Vercel | `npm run build` |
| Diretório publicado | `public/` |
| Build npm | `npm run verify && npm run build:site` |
| CI | Executa `npm run build`; inclui verificação de contrato OpenAPI |

A configuração atual não usa `scripts/vercel-build.sh`. O build da Vercel e o GitHub Actions utilizam `npm run build`. O commit que removeu o wrapper duplicado está validado no histórico. O último preview aprovado ainda aponta para um SHA anterior ao HEAD atual; tentativas subsequentes foram limitadas por `build-rate-limit` da Vercel.

O contrato OpenAPI 3.1 está em `openapi.json` e cobre 20 caminhos/26 operações, incluindo as 14 rotas de autenticação, `GET/PATCH /api/v1/notifications` e `GET/POST /api/v1/uploads`. `scripts/verify-openapi.mjs` compara o contrato com o roteador e a lista de rotas/métodos implementados; `npm run openapi:check` faz parte do gate `npm run verify`. O CI #165 confirmou `AVANTY_OPENAPI=OK paths=20 operations=26 authRoutes=14`. A execução local completa em Node 26 reportou 36 arquivos de teste aprovados e 90 testes aprovados, sem falhas.

A rota `GET /api/v1/health` agora só informa `readiness: ready` depois de um `SELECT 1` bem-sucedido no PostgreSQL. Se o banco estiver configurado, mas inacessível, o endpoint preserva liveness HTTP 200, informa `readiness: limited`, marca `capabilities.database=false` e retorna `serviceIssues: database_unavailable`. Os testes do handler simulam as respostas do probe; ainda falta validar a conectividade com um Supabase/PostgreSQL externo real.

O `.gitignore` foi adicionado para excluir dependências locais, arquivos de ambiente, diretório de build e artefatos gerados. **Ainda não existe lockfile versionado**; as instalações no CI usam `npm install`, portanto a resolução transitiva não está totalmente congelada. A geração de um lockfile reprodutível continua recomendada.

## 2. Estado funcional por fase

| Fase | Estado técnico | Pendência decisiva |
|---|---|---|
| 0 — Arquitetura | Documentada | Consolidar documentação e manter status sincronizado |
| 1 — Fundação | Implementada e validada no CI | Melhorar reprodutibilidade das dependências |
| 2 — PostgreSQL/RBAC | Schema, migrations e testes PGlite implementados | Provisionar Supabase real, aplicar migrations e testar RLS com contas reais |
| 3 — Autenticação | Handlers e testes implementados | Configurar Supabase Auth, segredo de sessão, SMTP e provedores reais |
| 4 — CMS editorial | Implementado e testado | Aplicar migration no banco real e validar fluxo com perfis reais |
| 5A — Perfil e busca | Implementados no código | Validar integração real, interface e isolamento em Supabase |
| 5B — Arquivos/notificações | Parcial: notificações internas + bucket privado e APIs de URLs assinadas implementados e testados | Aplicar migration no Supabase real; validar upload binário, MIME real, download, e-mail transacional e push |
| 6 — Comércio/pagamentos | Pendente | Modelo comercial, Mercado Pago, webhooks e testes sandbox |
| 7 — Administração/auditoria | Parcial | Administração operacional, trilha de auditoria e permissões |
| 8 — IA/filas/PWA/i18n/LGPD | Pendente/parcial | Definir escopo, implementar e validar cada recurso |
| 9 — QA e lançamento | Não concluída | Segurança externa, acessibilidade, performance, carga, backup/restore e E2E |

## 3. Bloqueadores reais para produção

1. **Supabase:** projeto externo ainda não provisionado e conectado.
2. **Migrations:** precisam ser aplicadas em banco real, com plano de rollback e verificação de estado.
3. **RLS:** testes PGlite não substituem testes negativos com contas reais e organizações distintas.
4. **Autenticação:** fluxos testados com provedor simulado; produção não deve habilitar login antes da configuração externa.
5. **E-mail/OAuth/MFA:** SMTP, domínio, provedores, callbacks e políticas precisam ser configurados e testados.
6. **Rate limiting/WAF:** proteção distribuída e testes de abuso ainda pendentes.
7. **Observabilidade:** monitoramento, alertas, logs operacionais e resposta a incidentes precisam ser configurados.
8. **Backups:** retenção, RPO/RTO e restauração precisam de evidência.
9. **Qualidade de produto:** testes de navegador/E2E, WCAG 2.2 AA, Web Vitals e carga ainda não foram comprovados em produção.
10. **Comércio e demais fases:** não declarar disponíveis antes de implementação e validação próprias.

## 4. Próxima sequência obrigatória

### Gate A — Fechar o código da branch
- [x] Remover o wrapper duplicado de build da Vercel.
- [x] Usar um único comando de build em Vercel e CI.
- [x] Obter CI verde no commit auditado.
- [x] Obter preview Vercel em `READY`.
- [ ] Revisar visual e funcionalmente as rotas alteradas no preview.
- [ ] Revisar o diff completo e os comentários do PR.
- [ ] Corrigir divergências de documentação.
- [x] Confirmar que o HEAD do PR corresponde ao commit auditado.
- [x] Versionar contrato OpenAPI 3.1 e validar rotas/métodos no CI.
- [x] Adicionar `.gitignore` para segredos locais, dependências e artefatos de build.
- [x] Corrigir readiness para exigir uma consulta real ao PostgreSQL e adicionar testes para banco ausente, disponível e indisponível.

### Gate B — Integração real
- [ ] Provisionar Supabase e ambientes.
- [ ] Configurar variáveis e segredos no ambiente correto.
- [ ] Aplicar migrations em homologação.
- [ ] Executar testes de RLS com usuários distintos.
- [ ] Configurar e-mail, OAuth e MFA.
- [ ] Validar cadastro, login, recuperação, logout e revogação.
- [ ] Validar CMS, perfil, busca e notificações com dados reais.

### Gate C — Preparação para produção
- [ ] Configurar backups e testar restauração.
- [ ] Configurar monitoramento e alertas.
- [ ] Executar auditoria de segurança.
- [ ] Executar testes E2E em desktop e mobile.
- [ ] Medir WCAG e Core Web Vitals.
- [ ] Testar carga e recuperação de falhas.
- [ ] Revisar domínio, DNS, HTTPS e políticas de segurança.
- [ ] Aprovar plano de rollback.

### Gate D — Publicação
- [ ] Revisão final do PR.
- [ ] Aprovação explícita do merge.
- [ ] Deploy de produção concluído.
- [ ] Smoke tests de rotas públicas, API e autenticação.
- [ ] Monitoramento pós-publicação.
- [ ] Registrar SHA e deployment de produção aprovados.

## 5. Política de status

- **Implementado:** código presente.
- **Testado:** testes automatizados aprovados.
- **Preview READY:** artefato publicado para validação.
- **Integrado:** serviço externo real conectado.
- **Produção validada:** fluxo real testado no ambiente de produção.

A AVANTY não está integralmente concluída nem liberada para lançamento. O CI #165 do commit de código `065ad7d` está aprovado; o HEAD documental atual `f66b1b6` contém apenas a atualização deste relatório. A validação local completa em Node 26 passou com 36 arquivos/90 testes, além de OpenAPI (20 caminhos/26 operações), Prettier, ESLint, TypeScript e build completo. A Fase 5B avançou com notificações internas e Storage privado: migration PostgreSQL para bucket não público com limite de 5 MiB e allowlist JPEG/PNG/WebP, RLS por UUID de usuário, API de intenção de upload e URL assinada de download, contrato OpenAPI e testes de fronteira. A suíte de notificações tem cinco testes de migration/RLS; Storage tem três testes PGlite de isolamento e cinco testes de API simulada. O build completo e o CI remoto #165 passaram. O preview Vercel READY mais recente continua no commit anterior `bf94d7c`; o HEAD `cac8ac4` ainda precisa de preview READY e inspeção visual. Supabase real, migrations aplicadas em homologação, testes com contas reais, Storage, e-mail e os gates finais continuam pendentes.
