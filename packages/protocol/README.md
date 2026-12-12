# @cah/protocol — Contrato da rede

**Camada 1.** Define **todas** as mensagens entre anfitrião e jogadores, validadas com zod,
e a interface `GameSession` que a interface (React) usa.

## Mensagens

| Direção             | Tipo             | Conteúdo                                                    |
| ------------------- | ---------------- | ----------------------------------------------------------- |
| jogador → anfitrião | `hello`          | identidade: `playerId`, `token` secreto, `name`             |
| jogador → anfitrião | `intent`         | jogada: `playCards`, `revealNext`, `chooseWinner`           |
| jogador → anfitrião | `setSkin`        | aparência do boneco (ao entrar e ao salvar o editor)        |
| jogador → anfitrião | `presence`       | o que ele está fazendo: olhar, cartas na mão, carta em foco |
| jogador → anfitrião | `leave`          | saída voluntária                                            |
| anfitrião → jogador | `welcome`        | entrada aceita (com o `playerId` definitivo)                |
| anfitrião → jogador | `rejected`       | motivo: sala cheia, nome em uso, versão diferente, expulso… |
| anfitrião → jogador | `state`          | a **visão** do jogador + relógio do anfitrião               |
| anfitrião → jogador | `intentRejected` | código do erro da jogada                                    |
| anfitrião → jogador | `skin`           | aparência de um jogador (`playerId` + skin)                 |
| anfitrião → jogador | `presence`       | presença de outro jogador (`playerId` + presença)           |

Toda mensagem leva `v: PROTOCOL_VERSION`. **Mudou o formato? Aumente a versão**: assim, quem está
com o site desatualizado recebe "version-mismatch" em vez de um erro estranho.

## Regras

- O autor de uma jogada **nunca** vai na mensagem: o anfitrião deduz pela conexão.
- `parseClientMessage` / `parseHostMessage` validam tudo o que chega antes do uso.
- A skin vai em mensagens próprias, **fora** do `state`: ela pode ter uma foto, e o `state` é enviado a cada jogada.
- A presença (`lookX`/`lookY` de -1 a 1, `hands` e `hover`) também fica fora do `state`: muda várias vezes por
  segundo, só serve para animar os bonecos e **não** notifica o `subscribe` (lê-se com `readPresence()` a cada quadro).
- Os schemas usam os tipos do motor (`satisfies` / anotação), então o TypeScript avisa se ficarem desatualizados.

## `GameSession` (session.ts)

A interface só conhece `GameSession` (`getSnapshot`, `subscribe`, `send`, `setSkin`, `setPresence`,
`readPresence`, `leave`), sem saber se a partida roda no próprio navegador (`HostSession`, que tem
também `command`) ou em outro.
