# @cah/net — Transporte P2P

**Camada 1.** Só transporta dados: não conhece regras nem interface.

- `Transport`: interface que o resto do jogo usa (enviar, receber, entrada e saída de pares).
- Etapa 2: implementação com **PeerJS** (WebRTC), códigos de sala, heartbeat e reconexão.
- Uma implementação em memória poderá ser usada nos testes do `host`.
