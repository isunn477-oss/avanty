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

O script raiz `build.sh` é o bootstrap do processo. Ele concatena `.avanty-overlay/part-0` até `part-4`, valida o arquivo resultante, extrai o pacote de origem e executa o build original. Em seguida, aplica normalizações e auditorias sobre os a���q�^