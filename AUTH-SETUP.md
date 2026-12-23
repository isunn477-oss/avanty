# AVANTY — configuração do Supabase Auth

O portal de acesso utiliza funções server-side e cookies cifrados. O navegador chama apenas `/api/v1/auth/*`; access tokens e refresh tokens nunca são enviados no JSON do navegador nem persistidos em Web Storage.

## Variáveis na Vercel

Configure em Production e Preview conforme o ambiente:

- `AVANTY_SUPABASE_URL`: Project URL do Supabase.
- `AVANTY_SUPABASE_ANON_KEY`: publishable/anon key do projeto. Ela é usada somente no servidor nesta implementação.
- `AVANTY_AUTH_COOKIE_SECRET`: segredo aleatório com pelo menos 32 bytes. Gere um valor novo por ambiente; não reutilize chaves de banco ou de pagamento.
- `DATABASE_URL`: conexão do runtime PostgreSQL.
- `DATABASE_MIGRATION_URL`: conexão privilegiada usada somente para executar migrações.

Exemplo local para gerar o segredo de cookie: `openssl rand -base64 48`. Armazene o resultado no gerenciador de variáveis da Vercel; não o versione em arquivos ou código.

Não é necessário expor `AVANTY_SUPABASE_SERVICE_ROLE_KEY` ao navegador. Nenhuma variável `NEXT_PUBLIC_*`, `PUBLIC_*` ou `VITE_*` deve conter credenciais privadas.

## URL Configuration

No Supabase, em Authentication → URL Configuration:

- Site URL: `https://avanty-chi.vercel.app`.
- Redirect URL permitida: `https://avanty-chi.vercel.app/acesso/`.
- Adicione URLs de Preview explicitamente para cada ambiente autorizado que for testar. Evite curingas amplos em produção.

## Modelos de e-mail

O portal recebe o hash de verificação em `/acesso/` e o envia ao servidor. Configure os modelos do Supabase para incluir `token_hash` e `type` como query parameters.

**Confirm signup:**

```html
<h2>Confirme seu endereço de e-mail</h2>
<p>Use o link abaixo para ativar sua identidade AVANTY.</p>
<p><a href="{{ .SiteURL }}/acesso/?token_hash={{ .TokenHash }}&type=email">Confirmar e-mail</a></p>
```

**Reset password:**

```html
<h2>Redefina sua senha</h2>
<p>Recebemos uma solicitação para redefinir a senha da sua identidade AVANTY.</p>
<p><a href="{{ .SiteURL }}/acesso/?token_hash={{ .TokenHash }}&type=recovery">Criar nova senha</a></p>
```

A lista de tipos aceitos pelo servidor é restrita a `email`, `signup` e `recovery`. O hash é trocado uma única vez por uma sessão cifrada; o navegador nunca recebe tokens de sessão.

## Verificação antes de habilitar

1. Aplique as migrações PostgreSQL no projeto Supabase de homologação.
2. Confirme que os papéis `reader`, `member`, `editor` e `admin` foram criados.
3. Registre dois usuários reais de teste e confirme que cada um lê apenas seu próprio perfil e atribuições.
4. Teste cadastro, confirmação, login, renovação, recuperação, nova senha e logout.
5. Teste chamadas sem Origin, com Origin externo, cookie adulterado e provedor indisponível.
6. Só depois configure Production e promova um deployment.

O projeto Supabase ainda não foi provisionado. Portanto os endpoints permanecem em modo não configurado até que as variáveis sejam adicionadas e o fluxo real seja validado.
