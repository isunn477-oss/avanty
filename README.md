# AVANTY — Ideias em perspectiva

Plataforma editorial independente dedicada à política, filosofia, economia política, história e relações internacionais.

## Produção

- **Site principal:** https://avanty-chi.vercel.app
- **Alias alternativo:** https://avanty-synesis4.vercel.app
- **Alias da branch principal:** https://avanty-git-main-synesis4.vercel.app
- **Repositório:** https://github.com/isunn477-oss/avanty
- **Publicação:** Vercel, branch `main`

As três URLs acima apontam para a mesma implantação de produção quando a `main` é publicada.

## Navegação oficial

A nomenclatura pública e definitiva das cinco abas, em todas as páginas com navegação global e em todos os dispositivos, é: **Home · Estudos · University · Laboratório · Instituição**. Os caminhos internos existentes permanecem estáveis para preservar links e integrações.

## Arquitetura e build

O AVANTY é um site estático, produzido com HTML, CSS e JavaScript. Não há backend próprio nem variáveis de ambiente configuradas no projeto Vercel.

- **Comando de build:** `bash build.sh`
- **Saída publicada:** `public/`
- **Comando Vercel:** `bash build.sh`
- **Node selecionado no projeto:** `26.x`
- **Branch de produção:** `main`

O script raiz `build.sh` é o bootstrap do processo. Ele concatena `.avanty-overlay/part-0` até `part-4`, valida o arquivo resultante, extrai o pacote de origem e executa o build original. Em seguida, aplica normalizações e auditorias sobre os arquivos gerados em `public/`.

### Pacotes de origem preservados

- **`.avanty-overlay/`** — pacote ativo consumido pelo `build.sh`. Não reordenar, editar ou remover partes individualmente.
- **`.avanty-payload/`** — pacote histórico preservado; não é consumido pelo `build.sh` atual.
- **`.cover-source/`** — partes de origem de uma imagem/capa, preservadas; não são consumidas pelo `build.sh` atual.

Os dois últimos diretórios permanecem no repositório por preservação. Não os remova durante uma limpeza sem identificar e validar sua origem e finalidade. O conteúdo descompactado é a base para alterações de página; o bootstrap e os pacotes devem permanecer sincronizados.

## Dados editoriais

- **Catálogo político:** `experiences/political-catalog.json`, versão `2026.12.17.2`; contém fontes, pensadores, teorias, conceitos, documentos, movimentos, instituições, cronologias e relações.
- **Mapa de imagens:** `experiences/image-url-map.json`; 42 entradas com URLs diretas do Wikimedia Commons.
- **Créditos de imagens:** o build gera `public/assets/avanty-image-credits.json` a partir do manifesto e valida a correspondência entre os identificadores e as URLs.

As fontes e os registros são dados editoriais. Não alterar IDs, referências ou relações sem atualizar e validar os vínculos correspondentes.

## Qualidade e publicação

O build verifica, entre outros itens:

- integridade do catálogo, IDs e referências;
- unicidade da cronologia e ausência de duplicação do arquivo político;
- integridade dos links entre Academia, Laboratório e método editorial;
- cache de CSS/JS, ativos locais e URLs diretas das imagens;
- IDs HTML, controles nomeados, referências ARIA e âncoras locais;
- presença das camadas visuais e consistência dos bundles por rota.

A implantação de 17 de dezembro de 2026 foi validada em produção: as 18 rotas do sitemap e os principais assets locais responderam HTTP 200. Isso é uma verificação HTTP/build; não substitui testes visuais e de interação em navegador desktop e mobile.

A Vercel está conectada diretamente ao GitHub. A publicação de produção ocorre a partir de `main`. Não há workflow ativo em `.github/workflows/`; o workflow antigo de expansão/publicação foi desativado/excluído. Não o reative: a integração Git da Vercel é o pipeline em uso.

Para conhecer o inventário das branches, os limites de manutenção e o procedimento operacional, consulte [OPERATIONS.md](OPERATIONS.md).
