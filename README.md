# AVANTY — Ideias em perspectiva

Plataforma editorial independente dedicada à política, filosofia, economia política, história e relações internacionais.

## Produção

- **Site:** https://avanty-chi.vercel.app
- **Repositório:** https://github.com/isunn477-oss/avanty
- **Produção:** branch `main` → Vercel
- **Saída estática:** `public/`
- **Node:** 26.x

## Arquitetura atual

A apresentação existente permanece em HTML, CSS e JavaScript, com geração estática e CDN. A evolução da plataforma adiciona TypeScript strict, Vercel Functions, PostgreSQL/Supabase e serviços por domínio gradualmente, sem reconstruir o front-end como uma aplicação paralela.

O desenho completo, modelo de dados, integrações e gates estão em [PLATFORM-ARCHITECTURE.md](PLATFORM-ARCHITECTURE.md). O inventário de manutenção do site está em [OPERATIONS.md](OPERATIONS.md).

### Comandos

```bash
npm install
npm run verify
npm run build:site
```

A Vercel executa `bash scripts/vercel-build.sh`, que verifica formatação, lint, tipos e testes antes de gerar o site existente. O pipeline está em [.github/workflows/quality.yml](.github/workflows/quality.yml).

### API inicial

- `GET /api/v1/health` — liveness do serviço, capacidades configuradas e estado limitado/pronto.
- Métodos não suportados retornam `application/problem+json` e HTTP 405.
- A rota não expõe valores de variáveis de ambiente e não afirma que provedores não configurados estão disponíveis.

## Estado das integrações

O projeto Vercel foi verificado sem variáveis de ambiente cadastradas. Portanto PostgreSQL, Supabase Auth, pagamentos, e-mail, IA e monitoramento externo permanecem desligados. O modo sandbox não cria contas, pedidos, pagamentos nem mensagens fictícias.

**Não configure credenciais de produção no portal de acesso legado ainda.** A Fase 3 substituirá o armazenamento de tokens no navegador por sessão gerida pelo servidor em cookies HttpOnly/Secure/SameSite, com expiração e revogação testadas. Até lá, o portal não deve ser tratado como autenticação pronta para produção.

Variáveis planejadas estão documentadas em [.env.example](.env.example). Nunca inclua uma chave service-role, segredo de pagamento, token de e-mail ou chave privada em código cliente.

## Qualidade e lançamento

Resultados de build, tipos, testes, Lighthouse, WCAG, segurança, carga e restauração serão reportados por fase. Metas de Web Vitals (LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 em p75) não são declaradas como atingidas sem medição real.
