# AVANTY — auditoria visual e de cascata CSS

**Data:** 23/12/2026  
**Escopo:** camada visual compartilhada, CSS editorial/premium/QA, injeção dos assets finais e rotas internas.

## Diagnóstico estático da base anterior

- `experiences/editorial-art-direction.css`: 921 linhas, 452 declarações `!important`, seletores repetidos para os mesmos componentes. Existiam instruções contraditórias: blocos removiam molduras e pseudo-elementos, enquanto blocos posteriores reintroduziam molduras compostas.
- `experiences/premium-revolution.css`: 2.990 linhas, 188.612 bytes, 2.713 declarações `!important`, 948 blocos de seletores. Diversos componentes eram redefinidos quatro ou cinco vezes e havia marcadores de várias revisões sobrepostas.
- `experiences/visual-qa.css`: 889 linhas, 73.978 bytes, 1.013 declarações `!important`, com regras repetidas em elementos de grafo, linha do tempo e ferramentas.
- O acabamento dependia da ordem entre várias folhas e da especificidade acumulada, aumentando o risco de diferenças entre Home, páginas internas, temas e breakpoints.
- A direção anterior criava efeitos visuais redundantes nos heróis, imagens, cartões e divisores, contrariando o requisito de minimalismo.

## Correções aplicadas

- A camada final `editorial-art-direction.css` foi substituída por uma folha global compacta, com uma única direção visual: superfícies limpas, hierarquia tipográfica, imagem sem molduras empilhadas e separadores discretos.
- Aplicação global aos heróis das rotas Home, Estudos, University, Laboratório, Instituição e páginas internas.
- Pseudo-elementos de moldura, contornos aninhados, sombras decorativas e gradientes de cartões foram neutralizados na camada final.
- Divisores limitados às seções externas; blocos internos deixam de acrescentar linhas umas sobre as outras.
- Mapas, gráficos e SVGs de dados foram excluídos da remoção geral de imagens de fundo e efeitos estruturais.
- Efeito luminoso do cursor removido do JS e de suas referências órfãs, em coerência com a direção minimalista.
- O versionamento do asset final foi alterado para `avanty-editorial-minimal-20261223-3`; o preflight confere os seletores combinados reais, e não classes antigas.
- As alterações estão integradas em `main`. PR de referência: https://github.com/isunn477-oss/avanty/pull/61. Commits posteriores completaram o preflight, eliminaram referências órfãs e corrigiram o escopo das divisórias.

## Verificações realizadas

A sequência completa de build foi executada localmente no ambiente de compilação, com saída zero. Foram aprovados:
- Build geral e QA editorial de cinco páginas (10/10).
- Camada premium em 27 páginas, tema claro/escuro e breakpoints 390/680/820/1100.
- Remoção do Caderno em 27 rotas.
- Laboratório: oito abas e oito painéis com correspondência.
- Academia: três capas e os testes dos materiais/currículo.
- Navegação: cinco rótulos, cinco ícones e 85 links auditados.
- QA da nova direção minimalista: `routes=all`, hero sem moldura, imagem simples, divisores apenas externos.

A compilação também conferiu 27 páginas HTML e a inclusão única do novo asset nas cinco rotas principais, com um H1 por rota. O estado de código validado foi consolidado no commit-base `86952eaa3b0c4e0328bb7c7202a0d718b532e82b` e no registro de auditoria atualizado deste release.

## Pendências e limites

- A auditoria das folhas base identificou duplicações estruturais no CSS premium e no CSS de QA. A camada final neutraliza os efeitos visuais conflitantes, mas **não foi feita uma reescrita integral dessas duas folhas grandes**. Essa refatoração estrutural exigiria revisão por módulo para não quebrar os gráficos, mapas e estados interativos.
- Não foi realizada inspeção pixel a pixel num navegador real; as verificações foram estáticas e de build.
- **A publicação em produção não foi concluída.** A Vercel respondeu HTTP 402 por limite diário de deploy no plano Hobby (`api-deployments-free-per-day`, `retryAfter=86400`). O status de commit publicado pelo próprio Vercel no GitHub também retornou `failure` com o destino `upgradeToPro=build-rate-limit`. O fallback do CLI foi verificado, mas a sessão do CLI no ambiente estava desconectada (`vercel whoami: Logged out`). Portanto, a versão de produção ainda não deve ser considerada atualizada. O release foi consolidado também pelo PR https://github.com/isunn477-oss/avanty/pull/62, sem que a Vercel emitisse um deployment.

