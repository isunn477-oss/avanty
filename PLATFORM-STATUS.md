# AVANTY — auditoria de entrega e prontidão

**Atualizado:** 23/12/2026  
**Branch:** `feat/avanty-platform-phase-2-postgres-drizzle-rls`  
**Baseline de código auditada:** `b477e26c45d560b0564fa56609864d9f9ae92c3a`  
**Pull request:** [#55 — plataforma AVANTY](https://github.com/isunn477-oss/avanty/pull/55)

> Código implementado, CI aprovado, Preview READY e operação real são etapas diferentes. Este documento separa evidências de código dos requisitos externos ainda não atendidos.

## Resultado executivo

A fundação técnica da plataforma AVANTY e os módulos de autenticação, CMS, perfil, busca, notificações e Storage estão implementados no branch. O projeto editorial existente foi preservado.

O bloqueio do lockfile foi resolvido: `package-lock.json` npm v3 está versionado, com 171 entradas de pacote. O workflow gera e valida o lockfile somente quando ausente; nas execuções seguintes, instala dependências com `npm ci`. A Vercel também está configurada com `installCommand: npm ci --no-audit --no-fund`.

**Evidências no baseline `b477e26`:**
- GitHub Actions run **#192 — SUCCESS**: Node 26, `npm ci`, Prettier, ESLint, TypeScript, testes e build do site.
- Testes: **18 arquivos / 92 testes aprovados**.
- OpenAPI: **20 paths / 26 operações / 14 rotas de autenticação**.
- Build estático: `AVANTY_BUILD_OK`.
- Build da Academy, Laboratório, CMS, perfil e portal de acesso aprovado.
- Auditoria HTML: 27 páginas, 71 imagens, zero IDs duplicados, controles e referências ARIA validados.
- Vercel Preview: deployment **READY** no commit `b477e26`, ID `dpl_F9eeYrRo1oDQAT9kMwijZtqtEJGa`.

**Preview:** https://avanty-4ddq9df1x-synesis4.vercel.app

A inspeção visual manual por navegador não foi concluída nesta execução: o navegador de pesquisa não conseguiu abrir o domínio do Preview. Os gates automatizados de estrutura e build passaram, mas isso não substitui a homologação visual e funcional.

## Módulos implementados no branch

### Fundação e segurança de aplicação
- TypeScript strict, Zod, Vercel Functions, respostas Problem Details e OpenAPI 3.1.
- PostgreSQL/Drizzle, migrations SQL versionadas, RBAC/RLS e runner com checksum, transação e advisory lock.
- Cookies de sessão cifrados e HttpOnly; tokens não são persistidos no Web Storage.
- CSP, HSTS, headers de segurança, validação de payload e verificações de Origin/CSRF.

### Identidade e experiência de conta
- Cadastro, login, leitura/renovação de sessão, confirmação, recuperação, alteração de senha, logout e handlers de OAuth/MFA.
- Perfil privado com autorização server-side e referência de avatar em Storage privado.

### Conteúdo e descoberta
- CMS com rascunho, revisão, publicação, arquivamento e histórico imutável de revisões.
- Busca full-text restrita a conteúdo publicado.
- Notificações internas com isolamento de usuário, paginação e marcação de leitura.
- Storage privado com bucket não público, limite de 5 MiB, allowlist JPEG/PNG/WebP, RLS por pasta UUID e URLs assinadas temporárias.

### Site editorial existente
- Pipeline preserva 27 páginas; 18 rotas canônicas auditadas.
- Academy, Biblioteca, Laboratório, Atlas, Instituição e portal de acesso preservados no build.
- QA estrutural de navegação, tema, CSS/JS, assets, sitemap, headings e acessibilidade automatizada aprovado.

## Bloqueadores reais de produção

A consulta de variáveis do projeto Vercel retornou **zero variáveis configuradas** e zero variáveis ocultas de produção. Portanto, nenhuma integração externa pode ser considerada ativa ou homologada.

1. **Supabase e banco real:** provisionar projeto; cadastrar URL, publishable/anon key, segredo de sessão e conexões de banco na Vercel; aplicar as seis migrations; validar backup e rollback.
2. **Autenticação real:** configurar e-mail transacional/SMTP, domínio e DNS de remetente, callbacks OAuth e MFA; testar confirmação, recuperação, renovação e revogação com contas reais distintas.
3. **RLS e Storage real:** testar isolamento entre usuários em banco Supabase real; validar upload binário, MIME/conteúdo, limite de tamanho, download assinado, CORS e remoção.
4. **Módulos de produto ainda ausentes:** comércio e pagamentos completos, pedidos, estoque, carrinho, cupons, frete, reembolsos e webhooks; administração operacional integral e trilha de auditoria completa.
5. **Operação:** filas duráveis, retry/dead-letter, e-mail/push, rate limiting distribuído, WAF, observabilidade, alertas, backups e restauração com RPO/RTO definidos.
6. **Privacidade e conformidade:** consentimento, exportação/exclusão e retenção LGPD; auditoria de segurança/pentest, WCAG 2.2 AA, E2E em navegador, carga, Lighthouse e Web Vitals.
7. **Lançamento:** homologação final, revisão e aprovação da PR, merge deliberado, configuração de produção e smoke tests.

## Estado da publicação

- [x] Lockfile v3 versionado.
- [x] CI usa `npm ci` e passou no baseline.
- [x] Build Vercel do baseline em `READY`.
- [x] Módulos de base implementados e cobertos pelos testes existentes.
- [ ] Inspeção visual manual do Preview.
- [ ] Projeto Supabase real e variáveis de ambiente.
- [ ] Migrations aplicadas e RLS testado com usuários reais.
- [ ] SMTP/OAuth/MFA/Storage homologados.
- [ ] Comércio, pagamentos e administração integral.
- [ ] Segurança operacional, backups, observabilidade, LGPD e testes externos.
- [ ] Aprovação e merge da PR.
- [ ] Publicação de produção e smoke tests.

**Conclusão:** a base técnica e o Preview estão validados no baseline acima. AVANTY ainda não está pronta para produção: faltam serviços externos reais, módulos de produto não implementados e gates de operação. A produção não foi alterada; a PR permanece aberta.
