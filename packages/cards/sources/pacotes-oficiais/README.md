# Fonte: pacotes oficiais traduzidos

Tradução e adaptação para o português do Brasil de pacotes oficiais de _Cards Against Humanity_,
a partir de uma lista de cartas em inglês fornecida pelo autor do projeto (dezembro de 2026).

- Jogo original: https://cardsagainsthumanity.com
- Licença: Creative Commons BY-NC-SA 2.0 (a mesma de _Cards Against Humanity_)

## Critérios da tradução

- **Adaptadas:** referências americanas com equivalente brasileiro (Target → Carrefour, 911 → 190,
  Dr. Phil → Fantástico, DoorDash → iFood, Big Bird → Garibaldo, hino americano → hino brasileiro...).
- **Removidas:** cartas que só funcionam para quem vive nos EUA (políticos e celebridades pouco
  conhecidos aqui, redes e marcas sem equivalente, leis e eventos locais) e erros da lista de origem.
- Cartas da lista que estavam no lugar errado (pretas no meio das brancas) foram corrigidas.

## Formato

Um arquivo `.txt` por pacote, uma carta por linha, divididas pelos cabeçalhos `# pretas` e `# brancas`.
Lacunas são `___`. Uma pergunta sem lacuna que pede 2 respostas termina com `(2)`.
Linhas vazias são ignoradas. O nome exibido de cada pacote fica no script de importação.

Depois de editar, rode `npm run cards:import` na raiz do projeto.
