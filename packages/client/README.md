# @cah/client — O lado do jogador

**Camada 2.** `createRemoteSession`: conecta ao anfitrião (via `ClientTransport`), se identifica
a cada (re)conexão, envia jogadas e mantém a visão da partida atualizada.

Implementa a mesma interface `GameSession` do anfitrião, então a interface trata os dois casos igual.

- O status só vira `connected` depois do `welcome` do anfitrião.
- `clockOffsetMs` = relógio do anfitrião − relógio local, usado para mostrar os prazos certos.
- Envia a skin (`setSkin`) a cada `welcome` e guarda as skins recebidas em `snapshot.skins`.
- Envia a própria presença quando muda (e de novo a cada `welcome`) e guarda a dos outros em `readPresence()`.
- Se o anfitrião devolver outro `playerId` (lugar recuperado pelo nome), avisa por `onIdentityChange`.
