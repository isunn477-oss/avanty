# AVANTY — auditoria visual e de cascata CSS

**Data:** 23/12/2026  
**Escopo:** CSS editorial, CSS premium, CSS visual QA, injeção final de assets e estilos compartilhados em todas as páginas.

## Problemas encontrados antes da correção

- `experiences/editorial-art-direction.css`: 921 linhas, 452 declarações `!important`, seletores repetidos para os mesmos componentes e dois sistemas ornamentais que se contradiziam.
- `experiences/premium-revolution.css`: 2.990 linhas, 188.612 bytes, 2.713 declarações `!important`, 948 blocos de seletores e 12 marcadores de camadas/revisões sucessivas. Há diversos componentes redefinidos 4–5 vezes.
- `experiences/visual-qa.css`: 889 linhas, 73.978 bytes, 1.013 declarações `!important`; regras de layout e de experiências reescritas em blocos posteriores.
- A direção de arte anterior removia pseudo-elementos e molduras em uma parte da folha e os reintroduzia em blocos seguintes; as últimas regras podiam vencer sem que a intenção inicial fosse evidente.
- A aplicação do acabamento dependia de múltiplas folhas e de ordem de carregamento, elevando o risco de diferenças entre Home e páginas internas, tema claro/escuro e breakpoints.
- O JS de direção editorial injeta uma imagem contextual nos heróis internos; o CSS antigo adicionava molduras, legendas e ornamentos a essa imagem, amplificando a decoração.

## Correção aplicada nesta revisão

- Substituída a folha final de direção de arte por uma camada global única, curta e sem molduras empilhadas, sombras decorativas, gradientes ornamentais ou pseudo-elementos em cascata.
- Tratamento uniforme para Home, Estudos, University, Laboratório, Instituição e páginas internas: hierarquia tipográfica, imagem sem moldura dupla, uma linha de separação e espaços responsivos.
- Preservadas as estruturas e interações de conteúdo; o ajuste é visual, não uma reescrita funcional dos módulos.
- Atualizada a versão do asset e o preflight para exigir a nova direção minimalista e confirmar seletores reais de páginas internas.
- A camada final foi mantida depois da folha premium na ordem de carregamento, para que o acabamento minimalista prevaleça sem apagar os estilos estruturais e funcionais dos módulos.

## Limites da auditoria

A auditoria estática identifica duplicação, sobreposição e cascata CSS. Ela não substitui inspeção visual real em navegador de desktop/mobile, teste de teclado, contraste calculado em cada estado, nem validação de todas as interações. A publicação só deve ser declarada após o build e a conferência do asset no domínio de produção.
