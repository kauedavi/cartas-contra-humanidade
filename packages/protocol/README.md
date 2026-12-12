# @cah/protocol — Contrato da rede

**Camada 1.** Define **todas** as mensagens trocadas entre anfitrião e jogadores, com tipos e validação (zod).

- `PROTOCOL_VERSION`: aumente quando uma mensagem mudar de forma incompatível.
- `parseEnvelope`: valida qualquer dado recebido antes do uso.
- Etapa 2: mensagens de cada tipo (`join`, `play-cards`, `choose-winner`, `chat`, `emote`, `state`...).
