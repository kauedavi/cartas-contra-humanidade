# @cah/engine — Regras do jogo

**Camada 0 (núcleo).** Não depende de nenhum outro pacote, nem de React, rede ou navegador.

- Tipos de domínio: `BlackCard`, `WhiteCard`, `Deck`, `GameSettings`.
- `fillBlackCard`: monta a frase final de uma carta preta com as respostas.
- `shuffle` / `createSeededRandom`: embaralhamento determinístico (testável).
- Etapa 1: máquina de estados da partida (rodadas, Czar, jogadas, pontuação, tempo-limite).

**Regra de ouro:** funções puras. Tempo e aleatoriedade entram por parâmetro, e o estado nunca é alterado no lugar.
