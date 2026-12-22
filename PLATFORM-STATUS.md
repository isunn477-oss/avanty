# AVANTY — Status técnico e plano de fechamento

**Atualizado em:** 22/12/2026  
**Branch auditada:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**Commit auditado:** `3f4a6589fb237460033b5662feaf4d7ea961d1c2`  
**Pull request:** [#55 — Build AVANTY platform](https://github.com/isunn477-oss/avanty/pull/55)  
**Preview:** [abrir versão de validação](https://avanty-7snual168-synesis4.vercel.app)

> Este documento registra evidências observadas. Não transforma implementação local em integração de produção e não autoriza merge ou publicação.

## 1. Evidências confirmadas

| Verificação | Resultado observado |
|---|---|
| GitHub Actions | Workflow `AVANTY Quality Gate` #118 concluído com sucesso |
| Job de qualidade | `Types, lint, tests and site build` concluído com sucesso |
| Etapa de validação | `npm run build` concluída com sucesso |
| Vercel Preview | Deployment `dpl_6aJj6CDBzJSfVrDvMa9LJFwpH8CM` em estado `READY` |
| Commit do preview | `3f4a6589fb237460033b5662feaf4d7ea961d1c2` |
| Build da Vercel | `npm run build` |
| Diretório publicado | `public/` |
| Build npm | `npm run verify && npm run build:site` |
| CI | Executa `npm run build` |

A configuração atual não usa `scripts/vercel-build.sh`. O commit auditado removeu esse wrapper e a entrada duplicada `vercel-build`, mantendo um único comando de build em `vercel.json`.

## 2. Estado funcional por fase

| Fase | Estado técnico | Pendência decisiva |
|---|---|---|
| 0 — Arquitetura | Documentada | Consolidar documentação e manter status sincronizado |
| 1 — Fundação | Implementada e validada no CI | Melhorar reprodutibilidade das dependências |
| 2 — PostgreSQL/RBAC | Schema, migrations e testes PGlite implementados | Provisionar Supabase real, aplicar migrations e testar RLS com contas reais |
| 3 — Autenticação | Handlers e testes implementados | Configurar Supabase Auth, segredo de sessão, SMTP e provedores reais |
| 4 — CMS editorial | Implementado e testado | Aplicar migration no banco real e validar fluxo com perfis reais |
| 5A — Perfil e busca | Implementados no código | Validar integração real, interface e isolamento em Supabase |
| 5B — Arquivos/notificações | Pendente | Storage privado, upload, URLs assinadas e entrega de e-mail |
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
- [ ] Confirmar que o HEAD do PR continua sendo o commit validado.

### Gate B — Integração real
- [ ] Provisionar Supabase e ambientes.
- [ ] Configurar variáveis e segredos no ambiente correto.
- [ ] Aplicar migrations em homologação.
- [ ] Executar testes de RLS com usuários distintos.
- [ ] Configurar e-mail, OAuth e MFA.
- [ ] Validar cadastro, login, recuperação, logout e revogação.
- [ ] Validar CMS, perfil e busca com dados reais.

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

A AVANTY não está integralmente concluída nem liberada para lançamento. O CI e o preview do commit auditado estão aprovados; a infraestrutura externa, os testes reais e os gates finais continuam pendentes.
