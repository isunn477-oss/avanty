# AVANTY — Ideias em perspectiva

Plataforma editorial independente dedicada à política, filosofia, economia política, história e relações internacionais.

## Produção

- Site: https://avanty-chi.vercel.app
- Domínio alternativo: https://avanty-synesis4.vercel.app
- Repositório: https://github.com/isunn477-oss/avanty
- Publicação: Vercel, branch `main`

## Estrutura e build

O projeto é um site estático em HTML, CSS e JavaScript. O comando de build é:

```bash
bash build.sh
```

O script reconstrói o pacote-fonte versionado em `.avanty-payload/`, extrai os arquivos para `public/`, prepara os endereços das imagens e valida os arquivos essenciais. A Vercel publica o conteúdo de `public/`.

O pacote-fonte foi dividido em partes para permitir sua transferência íntegra ao GitHub. Não remova `.avanty-payload/` nem altere a ordem dos arquivos sem atualizar o processo de build.

## Imagens e atribuição

O catálogo visual contém 42 imagens com atribuição, fonte e informação de licença no manifesto `assets/avanty-image-credits.json`. As imagens são servidas a partir do Wikimedia Commons; consulte a página de créditos do próprio site antes de reutilizar qualquer material.

## Segurança e qualidade

O projeto inclui cabeçalhos HTTP de segurança e cache para os arquivos estáticos. As páginas e os principais recursos foram verificados na implantação de produção; a validação de responsividade e interações foi realizada em múltiplas resoluções.
