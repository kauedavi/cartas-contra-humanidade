# @cah/protocol — Contrato da rede

**Camada 1.** Define **todas** as mensagens entre anfitrião e jogadores, validadas com zod,
e a interface `GameSession` que a interface (React) usa.

## Mensagens

| Direção             | Tipo             | Conteúdo                                                    |
| ------------------- | ---------------- | ----------------------------------------------------------- |
| jogador → anfitrião | `hello`          | identidade: `playerId`, `token` secreto, `name`             |
| jogador → anfitrião | `intent`         | jogada do jogo da sala (`game: 'cah'`): `playCards`, etc.   |
| jogador → anfitrião | `setSkin`        | aparência do boneco (ao entrar e ao salvar o editor)        |
| jogador → anfitrião | `presence`       | o que ele está fazendo: olhar, cartas na mão, carta em foco |
| jogador → anfitrião | `chat`           | texto de uma mensagem do chat (até 200 caracteres)          |
| jogador → anfitrião | `emote`          | id do emote (catálogo em `@cah/customization`) + mira       |
| jogador → anfitrião | `leave`          | saída voluntária                                            |
| anfitrião → jogador | `welcome`        | entrada aceita (`playerId` definitivo, anfitrião e `game`)  |
| anfitrião → jogador | `rejected`       | motivo: sala cheia, nome em uso, versão diferente, expulso… |
| anfitrião → jogador | `state`          | a **visão** do jogador + relógio do anfitrião               |
| anfitrião → jogador | `intentRejected` | código do erro da jogada                                    |
| anfitrião → jogador | `skin`           | aparência de um jogador (`playerId` + skin)                 |
| anfitrião → jogador | `presence`       | presença de outro jogador (`playerId` + presença)           |
| anfitrião → jogador | `chat`           | mensagem nova (id, autor, nome, texto limpo, horário)       |
| anfitrião → jogador | `chatHistory`    | últimas 50 mensagens, para quem entra ou reconecta          |
| anfitrião → jogador | `emote`          | emote de um jogador (`playerId` + emote + mira)             |

Toda mensagem leva `v: PROTOCOL_VERSION`. **Mudou o formato? Aumente a versão**: assim, quem está
com o site desatualizado recebe "version-mismatch" em vez de um erro estranho.

## Jogos da sala

Uma sala roda um jogo só, escolhido ao criá-la. Por isso a visão (`state.view`) e a jogada (`intent`)
levam o campo `game`, e o `welcome` diz qual é o jogo. Os schemas ficam em `src/schemas/`:

| Arquivo     | O que tem                                                                                |
| ----------- | ---------------------------------------------------------------------------------------- |
| `common.ts` | `idSchema`, nome do jogador, horário: usados por todas as mensagens.                     |
| `cah.ts`    | Cartas, regras, visão (`CahView`) e jogadas (`CahIntent`) do Cartas Contra a Humanidade. |
| `games.ts`  | `GAME_KINDS` e as uniões de todos os jogos: `GameView`, `PlayerIntent` e `IntentError`.  |

Hoje só existe o CAH (`GAME_KINDS = ['cah']`). Um jogo novo entra com o seu arquivo e vira mais um membro
das uniões de `games.ts` (discriminadas por `game`).

## Regras

- O autor de uma jogada **nunca** vai na mensagem: o anfitrião deduz pela conexão.
- `parseClientMessage` / `parseHostMessage` validam tudo o que chega antes do uso.
- A skin vai em mensagens próprias, **fora** do `state`: ela pode ter uma foto, e o `state` é enviado a cada jogada.
- A presença (`lookX`/`lookY` de -1 a 1, `hands` e `hover`) também fica fora do `state`: muda várias vezes por
  segundo, só serve para animar os bonecos e **não** notifica o `subscribe` (lê-se com `readPresence()` a cada quadro).
- Chat e emotes também ficam fora do `state`. O anfitrião limpa o texto (`normalizeChatText`), carimba
  autor e horário e devolve a **todos, inclusive ao autor**. Os limites de frequência (`CHAT_RATE_LIMIT`,
  `EMOTE_RATE_LIMIT`) ficam aqui porque valem dos dois lados: o jogador confere antes de enviar (para
  avisar "calma!") e o anfitrião confere de novo ao receber (nunca confie na rede).
- A mira do emote (`aim`: `yaw` de -1,8 a 1,8 e `pitch` de -1,2 a 1,2, em radianos; `yaw` positivo = para a
  esquerda do boneco) diz para onde o boneco vira o corpo, a cabeça e o gesto (apontar, dedo do meio…).
  `FORWARD_AIM` é olhar reto para a frente.
- Os schemas usam os tipos do motor (`satisfies` / anotação), então o TypeScript avisa se ficarem desatualizados.

## `GameSession` (session.ts)

A interface só conhece `GameSession` (`getSnapshot`, `subscribe`, `send`, `setSkin`, `setPresence`,
`readPresence`, `sendChat`, `sendEmote`, `getChat`, `subscribeChat`, `onEmote`, `leave`), sem saber se a partida roda no próprio navegador (`HostSession`, que tem
também `command`) ou em outro.
