# AVANTY — Plataforma, arquitetura e plano de entrega

**Status verificado em 22/12/2026:** fases 0–5B com implementação de código e testes automatizados; fases 6–9 parciais; a Fase 6 recebeu implementação base nesta atualização. As seis migrations SQL e os módulos de identidade, CMS, perfil, busca, notificações e Storage foram exercitados em PGlite/mocks. Branch sincronizada com a `main`; CI #199 passou no merge ref. Supabase externo, credenciais, e-mail transacional e homologação com contas reais permanecem pendentes.  
**Aplicação:** site editorial AVANTY existente.  
**Produção:** https://avanty-chi.vercel.app.  
**Repositório:** isunn477-oss/avanty.

## 1. Decisão de stack

A AVANTY já é um site estático gerado por HTML, CSS e JavaScript, com 27 páginas geradas, catálogo editorial versionado e build ligado à Vercel. A stack de apresentação será preservada. Não haverá migração integral para Next.js nem substituição do front-end por um novo template.

A evolução será híbrida:
- **Apresentação:** HTML/CSS/JavaScript existente, mobile-first e com design tokens.
- **Tipagem:** TypeScript strict para serviços novos, contratos e API.
- **Backend:** Vercel Functions em api/, com handlers Web API.
- **Dados:** PostgreSQL gerenciado pelo Supabase.
- **ORM/migrações:** Drizzle ORM para schema e queries tipadas; runner SQL próprio com checksum SHA-256, transações, advisory lock e ledger privado (fase 2).
- **Validação:** Zod em fronteiras de entrada e configuração.
- **Identidade:** Supabase Auth, com sessão mantida em cookie HttpOnly/Secure/SameSite via camada de servidor (fase 3).
- **Arquivos:** Supabase Storage privado e URLs assinadas (fase 5).
- **Pagamentos:** adaptador para Mercado Pago, inicialmente em sandbox, com idempotência e webhooks verificados (fase 6).
- **E-mail:** Resend, com SPF/DKIM/DMARC e eventos de entrega (fase 5).
- **Qualidade:** ESLint, Prettier, TypeScript, Vitest, Playwright e auditorias WCAG/Lighthouse.

A execução segue interface → API → domínio → repositório → PostgreSQL/provedor. A interface nunca autoriza papéis, publica conteúdo, define preços ou confirma pagamentos.

## 2. Mapa de rotas

As URLs atuais são preservadas; novas áreas são adicionadas sem alterar os endereços indexados.

| Área | Rotas | Política de renderização |
|---|---|---|
| Institucional | /, /sobre/, /metodo/, /creditos/ | Estática |
| Estudos | /biblioteca/, /pensadores/, /biblioteca/[tema]/ | Estática |
| Academia | /academia/, /academia/formacoes/, /academia/materiais/ | Estática para publicado; preview privado |
| Laboratório | /laboratorio/ | Estática + dados sob demanda |
| Identidade | /acesso/ | Dinâmica e autenticada quando aplicável |
| Área do usuário | /conta/perfil/ | Página estática com dados privados sob demanda e autorização no servidor |
| Área do usuário (futuro) | /conta/biblioteca/, /conta/pedidos/ | Privada |
| Administração | /admin/, /admin/usuarios/, /admin/conteudo/, /admin/pedidos/, /admin/auditoria/ | Privada; RBAC no servidor |
| Comércio | /loja/, /produto/[slug]/, /carrinho/, /checkout/, /pedidos/[id]/ | Híbrida |
| Privacidade | /privacidade/, /cookies/, /termos/ | Estática e versionada |
| Sistema | /404, /offline/, /sitemap.xml, /robots.txt | Estática |
| API | /api/v1/health, /api/v1/auth/*, /api/v1/profile, /api/v1/search, /api/v1/content/*, /api/v1/commerce, /api/v1/checkout, /api/v1/webhooks/mercado-pago, /api/v1/privacy, /api/v1/admin/audit, /api/v1/admin/orders | Dinâmica |
| API (futuras) | /api/v1/users/*, /api/v1/orders/*, /api/v1/payments/*, /api/v1/admin/* | Dinâmica |

## 3. Domínios e modelo de dados

### Identidade e autorização
- profiles(id, display_name, avatar_url, created_at, updated_at)
- roles(id, key, description)
- permissions(id, key, description)
- role_permissions(role_id, permission_id)
- user_roles(user_id, role_id, granted_by, granted_at)
- sessions e fatores de autenticação geridos pelo provedor; não persistir senha ou token em tabela própria.

Papéis iniciais: reader, member, editor, admin. A migração inicial cria profiles, roles, permissions, role_permissions e user_roles, sem misturar papéis ao perfil. Atribuições são concedidas pelo backend administrativo (service role), não pelo cliente. RLS limita perfis a seu próprio usuário e atribuições à identidade atual. A função has_permission consulta as relações no banco. RLS complementa a autorização no servidor; ocultar controles na interface não é autorização.

### Editorial e conhecimento
- content, content_versions, categories, tags
- thinkers, theories, concepts, documents, institutions
- sources, citations, relations, timeline_events

Relações serão tipadas: influência documentada, resposta crítica, afinidade, contraste, causalidade e simultaneidade. Simultaneidade não será apresentada como prova de causalidade. O catálogo atual em JSON será preservado e migrado por lotes com IDs estáveis.

### Comércio e pagamentos
- products, product_variants, inventory
- carts, cart_items, coupons
- orders, order_items, refunds
- payment_intents, payments, subscriptions
- webhook_inbox com chave única de idempotência, status e tentativa.

Valores monetários serão inteiros em unidade mínima da moeda e sempre associados a moeda ISO. Estoque e criação do pedido serão transacionais. O estado do pagamento será confirmado por webhook autenticado, nunca pela URL de retorno do navegador.

### Operação, privacidade e arquivos
- audit_logs, notifications, email_events, jobs, job_attempts
- consents, privacy_requests, data_exports, retention_policies
- assets, upload_policies, metadados de armazenamento.

Logs não devem conter senhas, tokens, dados completos de cartão ou conteúdo privado desnecessário.

### Estado da Fase 2

O schema Drizzle e a migração inicial estão versionados em `db/schema/` e `supabase/migrations/`. O runner `scripts/migrate-database.mjs` mantém um ledger privado com checksum SHA-256, bloqueio advisory e execução transacional; o modo `--status` é somente leitura. `DATABASE_URL` é a conexão da aplicação; `DATABASE_MIGRATION_URL` é uma credencial privilegiada usada somente para alterações de schema. Os testes usam PGlite e validam isolamento entre identidades, criação de perfil e papel reader, prevenção de autoelevação e avaliação de permissões. Isso não substitui a execução da migração e os testes com duas contas reais em um projeto Supabase.

### Estado da Fase 3

A API de identidade está implementada em `api/v1/auth/` e `src/server/auth/`. O fluxo inclui cadastro, login, sessão atual, renovação de token, confirmação por `token_hash`, recuperação de senha, atualização de senha e logout. O browser chama somente endpoints same-origin e não recebe access/refresh tokens; a sessão fica em cookie AES-256-GCM com `HttpOnly`, `SameSite=Lax` e `Secure` em produção. O cookie usa prefixo `__Host-` sem atributo `Domain`. Os handlers aplicam validação Zod, limite de 8 KiB durante leitura do body, verificação de Origin, respostas sem cache e resolução de perfil/papel no servidor. O papel exibido é lido da relação de papéis no banco, nunca aceito do cliente.

A fase foi testada com `fetch` simulado: login, token ausente, renovação, confirmação, recuperação, atualização de senha, logout e rejeição de origem cruzada; testes de cifragem verificam integridade, adulteração, flags e ausência de tokens em claro. Isso não prova integração real com Supabase. OAuth social, MFA, passkeys, proteção anti-abuso distribuída e validação de revogação com contas reais continuam pendentes. O portal não deve ser tratado como produção até que o projeto Supabase, templates de e-mail, variáveis e testes reais sejam concluídos.

## 4. Integrações

| Serviço | Escolha inicial | Requisito antes da produção |
|---|---|---|
| PostgreSQL e Auth | Supabase | Projeto, migrações, RLS e variáveis |
| Login social/MFA | Supabase Auth | Provedores, fatores e políticas configurados |
| Passkeys | Supabase Auth WebAuthn | Recurso experimental: opt-in e revalidação após mudanças |
| Pix/cartão/assinaturas | Mercado Pago | Credenciais sandbox/produção, webhook e chave de idempotência |
| E-mail | Resend | Domínio verificado, SPF, DKIM, DMARC |
| Upload | Supabase Storage | Bucket privado, regras MIME/tamanho e URLs assinadas |
| IA | AI Gateway | Provedor, limite de custo, quota e fallback |
| Métricas | Vercel + Web Vitals | Consentimento e exclusão de identificadores não necessários |

As integrações ficam atrás de adaptadores por domínio. Sem credenciais, o modo sandbox deve declarar com clareza que a ação não foi executada; nenhuma compra, entrega ou sessão fictícia será criada.

## 5. Segurança e privacidade

- Segredos apenas no servidor; chaves públicas limitadas ao que o provedor define como publicável.
- Cookies de sessão HttpOnly, Secure e SameSite; rotação, expiração e revogação controladas no servidor.
- Validação Zod em toda entrada externa; consultas parametrizadas e privilégios mínimos.
- RLS com testes negativos entre usuários distintos.
- Webhooks autenticados, idempotentes e com tolerância a reentrega.
- Verificação de Origin nas operações mutáveis, limites de corpo e CSP; rate limiting distribuído por usuário/IP, WAF e testes de abuso externos ainda precisam ser configurados.
- Uploads com allowlist MIME, limite de bytes, nome gerado no servidor e acesso privado.
- Consentimento granular, minimização de coleta, exportação e exclusão, retenção definida e trilha de auditoria.
- Plano de incidente com responsáveis, revogação de chaves, rollback e comunicação.

## 6. Performance, SEO e acessibilidade

- Páginas públicas estáticas; dados privados sob demanda.
- Cache imutável para assets versionados e no-store para sessão/checkout/API privada.
- Imagens WebP/AVIF responsivas, dimensões reservadas e lazy-load abaixo da dobra.
- Fontes locais quando a licença permitir; CSS crítico enxuto e JavaScript não essencial adiado.
- Web Vitals p75: LCP ≤ 2,5 s; INP ≤ 200 ms; CLS ≤ 0,1.
- WCAG 2.2 AA: navegação por teclado, foco visível, semântica, contraste, labels, mensagens e reduced-motion.
- SEO: canonical por rota, Open Graph, sitemap, robots, JSON-LD, 404 real, redirects 301/308 e hreflang apenas para idiomas publicados.

Essas métricas são metas, não resultados declarados. A validação exige Lighthouse mobile/desktop e dados de campo quando houver tráfego suficiente.

## 7. Fases e gates

| Fase | Escopo | Gate obrigatório |
|---|---|---|
| 0 | Arquitetura e diagnóstico | Desenho, rotas, entidades, integrações |
| 1 | TypeScript strict, ambiente, API base, testes, CI | **Concluída:** format, lint, tipos, testes e build estático aprovados |
| 2 | PostgreSQL, Drizzle, cinco migrations SQL, repositórios e RLS | **Código e testes PGlite aprovados;** falta aplicar e testar no Supabase provisionado |
| 3 | Contas, cookies e integração Supabase Auth | **Handlers de cadastro, login, sessão, recuperação, OAuth e MFA implementados e testados com provedor simulado;** passkeys não implementadas e integração externa pendente |
| 4 | CMS e governança editorial | **Código implementado:** rascunho, revisão, publicação, arquivamento, histórico, RBAC/RLS e UI de administração editorial; Supabase real pendente |
| 5 | Perfil e busca (5A); notificações e arquivos privados (5B) | **5A e código de 5B implementados e testados:** perfil, busca, notificações, upload e Storage privado; Supabase real e entrega de e-mail transacional ainda pendentes |
| 6 | E-commerce, pedidos e pagamentos | **Parcial em código:** catálogo, carrinho, checkout idempotente, reserva de estoque, preferência Mercado Pago, webhook HMAC e RPC de confirmação. Faltam credenciais, Supabase real, reembolsos, conciliação e liberação de reservas expiradas |
| 7 | Administração e auditoria | **Parcial:** endpoints com permissão para ler pedidos e auditoria; gestão integral de usuários/pedidos, mutações operacionais e trilha de auditoria completa pendentes |
| 8 | IA, filas, PWA, i18n e LGPD | **Parcial:** histórico de consentimento, pedidos de exportação/exclusão e outbox persistente; falta worker e processamento LGPD, além de AI Gateway, PWA e i18n |
| 9 | Segurança, performance e lançamento | **Parcial:** headers, CSP, Origin/CSRF e testes automatizados implementados; pentest, WAF/rate limit distribuído, Lighthouse, WCAG 2.2 AA, carga e backup/restore pendentes |

Nenhuma fase seguinte começa até o gate da fase atual passar.

## 8. Ambientes e operação

- **Development:** .env.local e projeto Supabase de desenvolvimento.
- **Preview:** deployment por PR e banco isolado de homologação.
- **Production:** branch main, banco de produção, chaves restritas e promoção protegida.

Backups, teste de restauração, RPO/RTO e alertas de custo serão definidos antes da fase de produção. O relatório final separará testes executados, evidências, resultados medidos e itens ainda não verificados.

## Implementação verificada — Fases 3 e 4 (22/12/2026)

### Fase 3 — identidade e sessão server-side
- Supabase Auth endpoints para cadastro, login, confirmação de e-mail, recuperação, alteração de senha, consulta de sessão e logout.
- Access/refresh tokens ficam cifrados em cookie AES-256-GCM `HttpOnly`, `Secure` em produção, `SameSite=Lax`, com expiração e renovação server-side; não são gravados em localStorage/sessionStorage.
- OAuth social Google/GitHub com PKCE, state e callback server-side.
- MFA TOTP com enrollment, confirmação, challenge, verificação e remoção; recuperação de senha exige completar MFA quando o usuário tem fator ativo.
- O servidor consulta o usuário autenticado e o perfil/papel no banco. O papel de UI é apenas informativo; endpoints e RLS verificam permissão real.
- **Passkeys não implementadas nesta fase.** Não serão anunciadas como disponíveis até existir fluxo WebAuthn validado e compatível com o provedor de identidade.
- Falta configurar Supabase URL/anon key, segredo aleatório de cifragem do cookie, URL pública, OAuth providers, SMTP e redirect allowlist na Vercel/Supabase. Sem isso, os endpoints retornam estado não configurado; não criam sessões fictícias.

### Fase 4 — CMS editorial
- Drizzle schema e migração PostgreSQL para `editorial_content`, histórico de versões, categorias, tags e relações.
- Workflow `draft → review → published`, além de `archived`; publicação e arquivamento exigem permissão de reviewer/admin. O papel editor pode criar, editar e enviar para revisão, mas não publicar diretamente.
- RLS separa visitantes (somente publicação atual e snapshots publicados) de editores (rascunhos/histórico) e administradores. Autoria e criação são imutáveis; snapshots são criados em trigger e podem registrar nota de revisão.
- API `GET/POST/PUT /api/v1/content` com Zod, limite de corpo, paginação, erros Problem Details, proteção same-origin, autorização por permissão e transações.
- UI estática `/admin/conteudo/` (noindex/nofollow) com lista e filtro por status, editor Markdown, prévia local segura em texto, salvar rascunho, enviar para revisão, publicar e arquivar. Link do portal de acesso é mostrado apenas a perfis editor/admin; o servidor permanece autoridade.
- A migração foi testada no PGlite com casos de RLS, histórico, visibilidade pública, bloqueio de publicação pelo editor, publicação pelo admin e proteção da autoria. **Não foi aplicada em Supabase externo.**

### Gate de qualidade
GitHub Actions em Node 26: a execução **#199 passou no merge ref `ce391a4`**, após a branch ter sido sincronizada com a `main` no commit `0c83ed7`. Foram aprovados **18 arquivos / 92 testes**, OpenAPI, Prettier, ESLint, TypeScript e build integral. O build confirmou `AVANTY_BUILD_OK`, 27 páginas, 71 imagens auditadas, zero IDs duplicados e oito abas/painéis no Laboratório. A verificação `AVANTY_CADERNO_VISIBLE_LABEL_AUDIT=OK replaced=1` confirma a substituição do rótulo editorial antigo; os guards também bloqueiam controles e rotinas legadas.

### Limitações externas ainda abertas
- Projeto Supabase real, migrações externas e testes com duas contas reais.
- OAuth Google/GitHub com credenciais de sandbox e callback allowlist.
- E-mail de confirmação/recovery com SMTP e SPF/DKIM/DMARC.
- Passkeys/WebAuthn.
- Rate limiting distribuído/WAF, monitoramento, backups e restauração.
- Lighthouse mobile, WCAG 2.2 AA, carga, segurança e Web Vitals em ambiente publicado.
- Pagamentos, e-commerce, notificações/push, IA, PWA, i18n e governança LGPD das fases posteriores.

## Implementação incremental — Fase 5A (22/12/2026)

- Perfil individual em `/conta/perfil/`, servido como página estática e preenchido por API autenticada.
- `GET/PATCH /api/v1/profile`: somente o próprio perfil pode ser consultado ou atualizado; RLS permanece como segunda barreira. Campos disponíveis: nome de exibição e URL de avatar HTTPS.
- `GET /api/v1/search`: pesquisa full-text em conteúdo publicado, com filtros por tipo/idioma, limite e offset. A busca usa `plainto_tsquery`, vetor gerado com pesos por título/resumo/corpo e índice GIN parcial para registros publicados.
- O endpoint de pesquisa executa sob o papel `anon` e não expõe rascunhos, mesmo quando a consulta contém termos presentes em conteúdo não publicado.
- A URL do Supabase exige HTTPS; HTTP só é aceito para hosts locais em desenvolvimento.
- **5B — notificações e Storage:** tabelas, políticas RLS, gatilhos editoriais, endpoints de notificações, bucket privado `avanty-private`, allowlist MIME/tamanho, upload/download assinados e integração de avatar estão implementados e cobertos por testes automatizados. **Não foram homologados em Supabase externo.** Envio de e-mail transacional/Resend e push continuam pendentes; portanto a fase 5 está implementada em código, mas não homologada operacionalmente.


## Incremento técnico — Fase 6 e governança operacional (23/12/2026)

A sexta migration cria catálogo e variantes, carrinho, pedidos, snapshots de itens, eventos de pagamento, logs de auditoria, consentimentos, solicitações de privacidade e outbox. O checkout é criado por função PostgreSQL SECURITY DEFINER executável por usuários autenticados, usa auth.uid(), lê valores exclusivamente do banco, reserva estoque em transação e aplica idempotência por usuário. O status do pedido não é gravável pelo cliente.

A API de commerce permite consultar itens ativos, manter carrinho próprio e iniciar checkout. A integração Mercado Pago gera a preferência no servidor. O webhook aplica a validação HMAC-SHA256 documentada pelo provedor, busca o pagamento com credencial do servidor e confirma apenas quando pedido, moeda e valor conferem. A função de reconciliação e a atualização de preferência são exclusivas do papel service_role, com eventos repetidos deduplicados.

A administração recebe endpoints de leitura de pedidos e auditoria, ambos com verificação de permissões orders.read e audit.read. A privacidade recebe endpoints para consultar histórico, registrar consentimentos e abrir solicitações de exportação/exclusão. O processo efetivo de exportação/exclusão, o worker de outbox, entrega de notificações, reembolsos, conciliação, expiração/liberação automática de estoque, Supabase externo e credenciais continuam pendentes.

O contrato OpenAPI foi ampliado para 26 paths e 35 operações. A nova migration, os endpoints e os novos testes ainda precisam passar pelo CI após o commit e ser aplicados em um projeto de homologação antes de qualquer promoção para produção.
