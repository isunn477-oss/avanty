# AVANTY — Arquitetura, autenticação, taxonomia e governança

## 1. Estado de arquitetura
- Site editorial estático: HTML/CSS/JS; conteúdo histórico-científico em catálogo JSON versionado.
- GitHub `isunn477-oss/avanty`, branch de produção `main`; Vercel `avanty`, build `bash build.sh`, output `public/`.
- A etapa final do build executa `experiences/navigation-finalize.js` e, em seguida, `experiences/access-portal-build.js` para compor o portal /acesso/ e a entrada global.
- Nenhum backend de autenticação está provisionado automaticamente. O portal é provider-ready, não finge sessão nem autentica localmente.

## 2. Identidade e acesso
- Provedor recomendado: Supabase Auth (e-mail/senha, confirmação de e-mail, recuperação e logout).
- Build env público: `AVANTY_SUPABASE_URL` e `AVANTY_SUPABASE_ANON_KEY` (alternativamente `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`). URL e anon/public key podem chegar ao browser; **service_role nunca**.
- Migration inicial: `supabase/migrations/202612220001_profiles_and_rls.sql`.
- Tabela `profiles`: `reader`, `member`, `editor`, `admin`; perfil de usuário nasce com `reader`.
- RLS habilitado e forçado; perfil só pode ser lido por usuário autenticado dono do registro; inserção self apenas como reader; usuário não pode alterar a própria role.
- UI client-side informa estado e perfil. Toda autorização de dados privados deve ser aplicada no banco/RLS ou API confiável, não por ocultação de botão.
- Senhas e tokens não são gravados no repositório. Token da sessão é mantido em sessionStorage (escopo da aba) e enviado como bearer token para endpoints Supabase. Rever CSP/connect-src ao provisionar o domínio do projeto.
- Antes de ativar em produção: criar Supabase, aplicar migration, configurar envs no Vercel, confirmar e-mail/SMTP, testar signup/login/recovery/logout, RLS com 2 usuários, promoção de role por canal confiável, CSP/connect-src e política de retenção.

## 3. Taxonomia editorial recomendada
Cada registro intelectual deve distinguir:
1. entidade (pensador, corrente, conceito, evento, instituição, documento);
2. tradição e subtradição;
3. período / contexto histórico-geográfico;
4. tese ou mecanismo central;
5. unidade de análise (indivíduo, classe, Estado, sistema internacional, instituição, mercado);
6. método (normativo, histórico, comparativo, causal, interpretativo, empírico);
7. conceitos primários e secundários;
8. fontes primárias, secundárias e terciárias;
9. controvérsias, críticas e leituras alternativas;
10. relações tipadas: influência documentada, afinidade, contraste, resposta crítica, simultaneidade ou causalidade — nunca usar simultaneidade como prova de influência;
11. confiança editorial: verificado, em revisão, referência de trabalho;
12. revisão, responsável editorial, data e versão.

## 4. Comparação intelectual
As páginas de teoria devem separar:
- problema que a teoria tenta explicar;
- pressupostos e conceitos;
- explicação causal / normativa;
- evidência histórica e casos;
- força explicativa e limites;
- críticas internas e externas;
- contraponto teórico;
- bibliografia e documentos.

## 5. Pipeline / governança
`fonte editorial → JSON / Markdown com IDs estáveis → lint de schema e referências → build estático → auditorias HTML/CSS/JS → deployment preview → smoke tests → produção`.
- IDs de conteúdo não mudam em refatoração visual; links internos são derivados de IDs, não de títulos mutáveis.
- PRs pequenos, com escopo explícito, build reproduzível e testes de regressão; evitar editar snapshot compactado isoladamente.
- O build deve falhar em links quebrados, IDs duplicados, referências órfãs, páginas sem canonical/H1, tokens de transição aposentados, rota de acesso ausente ou portal sem estado de autenticação real.
- Logs e indicadores operacionais: build pass/fail, rotas HTTP 200, erros JS, estado auth provider, falhas de login, recovery delivery e denies RLS; não registrar senha, token, nem conteúdo sensível de formulário.

## 6. Desempenho e navegação
- Páginas HTML estáticas, CSS/JS versionados, sem transições de documento que provocam flash.
- Prefetch de rota acionado por hover/focus/touch; uma URL por sessão de página, sem interceptar navegação nativa.
- Evitar scripts bloqueantes, animações de layout, trabalho pesado no hover e múltiplas inicializações globais.
- Validar em navegador: TTFB, LCP, INP, CLS, transferência total, cache hit, CPU de parse/execute e troca de aba sob cache frio/quente.
- A auditoria HTTP/HTML não equivale a teste visual de navegador. Performance real deve ser medida em desktop e mobile.

## 7. Referenciais de engenharia e segurança
- OWASP ASVS / Authentication Cheat Sheet: identidade, sessão, recuperação, privilégio mínimo, defesa em profundidade.
- WCAG 2.2 AA: foco, teclado, contraste, estados e mensagens de formulário.
- Web Vitals: LCP, INP, CLS; medir antes de declarar melhoria.
- Git: fonte de verdade versionada, PR review e commit identificável.
- Vercel: build da branch principal, preview antes da promoção, envs por ambiente e rollback via deployment anterior.
