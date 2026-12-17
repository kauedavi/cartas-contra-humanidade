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
| `updateSettings`                       | anfitrião  | Pontuação, meta, tempo por vez, regras da casa e pacotes de cartas (só no lobby).                        |
| `startGame`                            | anfitrião  | Embaralha, dá 7 cartas, vira uma carta numérica e sorteia quem começa.                                   |
| `playCard { cardId, color, targetId }` | jogador    | Descarta. `color` só nas cartas sem cor; `targetId` no 7 (regra 7 e 0), na Troca de Deck e nas cartas    |
|                                        |            | de pacote com alvo. Com o Corte, vale fora da vez.                                                       |
| `playCard { ..., chainIds }`           | jogador    | Espelho e Sequência: as cartas que vão junto, na ordem. A cor vale para a última carta.                  |
| `playCard { ..., giftIds }`            | jogador    | Presente de Grego: as cartas dadas ao alvo (exatamente `min(2, cartas que sobram − 1)`).                 |
| `drawCard`                             | jogador    | Compra 1 (ou até poder jogar; no Apagão Solar, sempre 1 às cegas) ou paga o acúmulo.                     |
| `passTurn`                             | jogador    | Guarda a carta comprada e passa.                                                                         |
| `callLastCard`                         | jogador    | "SUN!" (com 2 cartas na própria vez ou com 1; com Espelho/Sequência, também antes de jogar várias).      |
| `catchLastCard { targetId }`           | jogador    | "Pegou!": quem esqueceu o "SUN!" compra 2.                                                               |
| `challengeDrawFour`                    | jogador    | Desafia o +4 (ou o +10 do Supernova) recebido (regra Desafio do +4).                                     |
| `timeout`                              | anfitrião  | Prazo estourado: compra pelo jogador e passa (ou pula quem caiu).                                        |
| `expireEffects`                        | anfitrião  | O tempo do Telescópio acabou: a mão espiada deixa de aparecer (`nextEffectExpiry` diz quando).           |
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
├── cards.ts         cores, tipos de carta (base e pacotes), pontos e quanto cada carta faz comprar
├── packs.ts         o baralho: 110 cartas base + as dos pacotes ligados (gerado em código)
├── packRules.ts     números das regras dos pacotes (teto de 40, Congelar 2 vezes, Chuva 3...)
├── effects.ts       UnoEffect: os efeitos dos pacotes que ficam na mesa (Congelar, Escudo, Apagão...)
├── playable.ts      canPlayCard e canFollowInPlay: a regra de descarte (a interface e os bots usam
│                    a mesma) e o que pode ir junto numa jogada (Espelho e Sequência)
├── playContext.ts   PlayContext do motor (cor verdadeira) e da visão (cor escondida no Apagão)
├── players.ts       UnoPlayer e utilitários
├── settings.ts      configurações, limites e validação
├── rules/           lobby, hand (início e fim da mão), turn (ordem da vez), play, draw,
│                    playEffect (efeitos da jogada), lastCard ("SUN!"/"Pegou!"), timeout,
│                    connection, pause, deck (compras),
│                    jumpIn (Corte), sevenZero (7 e 0 e Troca de Deck), challenge (Desafio do +4),
│                    chain (Espelho e Sequência: várias cartas na mesma jogada),
│                    restore (migração de anfitrião: restoreUnoGame e restoreHand),
│                    devTools (sala de admin: dar uma carta escolhida),
│                    prepare (confere a jogada), resolve (põe a jogada na mesa),
│                    handoff (passa a vez: pulos, Escudo, Congelar, Mira, acúmulo, "uma volta"),
│                    resolution (a jogada sendo resolvida, com as anotações para a mesa),
│                    echo (Eco), targets (alvos), targetEffects e tableEffects (efeito de cada
│                    carta de pacote), packEffects (Cometa, Satélite, Constelação, trocas),
│                    expire (fim do Telescópio)
└── testing/         utilitários de teste, como `rigged` (monta uma mão com cartas escolhidas)
```

## Garantias testadas

Além dos testes de cada regra (os pacotes têm `eclipse.test.ts`, `supernova.test.ts` e `orbit.test.ts`),
`uno.simulation.test.ts` joga **90 partidas completas** (2 a 10 jogadores, com combinações das 7 regras da casa
e dos 3 pacotes) com eventos aleatórios (quedas, prazos, "SUN!", "Pegou!", gente entrando e saindo, cortes,
trocas de mão, desafios do +4, espelhos, sequências de compras, cartas de pacote com alvos e presentes, fim do
Telescópio e migrações de anfitrião com mãos verdadeiras e inventadas) e confere a cada passo que:

- as cartas do baralho (110, mais as dos pacotes ligados) existem exatamente uma vez (mãos + monte + descarte),
  e nenhuma carta de pacote desligado aparece;
- o jogador da vez está na mão e conectado (ou na folga de quem caiu);
- o sentido é 1 ou −1, a cor é válida e o acúmulo fica entre 0 e 40 (sem a regra Acumular e sem Eclipse nem
  Supernova, só fica pendente o +4 à espera de desafio), com a escada em +2, +4, +6 ou +10;
- os efeitos da mesa não se repetem, só mencionam quem está na mesa e têm contadores válidos; a Trava de Cor
  está sempre em quem tem a vez;
- ninguém recebe o que não pode ver: a cor do Apagão só vai para quem o jogou e o Telescópio, só para quem
  espiou;
- a última jogada termina na carta do topo;
- quem espera a próxima mão não tem cartas;
- toda partida termina.

## Regras da casa

As sete regras da seção 2.4 do plano, escolhidas pelo anfitrião no lobby:

| Regra                 | Padrão    | Onde                 | Resumo                                                                                                                        |
| --------------------- | --------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Acumular (RUC-1)      | ligada    | `playable.ts`        | +2 sobre +2, +4 sobre +2 ou +4 (com o Supernova, a escada +2 < +4 < +6 < +10); quem não responde compra o total.              |
| Comprar até poder     | ligada    | `rules/deck.ts`      | Compra até sair uma carta que serve.                                                                                          |
| Corte (RUC-3)         | desligada | `rules/jumpIn.ts`    | Carta idêntica à do topo (sem coringas) entra fora da vez; a vez segue de quem cortou.                                        |
| 7 e 0 (RUC-4)         | desligada | `rules/sevenZero.ts` | 7 troca de mão com o alvo escolhido; 0 passa todas as mãos no sentido do jogo.                                                |
| Desafio do +4 (RUC-5) | desligada | `rules/challenge.ts` | +4 ilegal (tinha a cor da mesa): quem jogou compra 4. Legal: quem desafiou compra o acúmulo + 2. Desafiar encerra o acúmulo.  |
| Espelho (RUC-6)       | desligada | `rules/chain.ts`     | Cartas que combinam com a anterior (mesma cor, número ou símbolo; sem coringas) vão juntas; cada efeito conta (`playEffect`). |
| Sequência (RUC-7)     | desligada | `rules/chain.ts`     | +2 e +4 de qualquer cor se combinam: vários na mesma jogada e, com Acumular, +2 sobre +4.                                     |

## Pacotes de cartas (seção 2.7)

O anfitrião liga os pacotes no lobby (`settings.packs`, todos desligados por padrão). As cartas são geradas em
código (`packs.ts`), com ids como `eclipse-reflect-pink` (colorida: uma por cor) e `supernova-blackHole-a`
(sem cor). Com os três pacotes o baralho tem 194 cartas (`UNO_MAX_DECK_SIZE`).

| Pacote    | Cartas | O que muda no motor                                                                                       |
| --------- | ------ | --------------------------------------------------------------------------------------------------------- |
| Eclipse   | 32     | Respostas ao acúmulo (Refletor, Desvio, Anular), alvos (Assalto, Presente, Telescópio, Mira), Eco, Trava. |
| Supernova | 29     | Escada +2 < +4 < +6 < +10 (teto de 40), Dobro, Congelar, Chuva, Buraco Negro, Erupção, Duelo, Imposto...  |
| Órbita    | 23     | Efeitos que ficam na mesa (`effects`): Satélite, Escudo, Gravidade, Sol Nascente, Cometa, Lua, Apagão...  |

Como uma jogada é resolvida (`rules/play.ts`):

1. **`prepare`** confere a jogada na ordem: vez, cartas que vão juntas (cartas com alvo ou de mesa não entram no
   Espelho), cor, alvo, presentes e, por fim, se a carta combina com a mesa (`canPlayCard` com o `PlayContext`).
   Durante o Apagão Solar, a carta que não combina não é erro: vira uma tentativa errada (`missBlackout`).
2. **`resolve`** descarta (a Erupção leva junto os números da cor dela), confere a Constelação, vira o sentido,
   faz as trocas de mão, passa o Cometa, aplica o efeito de cada carta (`targetEffects`, `tableEffects`), cobra o
   Satélite e passa a vez. Se a mão de quem jogou acabou, só as compras acontecem e a mão termina.
3. **`handoff`** passa a vez: anda pelos pulados (um Escudo em quem seria pulado para o ataque ali), pula quem
   está congelado ou na Mira (que paga o acúmulo sem responder), entrega o acúmulo à vítima (o Escudo o desfaz),
   encerra os efeitos de "uma volta" cujo dono ficou para trás e começa a vez (o Cometa faz comprar 1).

O que a mesa precisa mostrar de cada jogada (quem comprou, quem o Escudo protegeu, o Duelo, o Assalto...) fica em
`lastPlay.notes`. A visão (`views.ts`) esconde a cor do Apagão de quem não o jogou, manda a mão espiada só a
quem usou o Telescópio e mostra a todos as mãos abertas pela Mão Aberta.
