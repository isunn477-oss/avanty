# AVANTY — auditoria de entrega e prontidão

**Verificado:** 22/12/2026 (horário de Brasília)  
**Branch:** feat/avanty-platform-phase-2-postgres-drizzle-rls  
**HEAD de código verificado:** b195cef82bb6bbf0105282d0b5cfe0a4b36abbdd  
**Pull request:** [#55 — plataforma AVANTY](https://github.com/isunn477-oss/avanty/pull/55)

> Esta auditoria separa o que foi comprovado no código, o que foi implantado em Preview e o que ainda depende de configuração e homologação externa.

## Resultado executivo

A fundação técnica da plataforma e os módulos de autenticação, CMS, perfil, busca, notificações e Storage estão implementados na branch. O site editorial permanece integrado ao processo de build.

### Evidências atuais

- **Lockfile:** package-lock.json versionado, formato npm v3, 171 entradas de pacote.
- **Instalação determinística:** GitHub Actions e Vercel utilizam npm ci.
- **Hardening do CI:** o workflow agora usa contents: read, não persiste credenciais do checkout e não tenta criar commits automáticos. O lockfile é mantido no repositório.
- **GitHub Actions #194:** SUCCESS no HEAD b195cef; 18 arquivos de teste e 92 testes aprovados; OpenAPI, Prettier, ESLint, TypeScript e build integral aprovados.
- **Build do site:** AVANTY_BUILD_OK; 27 páginas preservadas; 18 rotas canônicas; 71 imagens auditadas; zero IDs HTML duplicados; controles nomeados e referências ARIA aprovados.
- **OpenAPI:** 20 paths, 26 operações e 14 rotas de autenticação.
- **Vercel Preview:** deployment READY no commit b195cef, ID dpl_4jrkXUJze4u1aqK9Gy9JQguxKCFr.
- **Produção atual:** deployment READY a partir da main no commit 0c83ed7, alias https://avanty-chi.vercel.app. Este trabalho não promoveu a branch de plataforma para produção.

**Preview da branch:** https://avanty-lpeam0eix-synesis4.vercel.app

## Integração com a main e remoção do Caderno

A branch da plataforma está 25 commits atrás da main atual. O GitHub informa que a PR é mergeable neste momento, mas seu Preview foi construído sobre uma base anterior e não representa o resultado combinado com a main atual. A integração deve preservar as mudanças posteriores do site; não fazer merge às cegas.

Na main atual, a auditoria de build contém verificações explícitas para impedir o retorno de marcadores, controles, CSS e rotinas legadas do Caderno. A experiência Research Desk não contém a funcionalidade de anotações pessoais. A expressão Cadernos do cárcere permanece apenas como título da obra de Gramsci na base de pensadores, não como opção de produto.

## Módulos implementados na branch

### Fundação e segurança
- TypeScript strict, Zod, Vercel Functions, respostas Problem Details e OpenAPI 3.1.
- PostgreSQL/Drizzle, seis migrations SQL versionadas, RBAC/RLS e runner com checksum, transação e advisory lock.
- Cookies de sessão cifrados e HttpOnly; tokens não são persistidos no Web Storage.
- CSP, HSTS, headers de segurança, validação de payload e verificações de Origin/CSRF.

### Identidade e conta
- Cadastro, login, sessão/renovação, confirmação, recuperação, alteração de senha e logout.
- Handlers de OAuth/MFA em código, ainda dependentes de configuração e provedores reais.
- Perfil privado e referência de avatar em Storage privado.

### Conteúdo e experiência
- CMS com rascunho, revisão, publicação, arquivamento e histórico imutável de revisões.
- Busca full-text limitada a conteúdo publicado.
- Notificações internas com isolamento por usuário, paginação e marcação de leitura.
- Storage privado com limite de 5 MiB, allowlist JPEG/PNG/WebP, RLS por pasta UUID e URLs assinadas temporárias.
- O pipeline preserva Academy, Biblioteca, Laboratório, Atlas, Instituição e portal de acesso.

## Bloqueadores reais de produção

A consulta autenticada ao projeto Vercel retornou **zero variáveis de ambiente configuradas e zero variáveis ocultas de produção**. Assim, não há evidência de integração real com Supabase, banco, e-mail, OAuth, MFA, pagamentos ou serviços operacionais.

1. **Supabase e banco real:** provisionar o projeto, cadastrar credenciais, aplicar as seis migrations e validar RLS, isolamento entre contas, rollback e restauração.
2. **Autenticação real:** configurar e-mail transacional/SMTP, domínio e DNS de remetente, callbacks OAuth e MFA; testar confirmação, recuperação, renovação e revogação com contas reais.
3. **Storage real:** testar upload binário, MIME/conteúdo, limite, CORS, URLs assinadas e isolamento entre usuários no Supabase.
4. **Produto comercial ainda ausente:** comércio e pagamentos completos, pedidos, carrinho, estoque, cupons, frete, reembolsos e webhooks.
5. **Administração e operação:** administração operacional integral, trilha de auditoria completa, filas duráveis, retry/dead-letter, rate limiting distribuído, WAF, observabilidade, alertas, backups e RPO/RTO.
6. **Privacidade e segurança externa:** consentimento, exportação/exclusão e retenção LGPD, pentest, teste de carga e auditoria de permissões em ambiente real.
7. **Homologação:** inspeção visual manual do Preview, testes E2E em navegador, WCAG 2.2 AA, Lighthouse/Web Vitals e smoke tests.
8. **Integração e lançamento:** sincronizar a branch com a main atual, revisar o diff combinado, aprovar e mesclar deliberadamente; só então avaliar publicação de produção.

## Estado final

- [x] Lockfile v3 versionado.
- [x] GitHub Actions com permissões mínimas e npm ci.
- [x] CI #194 aprovado: 18 arquivos / 92 testes.
- [x] Build completo do site aprovado.
- [x] Vercel Preview do HEAD b195cef em READY.
- [x] Deployment de produção da main conferido em READY.
- [x] Guardas contra o retorno do Caderno verificadas na main atual.
- [ ] Sincronizar e revisar a PR em relação à main atual.
- [ ] Provisionar Supabase e configurar variáveis externas.
- [ ] Aplicar migrations e homologar RLS/Storage/Auth com contas reais.
- [ ] Implementar e homologar os módulos comerciais e administrativos pendentes.
- [ ] Homologar visualmente, testar acessibilidade, segurança, carga, backups e observabilidade.
- [ ] Aprovar e mesclar a PR; executar publicação controlada e smoke tests.

**Conclusão:** a base técnica da branch passou pelo CI e o Preview está READY. O site atual da main também está em produção e READY. A plataforma integrada ainda não pode ser declarada pronta para produção: faltam serviços externos, módulos de produto, homologação real e integração deliberada da branch com os 25 commits posteriores da main. A produção não foi alterada por esta execução.