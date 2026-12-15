# @cah/host — O "servidor" do anfitrião

**Camada 2.** Roda no navegador de quem criou a sala e é a **autoridade** da partida.

```
net (conexão) ──► protocol (valida) ──► game-host ──► engine (aplica)
                                            │
                visão filtrada de cada um ◄─┘
```

| Arquivo             | O que faz                                                                             |
| ------------------- | ------------------------------------------------------------------------------------- |
| `game-host.ts`      | `createGameHost`: entrada, reconexão, saída, expulsão, jogadas e envio das visões.    |
| `game-adapter.ts`   | `GameAdapter`: o que o anfitrião precisa de cada jogo (estado, ações, visões...).     |
| `games/cah.ts`      | `cahGame({ decks })`: o adaptador do Cartas Contra a Humanidade.                      |
| `registry.ts`       | Liga cada jogador (id + token secreto) à conexão atual dele.                          |
| `phase-timers.ts`   | Agenda as ações automáticas que o adaptador pedir (estouro de tempo, próxima rodada). |
| `social-relay.ts`   | Chat e emotes: limpa o texto, limita a frequência e distribui a todos.                |
| `skin-sync.ts`      | Guarda a skin de cada jogador e a reenvia a todos só quando muda.                     |
| `presence-relay.ts` | Repassa a presença (olhar, mãos, carta em foco) de cada um para os outros.            |

## Um anfitrião, vários jogos

O `createGameHost` não conhece as regras de nenhum jogo: ele recebe um **adaptador** (`game`) e cuida só do
que é igual em todos (entrada, tokens, reconexão, chat, skins, presença, anti-spam, remoção no lobby).

```ts
createGameHost({ transport, game: cahGame({ decks: DECKS }), host: { playerId, name } });
```

O adaptador diz como criar e restaurar a partida, aplicar ações, montar a visão de cada jogador, converter
jogadas e comandos em ações do motor e qual é o próximo temporizador. O tempo do resultado da rodada
(`roundResultMs`, 7 s) e o prazo do lobby (`lobbyGraceMs`, 30 s) ficam em `HostTiming`.

## Skins

- Cada jogador envia a sua (`setSkin`) ao entrar; o anfitrião repassa (`skin`) a todos os conectados.
- Quem chega (ou reconecta) recebe as skins de todos logo após o `welcome`.
- Trocas seguidas são limitadas (4 de uma vez, depois uma a cada 4 s); a mesma skin não é reenviada.

## Presença

- Cada jogador envia a sua (`presence`) quando muda (no máximo ~7 por segundo); o anfitrião repassa aos outros.
- Quem chega (ou reconecta) recebe a presença de todos logo após o `welcome`. Quem sai é esquecido.
- Não entra no estado da partida nem dispara renderização: a mesa 3D lê com `readPresence()` a cada quadro.

O anti-spam geral (rajada de até 30 mensagens, depois 15 por segundo por conexão) usa o
`createRateLimiter` do `@cah/protocol`.

## Chat e emotes

- Cada jogador tem seu limite (chat: 4 seguidas, depois 1 a cada 2 s; emotes: 3 seguidos, depois 1 a
  cada 2,5 s). O limite é por jogador, não por conexão: reconectar não zera.
- O anfitrião guarda as últimas 50 mensagens e as envia (`chatHistory`) logo após o `welcome`.
- Mensagem e emote vão para todos, inclusive para quem enviou.

## Regras de entrada e reconexão

- **Mesmo id + token certo:** reconecta no mesmo lugar (mão e pontos preservados).
- **Mesmo id + token errado:** recusado (`bad-token`). Ninguém "vira" outro jogador.
- **Id novo, mas com o nome de alguém desconectado:** recupera o lugar dessa pessoa (fechou a aba e voltou).
- **Mesma pessoa em outra aba:** a conexão antiga é encerrada (`replaced`).
- **No lobby**, quem cai e não volta em 30 s é removido. **Durante a partida**, o lugar fica guardado.

Testes de integração (`game-host.test.ts`) usam o `@cah/client` de verdade sobre a rede em memória.
