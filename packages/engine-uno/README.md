# @cah/engine-uno — Regras do SUN

**Camada 0 (núcleo).** Só depende do `@cah/game-kit` (aleatoriedade, montes e `Result`), nunca de React,
rede, navegador nem do motor do CAH. Regras completas e decisões: [docs/ultima-carta.md](../../docs/ultima-carta.md).

## Como funciona

Igual ao motor do CAH: uma **função pura** recebe o estado e uma ação e devolve o novo estado, ou o motivo da recusa.

```ts
import { applyUnoAction, createUnoGame, getUnoPlayerView } from '@cah/engine-uno';

let state = createUnoGame(); // fase "lobby", com Acumular e Comprar até poder ligadas (as outras regras da casa, desligadas)
const ctx = { now: Date.now(), random: Math.random }; // relógio e sorte vêm de fora

const result = applyUnoAction(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' }, ctx);
if (result.ok) state = result.state;
else console.warn(result.error); // ex.: 'card-not-playable', 'not-your-turn'...

const view = getUnoPlayerView(state, 'p1'); // o que o p1 pode ver (sem a mão dos outros)
```

Todas as exportações têm o prefixo `Uno`/`UNO_`, para não colidirem com as do CAH quando os dois motores são
importados no mesmo arquivo (`protocol`, `host`).

## Fases da partida

```
 lobby ──startGame──► turn ──alguém zera a mão──► handOver ──startNextHand──► turn ...
   ▲                   │ ▲                            │
   │                   │ └─ cada jogada/compra/prazo passa a vez para o próximo
   │                   │                              └──(meta atingida ou "mão única")──► gameOver
   └──── resetToLobby ◄┴──────────────────────────────────────────────────────────────────────┘

 waitingForPlayers: menos de 2 conectados na mão. Guarda a vez interrompida e continua a mesma
 mão quando alguém volta (ou começa outra, se a antiga não tem mais 2 jogadores).
```

## Ações

| Ação                                   | Quem envia | O que faz                                                                                                |
| -------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------- |
| `addPlayer`, `removePlayer`            | anfitrião  | Entra (no meio: assiste até a próxima mão) ou sai (as cartas vão para o descarte)                        |
| `setConnected`                         | anfitrião  | Queda ou volta. Quem cai é pulado; na própria vez, tem 10 s de folga.                                    |
| `updateSettings`                       | anfitrião  | Pontuação, meta, tempo por vez e regras da casa (só no lobby).                                           |
| `startGame`                            | anfitrião  | Embaralha, dá 7 cartas, vira uma carta numérica e sorteia quem começa.                                   |
| `playCard { cardId, color, targetId }` | jogador    | Descarta. `color` só nos coringas; `targetId` só no 7 com a regra 7 e 0. Com o Corte, vale fora da vez.  |
| `playCard { ..., chainIds }`           | jogador    | Espelho e Sequência: as cartas que vão junto, na ordem. A cor vale para a última carta.                  |
| `drawCard`                             | jogador    | Compra 1 (ou até poder jogar) ou paga o acúmulo de +2/+4.                                                |
| `passTurn`                             | jogador    | Guarda a carta comprada e passa.                                                                         |
| `callLastCard`                         | jogador    | "SUN!" (com 2 cartas na própria vez ou com 1; com Espelho/Sequência, também antes de jogar várias).      |
| `catchLastCard { targetId }`           | jogador    | "Pegou!": quem esqueceu o "SUN!" compra 2.                                                               |
| `challengeDrawFour`                    | jogador    | Desafia o +4 recebido (regra Desafio do +4).                                                             |
| `timeout`                              | anfitrião  | Prazo estourado: compra pelo jogador e passa (ou pula quem caiu).                                        |
| `startNextHand`                        | anfitrião  | Sai do resultado da mão e começa a próxima.                                                              |
| `restoreHand { cardIds }`              | anfitrião  | Migração: devolve a mão de quem voltou (cartas do monte ou de mãos provisórias, no máximo as que tinha). |
| `resetToLobby`                         | anfitrião  | Nova partida com os mesmos jogadores e configurações.                                                    |
| `grantCard { cardId }`                 | admin      | Só na sala de testes (`ADM23`): o jogador "compra" uma cópia livre da carta (do monte ou do descarte).   |

## Arquivos

```
src/
├── game.ts          applyUnoAction: despacha cada ação para a sua regra
├── state.ts         UnoGameState, UnoPhase, UnoTurn, createUnoGame
├── actions.ts       todas as ações possíveis
├── result.ts        UnoActionResult e os códigos de erro (UNO_ERRORS)
├── views.ts         getUnoPlayerView: o que cada jogador pode ver
├── cards.ts         cores, baralho de 110 cartas (gerado em código), pontos
├── playable.ts      isPlayable e canFollowInPlay: a regra de descarte (a interface usa a mesma)
│                    e o que pode ir junto numa jogada (Espelho e Sequência)
├── players.ts       UnoPlayer e utilitários
├── settings.ts      configurações, limites e validação
├── rules/           lobby, hand (início e fim da mão), turn (ordem da vez), play, draw,
│                    playEffect (efeitos da jogada), lastCard ("SUN!"/"Pegou!"), timeout,
│                    connection, pause, deck (compras),
│                    jumpIn (Corte), sevenZero (7 e 0 e Troca de Deck), challenge (Desafio do +4),
│                    chain (Espelho e Sequência: várias cartas na mesma jogada),
│                    restore (migração de anfitrião: restoreUnoGame e restoreHand),
│                    devTools (sala de admin: dar uma carta escolhida)
└── testing/         utilitários de teste, como `rigged` (monta uma mão com cartas escolhidas)
```

## Garantias testadas

Além dos testes de cada regra, `uno.simulation.test.ts` joga **60 partidas completas** (2 a 10 jogadores, com
combinações das 7 regras da casa) com eventos aleatórios (quedas, prazos, "SUN!", "Pegou!", gente entrando e
saindo, cortes, trocas de mão, desafios do +4, espelhos, sequências de +2/+4 e migrações de anfitrião com mãos
verdadeiras e inventadas) e
confere a cada passo que:

- as 110 cartas existem exatamente uma vez (mãos + monte + descarte);
- o jogador da vez está na mão e conectado (ou na folga de quem caiu);
- o sentido é 1 ou −1, a cor é válida e o acúmulo nunca é negativo (sem a regra Acumular, só fica pendente o +4
  à espera de desafio);
- a última jogada termina na carta do topo;
- quem espera a próxima mão não tem cartas;
- toda partida termina.

## Regras da casa

As sete regras da seção 2.4 do plano, escolhidas pelo anfitrião no lobby:

| Regra                 | Padrão    | Onde                 | Resumo                                                                                                                        |
| --------------------- | --------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Acumular (RUC-1)      | ligada    | `rules/play.ts`      | +2 sobre +2, +4 sobre +2 ou +4; quem não responde compra o total.                                                             |
| Comprar até poder     | ligada    | `rules/deck.ts`      | Compra até sair uma carta que serve.                                                                                          |
| Corte (RUC-3)         | desligada | `rules/jumpIn.ts`    | Carta idêntica à do topo (sem coringas) entra fora da vez; a vez segue de quem cortou.                                        |
| 7 e 0 (RUC-4)         | desligada | `rules/sevenZero.ts` | 7 troca de mão com o alvo escolhido; 0 passa todas as mãos no sentido do jogo.                                                |
| Desafio do +4 (RUC-5) | desligada | `rules/challenge.ts` | +4 ilegal (tinha a cor da mesa): quem jogou compra 4. Legal: quem desafiou compra o acúmulo + 2. Desafiar encerra o acúmulo.  |
| Espelho (RUC-6)       | desligada | `rules/chain.ts`     | Cartas que combinam com a anterior (mesma cor, número ou símbolo; sem coringas) vão juntas; cada efeito conta (`playEffect`). |
| Sequência (RUC-7)     | desligada | `rules/chain.ts`     | +2 e +4 de qualquer cor se combinam: vários na mesma jogada e, com Acumular, +2 sobre +4.                                     |
