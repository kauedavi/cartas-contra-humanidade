# @cah/net — Transporte P2P

**Camada 1.** Só transporta dados: não conhece regras, mensagens do jogo nem interface.

| Arquivo          | O que faz                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| `transport.ts`   | Interfaces `HostTransport` (anfitrião) e `ClientTransport` (jogador), usadas pelo resto do jogo.  |
| `peer-host.ts`   | `createPeerHost`: cria a sala no servidor do PeerJS e aceita conexões WebRTC.                     |
| `peer-client.ts` | `connectToPeerHost`: conecta ao anfitrião, com **reconexão automática**.                          |
| `wire.ts`        | Formato interno, **heartbeat** (ping a cada 2 s; 8 s sem sinal = conexão morta) e **fatiamento**. |
| `room-code.ts`   | Códigos de sala de 5 caracteres, sem letras ambíguas (0/O, 1/I/L).                                |
| `memory.ts`      | `createMemoryNetwork`: rede falsa em memória para testes (com queda e reconexão simuladas).       |

## Como a conexão funciona

1. O anfitrião registra o id `cah-br-3d-<CÓDIGO>` no servidor gratuito do PeerJS (só para o "aperto de mão").
2. O jogador pede ao servidor para falar com esse id; os navegadores trocam endereços e abrem um canal **direto** (WebRTC).
3. Na mesma rede Wi-Fi, o canal usa o IP local: rápido e sem passar pela internet.
4. Se o servidor de sinalização cair durante a partida, **nada acontece** com quem já está conectado.

## Mensagens grandes

O canal JSON do PeerJS recusa mensagens com 16.300 bytes ou mais, e a skin com foto passa disso.
O `wire.ts` corta o JSON de mensagens grandes em fatias de 2.500 caracteres (`part`) e as junta do outro lado,
sem que o resto do jogo perceba. Fatias inválidas são descartadas; no máximo 120 fatias por mensagem.

## Status do jogador (`ClientTransport.status`)

`connecting` → `connected` ⇄ `reconnecting` → `closed` (motivo em `closeReason`:
`room-not-found`, `connection-lost`, `closed-by-client`, `unsupported`).
Tenta reconectar por até 90 s após uma queda.
