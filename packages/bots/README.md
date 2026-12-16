# @cah/bots — Jogadores automáticos

**Camada 2** (ao lado de `client`). Bots para a **sala de admin** (código `ADM23`), usada para testar o jogo
sozinho. Um bot é um jogador como outro qualquer: conecta ao anfitrião com uma `GameSession` e só
envia **intenções**. Quem decide se a jogada vale continua sendo o `host` com o motor.

- `chooseMove(view, random)`: a próxima jogada olhando só a visão do bot (`null` = nada a fazer).
  - **SUN** (`chooseUnoMove`): joga com lógica. Só tenta cartas válidas, guarda os coringas, escolhe a
    cor que mais tem e troca de mão com quem tem menos cartas. Junta cartas com o Espelho e a Sequência,
    grita "SUN!" e às vezes esquece (`UNO_BOT_HABITS`), para dar para testar o "Pegou!".
  - **CAH** (`chooseCahMove`): aleatório. Joga as cartas pedidas, revela e escolhe quando é o Czar e
    vota no estilo "Deus Está Morto".
- `createBot({ session, thinkingTime })`: liga o cérebro à sessão. A cada mudança na mesa, espera o
  tempo de pensar e decide de novo pela mesa daquele momento. Se uma jogada for recusada, tenta uma
  jogada segura (comprar ou passar) para não travar a mesa.

Os testes jogam partidas inteiras de bots pela rede em memória (`@cah/net`), com o anfitrião de verdade.
