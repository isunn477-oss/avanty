# AVANTY — Operações e inventário

**Última revisão:** 17 de dezembro de 2026  
**Repositório:** `isunn477-oss/avanty`  
**Produção:** `main`  
**Commit de produção:** `a7aeb37a6fa81a8b5e7aacb32ec04f4055a570f9`

## 1. Topologia de publicação

O projeto Vercel `avanty` está conectado ao repositório GitHub `isunn477-oss/avanty`. A branch `main` é a origem da produção.

- **URL principal:** https://avanty-chi.vercel.app
- **Alias alternativo:** https://avanty-synesis4.vercel.app
- **Alias de produção da branch:** https://avanty-git-main-synesis4.vercel.app
- **Projeto Vercel:** `avanty`
- **Equipe:** `synesis4`
- **Output directory:** `public/`
- **Build command:** `bash build.sh`
- **Node:** `26.x`

Os três aliases foram lidos na Vercel e estavam associados à mesma implantação READY de produção. Não criar uma segunda conexão Git nem um segundo projeto Vercel para este repositório.

O AVANTY é estático: HTML, CSS e JavaScript. A lista de variáveis de ambiente do projeto Vercel está vazia, o que é coerente com a arquitetura atual.

## 2. Como o build funciona

O build possui uma etapa de bootstrap:

1. `build.sh` concatena `.avanty-overlay/part-0` até `part-4`.
2. Valida o pacote compactado e extrai seu conteúdo para a raiz.
3. Executa o build original, que gera os arquivos em `public/`.
4. Executa as correções pós-build, a preparação de imagens e as auditorias de integridade.
5. `seo-normalize.js` normaliza a descrição/canonical das 18 rotas do sitemap e verifica um H1 por página.

### Pacotes preservados

| Caminho | Situação | Regra |
|---|---|---|
| `.avanty-overlay/part-0..4` | Pacote ativo do build | Preservar ordem e integridade; não editar partes isoladamente |
| `.avanty-payload/part-00..44` | Pacote histórico não referenciado pelo build atual | Preservar; não apagar durante esta manutenção |
| `.cover-source/part-01..05.b64` | Material de origem preservado, não referenciado pelo build atual | Preservar; não apagar durante esta manutenção |

A estrutura empacotada dificulta revisão individual e diffs. A migração para fontes totalmente expostas em arquivos de texto deve ser um projeto separado, com comparação de conteúdo e build reproduzível. Não descompactar/reempacotar tudo como parte de uma correção pequena.

## 3. Dados editoriais validados

### Catálogo político

Arquivo: `experiences/political-catalog.json`  
Versão: `2026.12.17.2`

| Coleção | Registros |
|---|---:|
| Fontes | 31 |
| Pensadores | 27 |
| Teorias | 14 |
| Conceitos | 21 |
| Documentos | 13 |
| Movimentos | 6 |
| Instituições | 9 |
| Eventos mundiais | 31 |
| Eventos do Brasil | 28 |
| Relações | 13 |
| IDs únicos de entidade | 149 |

Validação: nenhum ID duplicado, referência bibliográfica órfã ou relação para entidade inexistente foi encontrado.

### Imagens

Arquivo de mapeamento: `experiences/image-url-map.json`

- 42 entradas.
- URLs diretas HTTPS para `upload.wikimedia.org` ou `thumb.wikimedia.org`.
- Nenhuma URL duplicada no mapa.
- O build valida 42/42 itens e os créditos correspondentes.

O manifesto de créditos gerado em produção é `/assets/avanty-image-credits.json`. Não substituir uma imagem sem atualizar origem, crédito, licença, texto alternativo e registro correspondente.

## 4. Rotas e qualidade em produção

O sitemap contém 18 rotas. Na revisão de 17/12/2026, todas responderam HTTP 200. Os bundles CSS/JS locais testados responderam HTTP 200; os links Markdown usados pelos materiais de estudo também responderam 200.

Auditorias de build observadas:

- integridade de catálogo, IDs, fontes e relações;
- uma única cronologia na Biblioteca e nenhuma cópia no Laboratório;
- uma única trilogia e três cursos na Academia;
- acessibilidade estrutural, IDs duplicados, controles nomeados e referências ARIA;
- âncoras locais, cache de CSS/JS, imagens diretas e tamanho/escopo dos bundles.

**Correção de manutenção ainda não liberada:** a branch `maintenance/avanty-integrity-20261217` adiciona o script `seo-normalize.js`, destinado a preencher as seis meta descriptions ausentes, definir canonicals para as 18 rotas e corrigir a hierarquia de H1 da Biblioteca sem mudar o texto ou o estilo. O script passou em `node --check` e em fixture local das 18 rotas, mas a execução completa pelo build da Vercel ainda não foi confirmada. A Vercel bloqueou a implantação do commit final com `build-rate-limit`; portanto, essa normalização não está em produção e não deve ser considerada liberada até um build READY do SHA mais recente.

A Vercel não registrou clusters de erros de runtime nos últimos sete dias. A consulta de logs de runtime recente não retornou erros. O plano Hobby tem retenção curta de logs; ausência de logs não substitui testes reais de navegador.

## 5. GitHub: inventário de branches

Na revisão havia 16 branches (1 principal, 14 históricas e 1 branch de manutenção em aberto), nenhuma protegida, e nenhum pull request aberto. Nenhuma branch foi apagada, renomeada ou reescrita nesta organização.

| Branch | Estado conhecido | Tratamento |
|---|---|---|
| `main` | Produção; commit `a7aeb37` | Única origem de produção |
| `maintenance/avanty-integrity-20261217` | Normalização SEO, ajuste semântico da Biblioteca e documentação; deployment bloqueado por limites do plano | Preservar separada até preview READY; não integrar antes da validação |
| `audit/avanty-stability-20261216` | PR #1 integrado | Histórica; preservar |
| `expansion/avanty-archive-phase1-20261217` | PR #11 integrado | Histórica; preservar |
| `expansion/avanty-intellectual-20261217` | 0 commits exclusivos; 5 atrás de main | Sem trabalho exclusivo identificado; preservar |
| `feat/avanty-visual-direction-20261217` | PR #13 integrado | Histórica; preservar |
| `fix/avanty-all-css-cache-20261217` | PR #7 integrado | Histórica; preservar |
| `fix/avanty-compact-header-20261217` | PR #9 integrado | Histórica; preservar |
| `fix/avanty-csp-cache-20261217` | PR #4 integrado | Histórica; preservar |
| `fix/avanty-dark-surface-consistency-20261217` | PR #8 integrado | Histórica; preservar |
| `fix/avanty-global-style-cache-20261217` | PR #6 integrado | Histórica; preservar |
| `fix/avanty-single-proportional-timeline-20261217` | PR #10 integrado | Histórica; preservar |
| `fix/avanty-stability-20261217` | PR #5 integrado | Histórica; preservar |
| `fix/avanty-visual-qa-20261217` | PR #3 integrado | Histórica; preservar |
| `fix/institution-method-stepper-20261217` | PR #12 fechado sem merge; ajuste aplicado depois diretamente à main | Histórica; preservar |
| `revolution/avanty-integral-20261216` | PR #2 integrado | Histórica; preservar |

**Política operacional recomendada:** criar cada nova branch a partir da `main`, usar PR com preview Vercel, revisar e só então integrar. Não continuar trabalho em branches históricas sem comparar primeiro com a `main`.

**Proteção da `main`:** a API informou `protected=false` para a branch principal e para as branches históricas. A integração GitHub disponível para esta revisão não permitiu administrar a regra de proteção (resposta 403 no endpoint de proteção). Portanto, a branch principal continua sem proteção configurada. Recomenda-se habilitar proteção de `main` em GitHub → Settings → Branches, exigindo PR antes do merge e bloqueando force-push.

## 6. GitHub Actions e Vercel

Não há workflow ativo em `.github/workflows/` na árvore atual. O workflow antigo **Expand and publish AVANTY** está marcado como deleted. Existe uma execução histórica com falha em 15/12/2026 na etapa de reassemblagem do pacote; ela não é o pipeline atual e não deve ser reativada por rotina.

A integração Git da Vercel é o pipeline em uso: push/merge em `main` inicia o build de produção. Não configurar um segundo deploy concorrente por GitHub Actions sem migrar conscientemente o processo.

## 7. Limites conhecidos da auditoria

- O repositório é **público**; qualquer conteúdo versionado nele pode ser lido publicamente.
- Nenhum arquivo com nome típico de segredo (`.env`, credenciais, chave privada ou token) foi encontrado na árvore do repositório.
- A lista de variáveis do projeto Vercel está vazia.
- Não há `package.json`, lockfile ou runner de testes de unidade/E2E na raiz. O principal gate atual é o build customizado.
- O código compactado em `.avanty-overlay` não foi expandido para uma revisão independente arquivo por arquivo durante esta manutenção.
- A inspeção HTTP, os logs e as auditorias do build não comprovam a execução de todos os fluxos interativos em um navegador real. Uma passagem visual/e2e em desktop e mobile continua sendo uma etapa distinta.

## 8. Regras para futuras manutenções

1. Preservar texto, IDs, registros, citações, fontes, imagens e funcionalidades existentes.
2. Não apagar branches, payloads ou dados apenas por parecerem antigos; primeiro provar que não são necessários e manter backup/rollback.
3. Fazer correções pontuais em branch própria; nada de reempacotar o site inteiro para mudar uma regra CSS ou metadado.
4. Executar `bash build.sh` e exigir todos os marcadores `AVANTY_*=OK` antes de integrar.
5. Verificar preview e URLs de produção após o merge.
6. Manter README e este inventário sincronizados com a configuração real.
