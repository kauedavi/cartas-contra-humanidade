# Última Carta — Plano de implementação do segundo jogo

> Versão 1 · 13/12/2026 · Segundo jogo da mesma sala 3D, **sem fins comerciais**.
> Jogo de descarte no estilo do Uno, com **nome, cartas e visual próprios**. As regras vêm da família
> de jogos tradicionais de descarte (Mau-Mau, Crazy Eights). Leia antes: [requisitos.md](requisitos.md) e [AGENTS.md](../AGENTS.md).

---

## 1. Visão geral

**Última Carta** é um jogo de 2 a 10 jogadores. Cada jogador começa com 7 cartas. Na sua vez, ele descarta uma carta
que combine **na cor, no número ou no símbolo** com a carta do topo da mesa, ou compra uma carta. Vence quem ficar
sem cartas primeiro. Cartas especiais pulam a vez, invertem o sentido, fazem o próximo comprar e trocam a cor.

Tudo o que já existe e não depende do jogo continua igual: sala por código, P2P, reconexão, migração de anfitrião,
bonecos, skins, emotes, chat, sons, o quarto 3D e a qualidade gráfica. O que muda é o **motor de regras**, o
**formato das jogadas** na rede e a **tela da partida**.

> **Nome provisório.** "Última Carta" e o grito "ÚLTIMA!" podem ser trocados (alternativas: _Zerou!_, _Descarta!_,
> _Mão Vazia_). Decida na etapa U0. O nome, as cores e o desenho das cartas devem ser **próprios**: não use o nome
> "UNO", o logotipo ou a arte das cartas oficiais.

### Glossário

| Termo                | Significado                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| **Monte de compra**  | Cartas viradas para baixo. Quando acaba, o descarte (menos o topo) é reembaralhado e vira o monte.   |
| **Descarte**         | Pilha no centro da mesa. Só a carta do topo importa para a regra.                                    |
| **Cor atual**        | A cor que vale agora. Normalmente é a do topo; depois de um coringa, é a cor que o jogador escolheu. |
| **Vez**              | Só um jogador joga por vez. A vez anda no **sentido** atual (horário ou anti-horário).               |
| **Mão (rodada)**     | Do embaralhar até alguém ficar sem cartas. Uma partida pode ter uma ou várias mãos (ver pontuação).  |
| **"ÚLTIMA!"**        | Aviso obrigatório de quem fica com uma carta só. Quem esquece e é pego compra 2.                     |
| **Anfitrião (host)** | Igual ao CAH: o navegador que guarda o estado oficial. Papel técnico, sem relação com a vez.         |

---

## 2. Regras do jogo

### 2.1 O baralho (108 cartas)

| Tipo           | Quantidade por cor | Total | Efeito                                                               |
| -------------- | ------------------ | ----- | -------------------------------------------------------------------- |
| Número 0       | 1                  | 4     | —                                                                    |
| Números 1 a 9  | 2 de cada          | 72    | —                                                                    |
| **Pular**      | 2                  | 8     | O próximo jogador perde a vez.                                       |
| **Inverter**   | 2                  | 8     | Inverte o sentido. Com 2 jogadores, funciona como Pular.             |
| **+2**         | 2                  | 8     | O próximo compra 2 e perde a vez.                                    |
| **Coringa**    | (sem cor)          | 4     | Quem joga escolhe a cor atual. Pode ser jogado sobre qualquer carta. |
| **Coringa +4** | (sem cor)          | 4     | Escolhe a cor; o próximo compra 4 e perde a vez.                     |

Quatro cores. **Escolha cores e nomes próprios** na etapa U0 (ex.: tons do quarto gamer: neon rosa, ciano, lima e
laranja). Cada cópia física tem um **id único** (ex.: `rosa-7-b`), porque o baralho tem cartas repetidas e o motor
precisa saber exatamente qual cópia está em cada mão (isso é essencial para a migração, seção 4.4).

O baralho é **gerado em código** pelo motor (não há arquivo de dados nem licença de terceiros).

### 2.2 Regras base

| ID    | Requisito                                                                                                                                                                                                             |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RU-01 | De **2 a 10** jogadores. Cada um recebe **7 cartas**.                                                                                                                                                                 |
| RU-02 | A primeira carta do monte vai para o descarte. Se não for um número, volta ao monte e outra é virada (simplificação: a primeira carta nunca tem efeito).                                                              |
| RU-03 | Quem começa é sorteado na primeira mão; nas seguintes, começa o jogador depois de quem venceu a anterior. O sentido inicial é o horário.                                                                              |
| RU-04 | Na sua vez, o jogador **descarta uma carta válida**: mesma cor que a cor atual, mesmo número ou mesmo símbolo do topo, ou um coringa.                                                                                 |
| RU-05 | Ao jogar um coringa, o jogador **escolhe a cor na mesma jogada** (a interface pergunta antes de enviar).                                                                                                              |
| RU-06 | Se não quiser ou não puder jogar, **compra 1 carta**. Se a carta comprada for válida, pode jogá-la na hora; senão (ou se preferir), **passa a vez**.                                                                  |
| RU-07 | Efeitos de Pular, Inverter, +2 e +4 conforme a tabela 2.1. Quem compra por +2/+4 perde a vez.                                                                                                                         |
| RU-08 | **"ÚLTIMA!"**: ao ficar com 1 carta, o jogador precisa apertar "ÚLTIMA!". Se outro jogador apertar **"Pegou!"** antes do próximo jogador agir, o esquecido compra **2 cartas**.                                       |
| RU-09 | **Tempo por vez** (configurável). Ao estourar: o sistema compra 1 carta pelo jogador e passa a vez. Se faltava escolher a cor de um coringa, a cor é sorteada.                                                        |
| RU-10 | Monte vazio: o descarte, menos a carta do topo, é reembaralhado. Se mesmo assim não houver cartas, quem precisaria comprar não compra (a partida não trava).                                                          |
| RU-11 | A mão acaba quando alguém descarta a última carta. Se a última carta for +2/+4, o próximo compra mesmo assim (conta para os pontos).                                                                                  |
| RU-12 | **Pontuação** (configurável): _Mão única_ (quem zera vence a partida) ou _Pontos_ (quem zera soma as cartas dos outros: número = valor, Pular/Inverter/+2 = 20, coringas = 50; vence quem chegar à meta, padrão 500). |

### 2.3 Configurações do anfitrião

| Opção          | Padrão           | Valores                  |
| -------------- | ---------------- | ------------------------ |
| Pontuação      | Pontos           | Mão única / Pontos       |
| Meta de pontos | 500              | 100 a 1000, de 50 em 50  |
| Tempo por vez  | 30 s             | 10 a 120 s, ou desligado |
| Regras da casa | Todas desligadas | Caixinhas da seção 2.4   |

### 2.4 Regras da casa (segunda prioridade, etapa U6)

| ID    | Regra                 | Comportamento                                                                                                                               |
| ----- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| RUC-1 | **Acumular**          | Quem recebe +2 pode responder com outro +2 (e +4 com +4); a conta passa adiante até alguém não ter e comprar tudo.                          |
| RUC-2 | **Comprar até poder** | Em vez de comprar 1, o jogador compra até achar uma carta válida.                                                                           |
| RUC-3 | **Corte**             | Quem tiver uma carta **idêntica** (cor e número) à do topo pode jogá-la fora da vez; a vez passa a seguir dele.                             |
| RUC-4 | **7 e 0**             | Jogar um 7 troca de mão com um jogador escolhido; jogar um 0 passa todas as mãos no sentido do jogo.                                        |
| RUC-5 | **Desafio do +4**     | O +4 só é legal sem carta da cor atual. O alvo pode desafiar: se o +4 era ilegal, quem jogou compra 4; se era legal, o desafiante compra 6. |

### 2.5 Conexão (adaptando RF-05 a RF-07)

| ID    | Requisito                                                                                                                                              |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RU-20 | **Entrar no meio**: o novo jogador assiste e entra **na próxima mão**, recebendo 7 cartas.                                                             |
| RU-21 | **Queda**: a mão e os pontos ficam guardados. Na vez de quem está desconectado, o anfitrião **pula** a vez dele automaticamente (sem esperar o prazo). |
| RU-22 | Se cair **durante a própria vez**, o jogador tem uma folga curta (10 s) para voltar; depois a vez é pulada.                                            |
| RU-23 | Com menos de 2 jogadores conectados, a partida pausa (`waitingForPlayers`), como no CAH.                                                               |
| RU-24 | **Migração** (RF-07): "Assumir controle" funciona igual. A vez de quem estava jogando recomeça (o prazo zera). Ver seção 4.4.                          |

### 2.6 O que cada jogador vê (privacidade)

- A **própria mão** completa.
- Dos outros: nome, pontos, **quantidade de cartas**, se está conectado e se já avisou "ÚLTIMA!".
- A carta do topo, a cor atual, o sentido, de quem é a vez, o prazo e quantas cartas restam no monte.
- **Nunca** a ordem do monte nem as mãos dos outros. A visão é montada pelo motor (`getPlayerView`), como no CAH.

---

## 3. Experiência na mesa (2D e 3D)

| ID     | Requisito                                                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RUV-1  | **Mão em leque** (reaproveita `fanLayout`). A mão pode passar de 20 cartas: o leque comprime e, no 2D, a barra rola na horizontal.                                       |
| RUV-2  | Cartas válidas ficam destacadas; as inválidas ficam opacas e não podem ser enviadas (o anfitrião confere mesmo assim).                                                   |
| RUV-3  | Coringa: ao clicar, abre a escolha das 4 cores antes de enviar. Teclado: setas + Enter; Esc cancela.                                                                     |
| RUV-4  | Centro da mesa: monte de compra (clicável na sua vez) e descarte, com as últimas cartas levemente giradas para dar volume.                                               |
| RUV-5  | Indicador de **vez** (anel ou luz no boneco da vez) e de **sentido** (setas girando em volta da mesa, invertem com animação).                                            |
| RUV-6  | Cor atual visível sem depender só da cor: ícone ou padrão por cor (acessibilidade para daltônicos).                                                                      |
| RUV-7  | Botão **"ÚLTIMA!"** grande quando você tem 2 cartas na sua vez ou 1 carta; botão **"Pegou!"** para os outros enquanto a janela estiver aberta. O boneco grita com balão. |
| RUV-8  | Cenas: +4 e Inverter têm efeito curto (carta voando com brilho, setas girando). Fim da mão: contagem de pontos carta a carta.                                            |
| RUV-9  | **2 jogadores**: a mesa precisa de um arranjo de 2 lugares (hoje `scene/seating.ts` vai de 3 a 10).                                                                      |
| RUV-10 | Sons novos: comprar, pular, inverter, +2/+4, "ÚLTIMA!", "Pegou!" e vitória da mão. Música e volume reaproveitados.                                                       |

Atalhos: **C** compra, **P** passa (depois de comprar), **U** grita "ÚLTIMA!". O **E** continua sendo a roda de emotes.

---

## 4. Arquitetura

### 4.1 Camadas com dois jogos

```
camada 3   apps/web            features/match (CAH) · features/uno-match (novo) · lobby/home com escolha do jogo
camada 2   packages/host       anfitrião genérico + adaptadores (cahGame, unoGame)
           packages/client     sem mudança de lógica (só os tipos da visão)
camada 1   packages/protocol   envelope comum + schemas por jogo (games/cah.ts, games/uno.ts)
           net · cards · customization   sem mudança
camada 0   packages/game-kit (novo)   peças comuns: random, pile, result
           packages/engine (CAH)  ·  packages/engine-uno (novo)
```

Regras de dependência (atualizar `eslint.config.js`):

- `game-kit` não importa nada do projeto. `engine` e `engine-uno` só importam `@cah/game-kit`.
- `engine-uno` **não** importa `engine` (e vice-versa).
- `host` importa os dois motores; `protocol` importa os dois motores (para os tipos e constantes, como já faz).

### 4.2 Peças comuns (`packages/game-kit`)

Mover do `engine` atual, sem mudar o comportamento:

- `random.ts` (`RandomSource`, `shuffle`, `createSeededRandom`) e `pile.ts` (`Pile`, `drawCards`, `discardCards`).
- Um `Result<S, E>` genérico (`ok`/`fail`) que os dois motores usam com os próprios tipos de estado e erro.

O `engine` passa a reexportar essas peças pelo seu `index.ts`, para o resto do código não mudar. Os testes do CAH
precisam continuar passando **sem alteração** (é a prova de que a extração não quebrou nada).

### 4.3 Motor `packages/engine-uno`

Puro, como o do CAH: sem `Date.now`, sem `Math.random` escondido, estado imutável, uniões discriminadas.

```ts
type CardColor = 'pink' | 'cyan' | 'lime' | 'orange'; // nomes definitivos na etapa U0

type UnoCard =
  | {
      readonly id: CardId;
      readonly kind: 'number';
      readonly color: CardColor;
      readonly value: number;
    }
  | {
      readonly id: CardId;
      readonly kind: 'skip' | 'reverse' | 'drawTwo';
      readonly color: CardColor;
    }
  | { readonly id: CardId; readonly kind: 'wild' | 'wildDrawFour' };

type Direction = 1 | -1;

type Phase =
  | { readonly kind: 'lobby' }
  | { readonly kind: 'waitingForPlayers' }
  | {
      readonly kind: 'turn';
      readonly handNumber: number;
      readonly currentId: PlayerId;
      readonly direction: Direction;
      readonly color: CardColor;
      readonly deadline: number | null;
      /** Carta que o jogador acabou de comprar (só ela pode ser jogada agora), ou `null`. */
      readonly drawnCardId: CardId | null;
      /** Quem ficou com 1 carta e ainda pode ser pego por não avisar. */
      readonly lastCardRisk: PlayerId | null;
    }
  | { readonly kind: 'handOver'; readonly winnerId: PlayerId; readonly points: number }
  | { readonly kind: 'gameOver'; readonly winnerId: PlayerId };
```

Ações (`UnoAction`):

| Ação                                                                                       | Quem envia | Observação                                                      |
| ------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------- |
| `addPlayer`, `removePlayer`, `setConnected`, `updateSettings`, `startGame`, `resetToLobby` | anfitrião  | Mesmo papel do CAH.                                             |
| `playCard { cardId, color? }`                                                              | jogador    | `color` obrigatório para coringas e proibido nas outras.        |
| `drawCard`                                                                                 | jogador    | Uma vez por vez (sem RUC-2).                                    |
| `passTurn`                                                                                 | jogador    | Só depois de comprar.                                           |
| `callLastCard`                                                                             | jogador    | Com 2 cartas na própria vez, ou com 1 carta a qualquer momento. |
| `catchLastCard { targetId }`                                                               | jogador    | Só enquanto `lastCardRisk === targetId`.                        |
| `timeout`, `startNextHand`                                                                 | anfitrião  | Disparados pelos temporizadores.                                |
| `restoreHand { cardIds }`                                                                  | anfitrião  | Migração (seção 4.4).                                           |

Erros esperados (lista `UNO_ERRORS`, como `GAME_ERRORS`): `not-your-turn`, `card-not-in-hand`, `card-not-playable`,
`color-required`, `color-not-allowed`, `already-drew`, `must-draw-first`, `only-drawn-card`, `nothing-to-catch`,
`cannot-call-yet`, além dos de sala (`room-full`, `name-taken`, `not-enough-players`, `wrong-phase`...).

Funções exportadas: `createUnoGame(settings)`, `applyUnoAction(state, action, ctx)`, `getUnoPlayerView(state, id)`,
`restoreUnoGame(view, random)`, `isPlayable(card, top, color)` (a interface usa a mesma regra para destacar cartas),
constantes `UNO_MIN_PLAYERS = 2`, `UNO_MAX_PLAYERS = 10`, `UNO_HAND_SIZE = 7`, `UNO_DECK_SIZE = 108`.

### 4.4 Migração de anfitrião no Última Carta

O novo anfitrião só sabe o que estava na **visão dele**: a própria mão, o topo, a cor, o sentido, de quem era a vez,
os pontos e **quantas** cartas cada um tinha. Para reconstruir:

1. Recria o baralho completo (108 ids conhecidos) e tira a própria mão e a carta do topo.
2. Todas as outras cartas vão para um **monte provisório** embaralhado (o descarte antigo se perde, sem problema).
3. Cada jogador que volta envia a mão no `hello` (como no CAH). O motor aceita **só cartas que ainda estão no monte**
   e **no máximo a quantidade que a visão mostrava** para aquele jogador (impede alguém de "inventar" uma mão menor
   ou trocar por cartas melhores além do que tinha). Faltando cartas, completa comprando do monte.
4. Quem ainda não voltou fica com a contagem antiga; a mão é preenchida quando voltar. Se não voltar até a próxima
   mão, as cartas dele simplesmente não existem mais (ficam no monte).
5. A vez de quem estava jogando recomeça do zero (sem carta comprada pendente, prazo novo).

### 4.5 Anfitrião genérico (`packages/host`)

Hoje o `game-host.ts` importa `applyAction`, `createGame`, `getPlayerView` e `restoreGame` do CAH, e o
`phase-timers.ts` conhece as fases do CAH. A mudança é criar um **adaptador de jogo**:

```ts
interface GameAdapter<State, Action, View, Intent> {
  readonly kind: GameKind; // 'cah' | 'uno'
  create(settings: unknown, host: { playerId: PlayerId; name: string }, ctx: ActionContext): State;
  restore(view: View, random: RandomSource): State;
  apply(state: State, action: Action, ctx: ActionContext): Result<State, string>;
  viewFor(state: State, playerId: PlayerId): View;
  /** Converte a intenção validada de um jogador na ação do motor. */
  actionFromIntent(playerId: PlayerId, intent: Intent): Action;
  /** Próxima ação automática (timeout, próxima rodada/mão) e quando dispará-la. */
  nextTimer(state: State, timing: HostTiming): TimerPlan | null;
  // ganchos usados pelo anfitrião: jogadores, fase de lobby, conexão, mão para migração
  players(state: State): readonly { id: PlayerId; name: string; connected: boolean }[];
  isInLobby(state: State): boolean;
  connectionAction(playerId: PlayerId, connected: boolean): Action;
  // ...
}
```

`createGameHost` passa a receber o adaptador (`cahGame` ou `unoGame`). O registro de jogadores, os tokens, o chat,
as skins, a presença, o limite de frequência e a remoção no lobby ficam **iguais** para os dois jogos.

### 4.6 Protocolo

- O `welcome` passa a dizer o jogo da sala: `{ type: 'welcome', playerId, hostId, game: 'cah' | 'uno' }`.
- Intenções e visões ganham o campo `game` e viram uniões discriminadas:
  `intent: { game: 'cah', ... } | { game: 'uno', ... }` e `view: { game: 'cah', ... } | { game: 'uno', ... }`.
  O anfitrião recusa intenção de outro jogo (`intentRejected`).
- `hello.hand` aceita até **108** ids (uma mão de Última Carta pode crescer muito); a validação por jogo fica no motor.
- Schemas do Uno em `protocol/src/schemas/uno.ts`, com `satisfies z.ZodType<...>` contra os tipos do motor, e testes
  do que é aceito e recusado (cor inválida, coringa sem cor, mão gigante, `value` fora de 0–9...).
- `SessionSnapshot.view` e `lastError` passam a usar a união dos dois jogos.
- **Aumentar `PROTOCOL_VERSION`** (para 8). Todos precisam recarregar depois de publicar.

### 4.7 Interface (`apps/web`)

| Onde                               | O que muda                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `features/home`                    | "Criar sala" pergunta o jogo (dois cartões: Cartas Contra a Humanidade / Última Carta).                             |
| `shared/session/startSession.ts`   | `hostRoom(name, game)`; o código da sala é o mesmo para os dois jogos; o jogo vem no `welcome`.                     |
| `features/lobby`                   | Lista de jogadores igual. Painel de regras dividido em `CahSettings` e `UnoSettings`. Mínimo de jogadores por jogo. |
| `features/uno-match` (nova)        | Tela da partida 2D e 3D, hooks (`usePlayableCards`, `useColorPicker`, `useLastCardCall`, sons).                     |
| `app/App.tsx`                      | Escolhe `MatchScreen` ou `UnoMatchScreen` pelo `view.game`. Uma feature não importa a outra.                        |
| `scene/`                           | `unoCardTexture.ts` (desenho das cartas em canvas, visual próprio), monte/descarte, setas de sentido, 2 lugares.    |
| `shared/`                          | O que as duas telas usam: leque (`fanLayout`), contagem regressiva, toast de erro, barra do topo.                   |
| `features/credits`                 | Linha "Última Carta: regras de jogos tradicionais de descarte, cartas e visual criados para este projeto".          |
| Textos (`shared/text/messages.ts`) | Mensagens dos erros novos em português.                                                                             |

Peças da pasta `features/match` que as duas telas vão usar (leque, `useCountdown`, `ErrorToast`, `TopBar`,
`Scoreboard`, `usePresence`) precisam **descer para `shared/`** antes, porque uma feature não importa outra.

---

## 5. Testes

- **engine-uno** (regra nova sempre com teste, `createSeededRandom`): validade de jogada, cada carta especial,
  Inverter com 2 jogadores, compra e "jogar a comprada", janela do "ÚLTIMA!", prazo estourado, monte vazio,
  pontuação, entrada no meio, queda na própria vez, migração com mão inventada (recusada).
- **Simulação** (`uno.simulation.test.ts`, como a do CAH): milhares de partidas aleatórias conferindo invariantes:
  as **108 cartas sempre existem exatamente uma vez** (mãos + monte + descarte), há sempre um jogador da vez
  ativo e conectado, o sentido é 1 ou −1, ninguém tem mão negativa, a partida sempre termina.
- **protocol**: aceitos e recusados para cada mensagem nova.
- **host**: os testes atuais do CAH continuam passando com o adaptador; novos testes do Uno com o transporte em
  memória (`net/memory.ts`): vez pulada de quem caiu, "Pegou!" de dois jogadores ao mesmo tempo (vale o primeiro),
  privacidade (ninguém recebe a mão de outro).
- **web**: hooks de apresentação (`usePlayableCards`, escolha de cor, layout da mesa com 2 lugares).
- **E2E** (como os fluxos da etapa 9): partida 2D completa com 4 jogadores, 10 jogadores, F5 no meio da vez,
  migração na vez de outro jogador, build de produção no subcaminho do Pages.

---

## 6. Plano de etapas

Cada etapa termina com `npm run check` passando e algo **jogável ou testável**. Ordem pensada para nunca quebrar
o CAH: a refatoração vem antes, sozinha.

| #   | Etapa                         | Entregável                                                                                                                                                                     | Tamanho |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| U0  | **Decisões**                  | Nome final, nomes e cores das 4 cores, desenho das cartas (rascunho), confirmar regras e padrões da seção 2.                                                                   | Pequena |
| U1  | **Base comum** (refatoração)  | `game-kit` extraído, adaptador no `host`, `game` no protocolo (só com o CAH), peças comuns de `features/match` em `shared/`. **O CAH funciona igual**, mesmos testes passando. | Média   |
| U2  | **Motor do Última Carta**     | `engine-uno` com regras base (RU-01 a RU-12), testes e simulação. Sem rede e sem tela.                                                                                         | Média   |
| U3  | **Rede**                      | Schemas do Uno, adaptador `unoGame`, temporizadores da vez, pular desconectados, entrada no meio. Testes com transporte em memória. `PROTOCOL_VERSION` 8.                      | Média   |
| U4  | **Protótipo 2D** ⭐           | Escolha do jogo ao criar sala, regras no lobby, **partida completa em 2D**. Primeiro teste com os amigos.                                                                      | Média   |
| U5  | **Mesa 3D**                   | Cartas 3D com o visual próprio, monte e descarte, indicador de vez e sentido, mesa de 2 lugares, cenas curtas, sons novos.                                                     | Grande  |
| U6  | **Regras da casa + migração** | RUC-1 a RUC-5 e "Assumir controle" (seção 4.4). Até aqui, uma queda do anfitrião numa partida de Última Carta volta ao lobby.                                                  | Média   |
| U7  | **Polimento**                 | Créditos, README, textos, acessibilidade (cores com ícone), E2E com 10 jogadores e build de produção.                                                                          | Pequena |

Comparação com o projeto original: U2 + U3 + U4 equivalem às etapas 1 a 3 do CAH, mas mais rápidas, porque rede,
sessão, reconexão e lobby já existem. Não há equivalente às etapas 5 a 7 (boneco, social, quarto): já estão prontas.

---

## 7. Riscos e cuidados

| Risco                                                        | Cuidado                                                                                                |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| A refatoração da U1 quebrar o CAH                            | Fazer a U1 sozinha, sem nada do Uno, e só seguir com todos os testes e fluxos E2E da etapa 9 passando. |
| Jogo de vez única trava se alguém some                       | RU-21/RU-22 (pular desconectado) + prazo por vez ligado por padrão.                                    |
| Corrida no "Pegou!" e no "ÚLTIMA!"                           | O anfitrião decide pela ordem de chegada; o motor fecha a janela na primeira ação válida.              |
| Mãos muito grandes (20+ cartas)                              | Leque comprimido, rolagem no 2D, `hello.hand` até 108, schemas sem limite de 10.                       |
| Mesa com 2 jogadores                                         | Arranjo próprio em `seating.ts` (frente a frente) e câmera ajustada.                                   |
| Daltonismo                                                   | Cada cor com ícone/padrão próprio, não só a cor.                                                       |
| Versões diferentes do site entre amigos                      | `PROTOCOL_VERSION` 8 avisa "versão diferente"; pedir Ctrl + F5 a todos após publicar.                  |
| Nome do repositório e da página ("cartas-contra-humanidade") | Pode continuar; se quiser, renomear depois para algo como "mesa-de-cartas" (muda a URL do Pages).      |
