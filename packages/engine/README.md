# @cah/engine — Regras do jogo

**Camada 0 (núcleo).** Só depende do `@cah/game-kit` (aleatoriedade, montes e `Result`, comuns aos motores),
nunca de React, rede ou navegador. As peças do game-kit são reexportadas pelo `index.ts`.

## Como funciona

O motor é uma **função pura**: recebe o estado atual + uma ação e devolve o novo estado, ou o motivo da recusa.

```ts
import { applyAction, createGame, getPlayerView } from '@cah/engine';

let state = createGame([BR_BASE_DECK]); // fase "lobby"
const ctx = { now: Date.now(), random: Math.random }; // relógio e sorte vêm de fora

const result = applyAction(state, { type: 'addPlayer', playerId: 'p1', name: 'Ana' }, ctx);
if (result.ok) state = result.state;
else console.warn(result.error); // ex.: 'name-taken', 'room-full'...

const view = getPlayerView(state, 'p1'); // o que a Ana pode ver (sem a mão dos outros)
```

Quem chama o motor é o **anfitrião** (`@cah/host`). Os jogadores nunca alteram o estado diretamente.

## Fases da partida

```
 lobby ──startGame──► playing ──todos jogaram / timeout──► judging ──chooseWinner / timeout──► roundOver
   ▲                    ▲  │                                  │                                   │
   │                    │  └─ Czar caiu: rodada recomeça ◄────┘                                   │
   │                    └──────────────────────────── startNextRound ◄────────────────────────────┤
   │                                                                                               │
   └──────────── resetToLobby ◄──── gameOver ◄──── (alguém atingiu a meta de pontos) ◄─────────────┘

 waitingForPlayers: menos de 3 conectados. Volta a "playing" quando alguém entra ou reconecta.
```

## Ações

| Ação             | Quem envia | O que faz                                                                     |
| ---------------- | ---------- | ----------------------------------------------------------------------------- |
| `addPlayer`      | anfitrião  | Entra no lobby (ativo) ou no meio da partida (espera a próxima rodada).       |
| `removePlayer`   | anfitrião  | Saída definitiva. As cartas vão para o descarte.                              |
| `setConnected`   | anfitrião  | Queda ou volta de conexão. Mão e pontos são mantidos.                         |
| `updateSettings` | anfitrião  | Altera as configurações (só no lobby).                                        |
| `startGame`      | anfitrião  | Embaralha, distribui 10 cartas e começa a rodada 1 (mínimo 3 jogadores).      |
| `playCards`      | jogador    | Joga 1 a 3 cartas, na ordem de leitura.                                       |
| `revealNext`     | Czar       | Revela a próxima resposta.                                                    |
| `chooseWinner`   | Czar       | Escolhe a resposta pela **posição** (as respostas são anônimas).              |
| `timeout`        | anfitrião  | O prazo acabou: joga cartas aleatórias pelos atrasados ou escolhe ao acaso.   |
| `startNextRound` | anfitrião  | Sai da tela de resultado e começa a próxima rodada.                           |
| `resetToLobby`   | anfitrião  | Nova partida com os mesmos jogadores e configurações.                         |
| `grantCard`      | admin      | Só na sala de testes (`ADM23`): põe uma carta branca livre na mão de alguém.  |
| `stackBlackCard` | admin      | Só na sala de testes: a carta preta escolhida é a pergunta da próxima rodada. |

## Arquivos

```
src/
├── game.ts          applyAction: despacha cada ação para a sua regra
├── state.ts         GameState, Phase, Round, createGame
├── actions.ts       todas as ações possíveis
├── result.ts        ActionResult e os códigos de erro (GameError)
├── views.ts         getPlayerView: o que cada jogador pode ver
├── players.ts       Player e utilitários
├── cards.ts         tipos de carta + fillBlackCard (monta a frase)
├── settings.ts      configurações, limites e validação
├── rules/           uma regra por arquivo: lobby, round, czar, play, judge, connection, timeout;
│                    devTools (ferramentas da sala de admin: dar carta, escolher a próxima pergunta)
└── testing/         utilitários de teste (não exportados)
```

## Garantias testadas

Além dos testes de cada regra, `game.simulation.test.ts` joga **30 partidas completas** com eventos aleatórios
(quedas, reconexões, prazos estourados, gente entrando e saindo) e confere a cada passo que:

- nenhuma carta some nem é duplicada;
- ninguém tem mais de 10 cartas;
- o Czar nunca joga;
- a pontuação nunca passa da meta;
- toda partida termina.
