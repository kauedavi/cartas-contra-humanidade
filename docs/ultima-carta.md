# SUN — Plano de implementação do segundo jogo

> Versão 11 · 15/12/2026 (depois do plano: leque mais alto, cartas na mesa, aura da vez e a chama do acúmulo) · Segundo jogo da mesma sala 3D, **sem fins comerciais**.
> Jogo de descarte no estilo do Uno, com **nome, cartas e visual próprios**. As regras vêm da família
> de jogos tradicionais de descarte (Mau-Mau, Crazy Eights). Leia antes: [requisitos.md](requisitos.md) e [AGENTS.md](../AGENTS.md).

---

## 1. Visão geral

**SUN** é um jogo de 2 a 10 jogadores. Cada jogador começa com 7 cartas. Na sua vez, ele descarta uma carta
que combine **na cor, no número ou no símbolo** com a carta do topo da mesa, ou compra uma carta. Vence quem ficar
sem cartas primeiro. Cartas especiais pulam a vez, invertem o sentido, fazem o próximo comprar e trocam a cor.

Tudo o que já existe e não depende do jogo continua igual: sala por código, P2P, reconexão, migração de anfitrião,
bonecos, skins, emotes, chat, sons, o quarto 3D e a qualidade gráfica. O que muda é o **motor de regras**, o
**formato das jogadas** na rede e a **tela da partida**.

> O nome, as cores e o desenho das cartas são **próprios**: não use o nome "UNO", o logotipo nem copie a
> arte das cartas oficiais (são marca registrada e arte protegida da Mattel, e o site é público). As regras vêm de
> jogos tradicionais e podem ser iguais.

### 1.1 Decisões da etapa U0 (14/12/2026) ✅

| Assunto            | Decisão                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nome               | **SUN** (antes "Última Carta").                                                                                                                                                                          |
| Grito              | **"SUN!"**. Quem pega o esquecido aperta **"Pegou!"**.                                                                                                                                                   |
| Cores              | **Ciano, rosa, amarelo e roxo**, em tons neon, com um ícone cada (seção 2.1).                                                                                                                            |
| Desenho das cartas | Estilo neon: moldura escura, fundo com brilho e raios, lente diagonal com quebra em raio, raios (⚡) espalhados, sol facetado atrás do número e números com fonte angular própria (desenhada em código). |
| Regras da casa     | **Acumular** (RUC-1) e **Comprar até poder** (RUC-2) vêm **ligadas** por padrão; as outras, desligadas. Ver seção 2.4.                                                                                   |
| Regras base        | Seção 2 confirmada, com os padrões da seção 2.3.                                                                                                                                                         |
| Variantes fora     | "Só vence quem sobreviver até a próxima vez" e regras de reação/silêncio (bater na mesa) ficam **de fora** por enquanto.                                                                                 |

**Rascunho das cartas:** abra [rascunho-cartas.html](rascunho-cartas.html) no navegador. O desenho é feito em código
(canvas 500 × 700, proporção 5:7, a mesma das cartas do CAH) e será levado para `scene/unoCardTexture.ts` na etapa U5.

### 1.2 Etapa U1 concluída (14/12/2026) ✅

A base comum está pronta, só com o CAH, e **o CAH funciona igual**: todos os testes antigos passam (as únicas
mudanças neles são o caminho dos imports e o campo `game: 'cah'` nas jogadas e visões).

| Parte                   | O que mudou                                                                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/game-kit`     | Novo. `random.ts` e `pile.ts` saíram do `engine` sem mudança; `result.ts` tem `Result<S, E>` com `ok`/`fail` e o `ActionContext`. O `engine` reexporta as peças e usa `Result<GameState, GameError>`. |
| `packages/protocol`     | `schemas/common.ts`, `schemas/cah.ts` (antigo `game.ts`) e `schemas/games.ts` (`GAME_KINDS`, `GameView`, `PlayerIntent`, `IntentError`). `welcome`, visão e jogadas levam `game`. Versão **9**.       |
| `packages/host`         | `GameAdapter` (`game-adapter.ts`) e `cahGame({ decks, settings })` (`games/cah.ts`). `createGameHost` recebe `game` no lugar de `decks`/`settings`; os temporizadores vêm de `adapter.nextTimer`.     |
| `apps/web/shared/match` | `TopBar` (genérica: relógio, 2D/3D, sair; as informações do jogo entram como filhos), `Scoreboard` (genérico, com `renderBadge`), `ErrorToast`, `fanAngles`, `useCountdown`, `usePresence`.           |

Notas para as próximas etapas:

- Em `games.ts`, cada item vira uma união discriminada por `game` quando o SUN entrar (U3). Nessa hora o anfitrião
  passa a recusar jogada de outro jogo (`intentRejected`), e os comandos `updateSettings` precisam dizer o jogo.
- O `useViewMode` (2D/3D) continua em `features/match`, porque depende de `@/scene/lite` e `shared/` não importa
  `scene/`. Na U4/U5, decidir se ele desce para `scene/` ou se a detecção de WebGL vai para `shared/`.
- Os temporizadores e o `HostTiming` já são genéricos; `roundResultMs` vale como "tempo do resultado da mão" no SUN.

### 1.3 Etapa U2 concluída (14/12/2026) ✅

O pacote `packages/engine-uno` (`@cah/engine-uno`) tem as regras base (RU-01 a RU-12), as conexões (RU-20 a RU-23)
e as regras da casa Acumular (RUC-1) e Comprar até poder (RUC-2), ligadas por padrão. Sem rede e sem tela.
Testes de cada regra e uma simulação de 40 partidas com eventos aleatórios (seção 5). Detalhes no
[README do pacote](../packages/engine-uno/README.md).

Decisões tomadas na implementação (a seção 4.3 mostra o plano original; o código é a referência):

| Assunto                          | Decisão                                                                                                                                                                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nomes exportados                 | Prefixo `Uno`/`UNO_` em tudo (`UnoCard`, `UnoColor`, `UnoSettings`, `applyUnoAction`...), para não colidir com o CAH no `protocol` e no `host`.                                                                                                |
| Carta comprada                   | `drawnCardId` só fica preenchido se a carta comprada **serve**. Se não serve (ou não havia o que comprar), a vez passa sozinha, sem o jogador precisar apertar "Passar".                                                                       |
| Prazo estourado                  | Compra como numa compra normal: 1 carta, ou **até sair uma que serve** com Comprar até poder ligada. Guarda a carta e passa. Se já tinha comprado, só passa. Com acúmulo, compra o total. A cor do coringa vai na própria jogada, nunca falta. |
| Pontuação                        | Modos `singleHand` (mão única) e `points`. No modo mão única os pontos também são contados, só para mostrar.                                                                                                                                   |
| Fim da mão                       | A visão de `handOver`/`gameOver` mostra a todos as cartas que sobraram (para a contagem carta a carta da RUV-8).                                                                                                                               |
| Pausa (RU-23)                    | `waitingForPlayers` guarda a vez interrompida (`paused`) e **continua a mesma mão** quando alguém da mão volta. Quem entra durante a pausa espera a próxima mão.                                                                               |
| Desconectado no início da mão    | Fica de fora daquela mão (assiste, sem cartas) e entra na seguinte.                                                                                                                                                                            |
| Queda na própria vez (RU-22)     | O prazo vira "agora + 10 s" (`DISCONNECTED_TURN_GRACE_MS`), mesmo com tempo por vez desligado. Ao estourar, a vez é pulada sem compra; só paga o acúmulo, se houver.                                                                           |
| Saída definitiva                 | As cartas vão para baixo do descarte (nenhuma carta some). Se era a vez dele, ela passa ao próximo e o acúmulo é perdoado. Sobrando 1 jogador na mão, começa outra (ou pausa).                                                                 |
| "SUN!" e "Pegou!"                | Comprar cartas desfaz o aviso. Qualquer ação do jogador da vez (jogar, comprar, passar, prazo) fecha a janela do "Pegou!". Ninguém pega a si mesmo.                                                                                            |
| Regras da casa nas configurações | Só `stacking` e `drawUntilPlayable` existem por enquanto. Corte, 7 e 0 e Desafio do +4 entram em `houseRules` na U6, junto com o código delas.                                                                                                 |
| Migração                         | `restoreHand` e `restoreUnoGame` ficam para a U6 (seção 4.4), como o plano já previa.                                                                                                                                                          |

### 1.4 Etapa U3 concluída (15/12/2026) ✅

O SUN já funciona **pela rede**, sem tela: o anfitrião genérico roda uma sala do SUN com o adaptador `unoGame`, e os
testes jogam partidas inteiras com o transporte em memória. A interface ainda só cria salas do CAH (a escolha do jogo
vem na U4); se uma visão do SUN chegar à tela, ela mostra um aviso e o botão de voltar.

| Parte                       | O que mudou                                                                                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `protocol/schemas/uno.ts`   | Schemas das cartas, regras, jogadas (`playCard`, `drawCard`, `passTurn`, `callLastCard`, `catchLastCard`) e visão do SUN, com `satisfies` contra os tipos do motor.                                                            |
| `protocol/schemas/games.ts` | `GAME_KINDS = ['cah', 'uno']`; `GameView`, `PlayerIntent` e `IntentError` viram uniões por jogo. Erro novo `wrong-game` e os guardas `isCahError`/`isUnoError`.                                                                |
| `protocol` (mensagens)      | `hello.hand` aceita até **108** ids (o motor de cada jogo corta no limite dele). `updateSettings` diz o jogo (`game: 'cah' \| 'uno'`). **`PROTOCOL_VERSION` 11** (a 10 já tinha sido usada pela regra "Trocar cartas" do CAH). |
| `host/games/uno.ts`         | Adaptador `unoGame({ settings })`: visões marcadas com `game: 'uno'`, prazo da vez (`timeout`) e próxima mão depois do resultado (`startNextHand`, com `roundResultMs`).                                                       |
| `host` (genérico)           | `fromIntent`/`fromCommand` devolvem `null` para jogada ou regra de outro jogo: o anfitrião recusa com `wrong-game`. `restoreHand` pode ser `null` (jogo que ainda não recupera mãos).                                          |
| `apps/web`                  | Telas do CAH recebem só `CahView`; `updateSettings` manda `game: 'cah'`; "Assumir controle" escolhe o adaptador pelo jogo da visão.                                                                                            |

Decisões tomadas na implementação:

| Assunto                        | Decisão                                                                                                                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pular desconectados (RU-21/22) | Fica no motor (a ordem da vez já ignora quem caiu; quem cai na própria vez ganha prazo de 10 s). O adaptador só agenda o `timeout` pelo `deadline` da vez, mesmo com tempo por vez desligado.              |
| Migração antes da U6           | O novo anfitrião volta a sala do SUN ao **lobby** com os mesmos jogadores e regras (pontos zerados). Quem não voltar a tempo perde o lugar, como no lobby do CAH.                                          |
| Regras muito fora do limite    | O schema só barra o que não tem a forma certa; os limites finos (meta de 50 em 50, tempo de 10 a 120 s) continuam no motor (`invalid-settings`).                                                           |
| Testes do host                 | `games/uno.test.ts`: privacidade das mãos, vez pela rede, jogada fora da vez, prazo estourado, próxima mão, "Pegou!" duplo (vale o primeiro), RU-20 a RU-23, jogada de outro jogo e migração para o lobby. |

### 1.5 Etapa U4 concluída (15/12/2026) ✅

O SUN é **jogável em 2D**. A sala começa no CAH e o anfitrião troca de jogo **no lobby**, clicando no cartão do
SUN (mudança em relação à seção 4.7, que previa escolher na tela inicial: assim ninguém precisa sair da sala nem
receber outro convite). Os jogadores continuam; as regras voltam às padrão do jogo novo.

| Parte                       | O que mudou                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `host/games/room.ts`        | `roomGame({ decks })`: adaptador da sala que roda o CAH ou o SUN e atende o comando novo `selectGame` (só no lobby). O tipo de cada jogo fica escondido (`RoomGame.use`). `GameAdapter.kind` virou `kindOf(state)`. |
| `features/lobby`            | `GamePicker` troca o jogo (só o anfitrião). Painel de regras por jogo (`SettingsPanel` e `UnoSettingsPanel`), com os controles comuns em `SettingsFields`. Mínimo e máximo de jogadores por jogo (`playerLimits`).  |
| `features/uno-match` (nova) | Tela 2D: centro da mesa (monte, topo, cor com ícone, sentido, acúmulo), mão que rola com as cartas válidas destacadas, escolha de cor do coringa, botões e atalhos (C, P, S), "Pegou!", resultado da mão.           |
| `shared/match`              | Passaram a ser comuns: `nameOf` e `useViewSounds` (o CAH também usa). A tela do SUN reaproveita `TopBar`, `Scoreboard`/`StatusBadge`, `ErrorToast` e `usePresence`.                                                 |
| Cartas                      | Desenhadas só com CSS (`SunCard`, `SunCardBack`), seguindo o rascunho: moldura escura, lente diagonal, ícone da cor nos cantos, traço no 6 e no 9. O canvas para o 3D continua na U5.                               |

Ficam para a U5: mesa 3D, leque, cenas e sons novos (por enquanto o SUN usa os sons do CAH).

### 1.6 Etapa U5 concluída (15/12/2026) ✅

O SUN tem **mesa 3D** no mesmo quarto e com os mesmos bonecos do CAH. O botão "Ver em 2D / 3D" vale
para os dois jogos (a escolha fica salva no navegador).

| Parte                       | O que mudou                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scene/sunCard/`            | O desenho do [rascunho](rascunho-cartas.html) foi levado para TypeScript (moldura, lente, sol facetado, fonte angular, ícones das cores). Cada face é desenhada uma vez e a textura é dividida.       |
| `scene` (peças novas)       | `TableCard3D` (carta na mesa para qualquer jogo; `PlayingCard3D` do CAH e `SunCard3D` usam), `DirectionRing3D`, `TurnMarker3D`, `ColorBadge3D`, `ImpactBurst3D`, `firstPersonShot`, `seatHandsPoint`. |
| `scene` (peças adaptadas)   | Verso `'sun'` no monte, nas cartas voando e nas cartas na mão dos bonecos (`cardBack`). Monte clicável, com altura pelo tamanho e brilho. Mesa com cor de feltro. 2 lugares: mesa menor.              |
| `features/uno-match/table`  | `UnoTable3D`: monte (clique compra), descarte com as 6 últimas cartas giradas, setas do sentido, luz na vez, selo da cor, compras voando, gritos "SUN!" e "Esqueci! +2" em balão, ondas de luz.       |
| `features/uno-match` (tela) | Modo 3D com a mão em leque (`SunFanHand`), o estado da vez (`TurnStatus`) num painel e o resultado da mão com a contagem carta a carta. Sons novos: Pular, Inverter, +2/+4, "SUN!", "Pegou!", mão.    |
| `shared`                    | `useViewMode` desceu para `shared/match` e a detecção de WebGL para `shared/graphics` (decisão pendente da U1).                                                                                       |

Decisões tomadas na implementação:

| Assunto         | Decisão                                                                                                                                                                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sentido na mesa | Os lugares do SUN vão no sentido horário visto de cima: o próximo jogador fica à sua **esquerda**, e as setas giram no mesmo sentido que o jogo diz.                                                                                                        |
| Descarte        | A visão só manda o topo: a mesa lembra as últimas cartas comparando as visões (some ao recarregar a página, sem problema). Quem jogou é quem estava na vez; a carta sai da mão dele.                                                                        |
| Cenas (RUV-8)   | Sem cenas longas: carta especial gera uma onda de luz na mesa (maior e dourada no +4) e o Inverter gira as setas rápido e vira as pontas. Fim da mão: câmera em quem zerou; fim da partida: volta em torno do vencedor. Com movimento reduzido, nada disso. |
| Mão no 3D       | Sem "abaixar as cartas" (a tecla C é de comprar no SUN): o leque fica sempre à vista, e as cartas que servem ficam mais altas e acesas. _Mudou depois: tecla M (seção 1.10)._                                                                               |

### 1.7 Etapa U6 concluída (15/12/2026) ✅

As três regras da casa que faltavam e a migração de anfitrião. As cinco regras ficam no painel do lobby; as
novas vêm **desligadas**. "Assumir controle" agora **continua a mão** do SUN, em vez de voltar ao lobby.

| Parte                 | O que mudou                                                                                                                                                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine-uno`          | `rules/jumpIn.ts` (Corte), `rules/sevenZero.ts` (7 e 0), `rules/challenge.ts` (Desafio do +4) e `rules/restore.ts` (`restoreUnoGame` e a ação `restoreHand`). Ação nova `challengeDrawFour`; `playCard` ganhou `targetId`.          |
| `engine-uno` (testes) | Um arquivo de teste por regra nova e pela migração. A simulação subiu para 60 partidas, com as 5 regras combinadas, cortes, trocas, desafios e **migrações no meio da mão** (com mãos verdadeiras e inventadas).                    |
| `protocol`            | Regras da casa novas no schema, `targetId` no `playCard`, intenção `challengeDrawFour` e `drawFourBy` na visão da vez. **`PROTOCOL_VERSION` 12**.                                                                                   |
| `host`                | `unoGame` usa `restoreUnoGame` e `restoreHand`. Teste de migração pela rede (cada um volta com a própria mão).                                                                                                                      |
| `apps/web`            | Três caixas novas no painel de regras; cartas do corte acesas fora da vez; escolha do alvo do 7 (`TargetPicker`); botão "Desafiar o +4" (atalho **D**); balões "Blefei! +4" e "Desafiei errado! +6" na mesa 3D; erros em português. |

Decisões tomadas na implementação:

| Assunto                    | Decisão                                                                                                                                                                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Corte: quais cartas        | Só cartas coloridas **idênticas** (mesma cor e mesmo número ou símbolo); coringas nunca cortam. Quem cortou aplica o efeito da carta (Pular, +2...) como se fosse a vez dele, e a vez segue dele. Precisa estar na mão e conectado.            |
| Corte com acúmulo          | Cortar um +2 com o outro +2 idêntico soma ao acúmulo e passa adiante: quem estava na vez escapa.                                                                                                                                               |
| 7 e 0: alvo                | O alvo do 7 é obrigatório e precisa estar na mão (pode estar desconectado). O 0 gira as mãos de **todos** da mão, inclusive quem caiu. Se o 7 ou o 0 for a última carta, a mão acaba sem troca.                                                |
| 7 e 0: "SUN!"              | Quem recebe uma mão nova perde o aviso que tinha dado, e ninguém pode ser pego logo depois de uma troca (as cartas não foram escolha dele). Quem ficou com 1 carta pode gritar "SUN!" a qualquer momento.                                      |
| Desafio: quando vale       | O +4 é legal se, ao jogá-lo, quem jogou não tinha nenhuma carta colorida da cor que valia. Só o jogador que recebeu o +4 desafia, e só antes de agir (comprar, responder ou estourar o prazo fecham o desafio).                                |
| Desafio: resultado         | **Ilegal:** quem jogou compra 4, o acúmulo inteiro é perdoado e o desafiante joga normalmente (prazo novo). **Legal:** o desafiante compra o acúmulo + 2 (6 sem acúmulo) e perde a vez. É o "desafiar encerra o acúmulo" da seção 2.4.         |
| Desafio sem Acumular       | O +4 fica pendente (4 cartas) para dar tempo de desafiar; sem a regra Acumular ninguém responde com outro +4: é desafiar ou comprar.                                                                                                           |
| Desafio: privacidade       | A visão mostra só **quem** jogou o +4 (`drawFourBy`), nunca se ele era legal.                                                                                                                                                                  |
| Migração: mãos provisórias | Quem não voltou recebe do monte provisório a mesma quantidade de cartas que tinha (a contagem continua certa na tela). Ao voltar, troca pelas cartas que diz ter, **só** as que estão no monte ou na mão provisória dele, até essa quantidade. |
| Migração: fases            | Vez em andamento: a mão é remontada e fica pausada até 2 jogadores se conectarem; a vez recomeça com prazo novo (o +4 pendente perde o desafio). Fim de mão ou pausa: a próxima mão começa quando a turma voltar. Fim de partida: lobby.       |

### 1.8 Etapa U7 concluída (15/12/2026) ✅

| Parte             | O que mudou                                                                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Créditos          | Seção "SUN" na janela de créditos e no README: regras de jogos tradicionais, nome, cartas e visual próprios, sem ligação com o UNO ou a Mattel.                                                      |
| README            | O README principal apresenta os dois jogos; o do `engine-uno` lista as ações e as regras da casa.                                                                                                    |
| Acessibilidade    | As cores continuam sempre com ícone e nome; a escolha do alvo do 7 e o botão de desafio funcionam pelo teclado (Tab, Enter, Esc e o atalho D).                                                       |
| "E2E" com 10      | Sem navegador: `host/src/games/uno-match.test.ts` joga uma partida inteira pela rede em memória com **10 jogadores**, as 5 regras da casa ligadas, cortes, trocas, desafios e quedas com volta (F5). |
| Build de produção | `npm run build` passa, também com `BASE_PATH=/cartas-contra-humanidade/` (o subcaminho do GitHub Pages).                                                                                             |

Fica para depois, se o grupo quiser: testes de ponta a ponta em navegador de verdade (Playwright), que pediriam uma
dependência nova e servidores PeerJS durante o teste.

### 1.9 Depois do plano: pedidos do grupo (15/12/2026) ✅

| Parte               | O que mudou                                                                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cartas nas telas 2D | A mão, o monte, o painel e as janelas usam **o mesmo desenho da mesa 3D**: `scene/sunCard/paint.ts` pinta sem Three.js e `image.ts` guarda cada face como imagem (WebP). As cartas da mão ficaram maiores (crescem com a tela). |
| Mini visor          | `LastPlay` mostra a última jogada (todas as cartas dela), **quem jogou** e o nome das cartas: no painel por cima da mesa 3D e no centro da mesa 2D. No começo da mão, "Virada do monte".                                        |
| Regras novas        | **Espelho** (RUC-6) e **Sequência** (RUC-7), desligadas por padrão (seção 2.4). `rules/chain.ts` no motor; `chainIds` no `playCard`.                                                                                            |
| Visão               | `lastPlay` na visão da vez (quem jogou e as cartas). A mesa 3D usa isso para pôr todas as cartas da jogada no descarte e para saber quem jogou no Corte.                                                                        |
| Montar a jogada     | Clicar numa carta que tem par (ou outro +2/+4) abre a faixa "Jogada com N cartas": as cartas acesas entram na ordem do clique, clicar de novo tira, **Jogar** envia e **Esc** desiste. Sem par na mão, o clique joga na hora.   |
| Migração (correção) | Quem volta também recupera cartas que caíram na **mão provisória** de quem ainda não voltou; essa mão ganha outra carta do monte. A recuperação vale **uma vez** por jogador (`placeholderHands` no estado).                    |
| `protocol`          | Regras novas no schema, `chainIds` no `playCard` e `lastPlay` na visão. **`PROTOCOL_VERSION` 13**.                                                                                                                              |

Decisões tomadas na implementação:

| Assunto                     | Decisão                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Espelho: o que vale         | Cada carta precisa combinar com a **anterior** da jogada: **mesma cor, mesmo número ou mesmo símbolo** (Pular com Pular, +2 com +2, de qualquer cor); coringas não entram. Antes (até 15/12/2026) só valiam cartas idênticas.                                                                                                                                                                                                             |
| Efeitos somados             | Cada carta conta: cada Pular pula mais um jogador (nunca dá a volta: pular todos os outros devolve a vez a quem jogou), cada Inverter vira o sentido (dois mantêm), os +2/+4 somam as compras, que vão para quem receberia a vez depois dos pulados (nunca para quem jogou). Só **uma** troca de mãos por jogada (7 e 0): vale a última carta que troca, mesmo no meio da jogada; o 0 passa as mãos no sentido que fica depois da jogada. |
| Sequência: o que vale       | Depois de um +2 ou +4, qualquer outro +2 ou +4, de qualquer cor e em qualquer ordem; o total é somado. Com Acumular, também deixa responder um **+4 com +2**. A primeira carta precisa combinar com a mesa, como sempre.                                                                                                                                                                                                                  |
| Cor no fim da jogada        | Vale a cor da **última** carta: se for +4, quem jogou escolhe; se for +2, é a cor dele. Um +4 no meio da jogada não escolhe cor.                                                                                                                                                                                                                                                                                                          |
| Sequência e Desafio do +4   | Cada +4 da jogada confere a cor que valia logo antes dele, com as cartas que ainda estavam na mão (um +4 logo depois de outro não tem cor a conferir). Basta um ilegal para o desafio dar certo.                                                                                                                                                                                                                                          |
| Depois de comprar           | A carta comprada vai sozinha (nada de juntar outras), como na regra base.                                                                                                                                                                                                                                                                                                                                                                 |
| "SUN!" numa jogada múltipla | Com Espelho ou Sequência ligados, vale gritar na própria vez com mais de 2 cartas (a tela só oferece o botão quando a jogada montada deixa 1). Se a jogada não deixar 1 carta, o grito é descartado.                                                                                                                                                                                                                                      |

### 1.10 Depois do plano: mesa mais viva (15/12/2026) ✅

| Parte             | O que mudou                                                                                                                                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leque (3D)        | As cartas ficam quase inteiras à vista: só 10% de cada uma fica abaixo da borda (antes, 43%). Com o mouse em cima, a carta sobe inteira.                                                                                                                       |
| Cartas na mesa    | O "Abaixar cartas" do CAH (RE-07) chegou ao SUN: botão **"Cartas na mesa"** / **"Pegar as cartas"** e tecla **M** (o C já compra). O boneco larga as cartas na mesa e o leque vira uma faixa. `useLoweredHand` foi para `shared/match` e serve aos dois jogos. |
| Aura da vez       | `scene/effects/TurnAura3D`: uma casca de luz ondulando em volta do boneco de quem está na vez, **na cor da mesa**. Acende e apaga aos poucos. Na primeira pessoa você não vê o próprio boneco, então **na sua vez as bordas da tela brilham** (`TurnGlow`).    |
| Chama do acúmulo  | `scene/effects/StackFlame3D`: chama em cima do descarte, com faíscas e uma luz que tinge o quarto; cresce com o total de +2/+4. Até 6: fogo laranja. **Passou de 6: ciano forte. 10: roxo e a casa treme de leve. 20: vermelho e a casa treme mais.**          |
| Número com glitch | `scene/effects/GlitchCount3D`: o total ("+12") logo acima das cartas, piscando com separação de cores ciano/rosa, fatias escorregando e linhas de varredura. No 2D, `StackCounter` faz o mesmo em CSS em cima da última jogada.                                |
| Casa tremendo     | `scene/effects/ShakeGroup` treme o quarto inteiro (não a câmera, para não brigar com o `CameraRig`). No 2D, treme o centro da mesa.                                                                                                                            |
| Desespero         | Expressão nova **"Desesperado"** (`desperate`: olhos arregalados com pupila mínima, boca de grito, lágrimas e suor), também no editor de skin. No vermelho, quem vai receber as cartas fica com ela **até jogar ou comprar**; a sua borda pisca em vermelho.   |

Decisões tomadas na implementação:

| Assunto               | Decisão                                                                                                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| De onde vem o acúmulo | Do `drawPenalty` da visão (sem mudar o protocolo). `features/uno-match/stackHeat.ts` traduz o total em nível, força da chama, tremor e quem está desesperado (o jogador da vez).                         |
| Onde fica o número    | Logo acima das cartas, com a chama subindo por trás. Mais alto, ele tapava o rosto de quem está do outro lado da mesa, justo quem pode estar desesperado. A chama cheia para em 45 cm pelo mesmo motivo. |
| Cor da chama          | O fogo usa mistura normal (o brilho na mesa e as faíscas somam luz): somado ao feltro roxo, o vermelho viraria rosa. O roxo da chama é mais claro que o das cartas para aparecer no feltro.              |
| Luz do fogo           | A chama fica sempre montada, apagada sem acúmulo: assim a luz dela não entra e sai da cena (o Three.js recompilaria todos os materiais a cada acúmulo).                                                  |
| Movimento reduzido    | Sem tremor, sem glitch piscando e sem faíscas; a chama, a aura e o número continuam (parados).                                                                                                           |

### 1.11 Depois do plano: pacotes de cartas (16/12/2026) ✅

Os três pacotes da seção 2.7 (**Eclipse** 32, **Supernova** 29, **Órbita** 23) estão no jogo.

| Parte                          | O que mudou                                                                                                                                                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine-uno`                   | Cartas dos pacotes (`createUnoDeck(packs)`), escada de compras (+2 → +4 → +6 → +10), respostas (Refletor, Desvio, Anular, Dobro), cartas com alvo, presentes, efeitos que ficam na mesa e o bônus do Cometa.   |
| `protocol`                     | `packs` nas configurações, `giftIds` no `playCard`, visão da vez com cor escondida, efeitos ativos, mãos reveladas, espiada do Telescópio e notas da última jogada. **`PROTOCOL_VERSION` 15**.                 |
| `host` / `bots`                | O adaptador manda a cada um só o que ele pode ver (a espiada do Telescópio vai só para quem jogou). Os bots sabem escolher alvo, presentes e cor.                                                              |
| Cartas (`scene/sunCard/packs`) | Arte nova no mesmo estilo neon: moldura e selo de cada pacote (anel do eclipse, raios da supernova, anel de órbita com luas), símbolos próprios por carta e números gigantes no +6, +10 e ×2.                  |
| Lobby                          | `SunPackPicker`: na coluna "Escolher jogo", uma caixa por pacote com nome, frase, quantas cartas e quais são; mostra o total do baralho e tem o botão "Só o baralho base".                                     |
| Partida                        | Escolha de alvo e de presentes (`GiftPicker`), cor das cartas novas, painel `TableEffects` (efeitos na mesa, espiada, mãos abertas), notas na última jogada, cor escondida no Apagão e bônus do Cometa no fim. |
| Admin                          | A grade de cartas do SUN mostra também as cartas dos pacotes ligados na sala.                                                                                                                                  |

Decisões tomadas na implementação:

| Assunto              | Decisão                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| Dobro                | Responde a acúmulos do Supernova mesmo com o Acumular desligado.                                         |
| Eco                  | Nunca copia Troca de Deck, Buraco Negro, Apagão Solar nem cartas de resposta.                            |
| Espelho e Sequência  | Cartas com alvo ou que ficam na mesa não entram numa jogada com várias cartas.                           |
| Congelado ou marcado | Não pode cortar (RUC-3).                                                                                 |
| Apagão Solar         | A compra é às cegas; +4 e +10 jogados durante o apagão não podem ser desafiados.                         |
| Cometa               | O bônus só vale no modo Pontos e quando quem está com o Cometa não é quem venceu a mão.                  |
| +6 no Corte          | Está na lista do Corte, mas só existe um +6 de cada cor, então na prática o corte com +6 nunca acontece. |

### Glossário

| Termo                | Significado                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| **Monte de compra**  | Cartas viradas para baixo. Quando acaba, o descarte (menos o topo) é reembaralhado e vira o monte.   |
| **Descarte**         | Pilha no centro da mesa. Só a carta do topo importa para a regra.                                    |
| **Cor atual**        | A cor que vale agora. Normalmente é a do topo; depois de um coringa, é a cor que o jogador escolheu. |
| **Vez**              | Só um jogador joga por vez. A vez anda no **sentido** atual (horário ou anti-horário).               |
| **Mão (rodada)**     | Do embaralhar até alguém ficar sem cartas. Uma partida pode ter uma ou várias mãos (ver pontuação).  |
| **"SUN!"**           | Aviso obrigatório de quem fica com uma carta só. Quem esquece e é pego compra 2.                     |
| **Acúmulo**          | Total de cartas que o jogador da vez terá de comprar por +2/+4 acumulados (regra RUC-1).             |
| **Anfitrião (host)** | Igual ao CAH: o navegador que guarda o estado oficial. Papel técnico, sem relação com a vez.         |

---

## 2. Regras do jogo

### 2.1 O baralho (110 cartas)

| Tipo              | Quantidade por cor | Total | Efeito                                                               |
| ----------------- | ------------------ | ----- | -------------------------------------------------------------------- |
| Número 0          | 1                  | 4     | —                                                                    |
| Números 1 a 9     | 2 de cada          | 72    | —                                                                    |
| **Pular**         | 2                  | 8     | O próximo jogador perde a vez.                                       |
| **Inverter**      | 2                  | 8     | Inverte o sentido. Com 2 jogadores, funciona como Pular.             |
| **+2**            | 2                  | 8     | O próximo compra 2 e perde a vez.                                    |
| **Coringa**       | (sem cor)          | 4     | Quem joga escolhe a cor atual. Pode ser jogado sobre qualquer carta. |
| **Coringa +4**    | (sem cor)          | 4     | Escolhe a cor; o próximo compra 4 e perde a vez.                     |
| **Troca de Deck** | (sem cor)          | **2** | Escolhe a cor e um jogador: os dois trocam a mão inteira.            |

A **Troca de Deck** é uma carta especial própria do SUN e a mais rara do baralho: tem **duas cópias** (as outras
cartas especiais têm 4 ou 8; até 15/12/2026 era uma só), porque trocar a mão inteira pode virar a partida. Ela funciona sempre, com ou sem a
regra 7 e 0: quem joga escolhe a cor e depois o alvo (outro jogador da mão). Vale 50 pontos como os coringas, não
responde a um +2/+4 pendente, não entra no Corte nem no Espelho e, se for a última carta, a mão acaba sem troca.
Depois da troca vale o mesmo do 7: ninguém pode ser pego sem ter gritado "SUN!".

Quatro cores (decisão U0). O ícone aparece nos cantos da carta, para quem não distingue as cores:

| Cor (código) | Nome na tela | Tom       | Ícone   |
| ------------ | ------------ | --------- | ------- |
| `cyan`       | Ciano        | `#22D3EE` | gota    |
| `pink`       | Rosa         | `#FF2E88` | coração |
| `yellow`     | Amarelo      | `#FFC300` | sol     |
| `purple`     | Roxo         | `#9B5DE5` | estrela |

O coringa tem a lente dividida em fatias das 4 cores; o coringa +4 tem fundo de céu estrelado e borda dourada; a
Troca de Deck tem moldura roxa, um fantasma elétrico com garras segurando um leque de cartas e o índice "SWAP". Os
números 6 e 9 têm um traço embaixo, para não serem confundidos quando a carta está de ponta-cabeça.

Cada cópia física tem um **id único** (ex.: `pink-7-b`), porque o baralho tem cartas repetidas e o motor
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
| RU-07 | Efeitos de Pular, Inverter, +2 e +4 conforme a tabela 2.1. Quem compra por +2/+4 perde a vez (com RUC-1 ligada, a compra pode ser acumulada).                                                                         |
| RU-08 | **"SUN!"**: ao ficar com 1 carta, o jogador precisa apertar "SUN!". Se outro jogador apertar **"Pegou!"** antes do próximo jogador agir, o esquecido compra **2 cartas**.                                             |
| RU-09 | **Tempo por vez** (configurável). Ao estourar: o sistema compra 1 carta pelo jogador e passa a vez. Se faltava escolher a cor de um coringa, a cor é sorteada.                                                        |
| RU-10 | Monte vazio: o descarte, menos a carta do topo, é reembaralhado. Se mesmo assim não houver cartas, quem precisaria comprar não compra (a partida não trava).                                                          |
| RU-11 | A mão acaba quando alguém descarta a última carta. Se a última carta for +2/+4, o próximo compra mesmo assim, sem poder acumular (conta para os pontos).                                                              |
| RU-12 | **Pontuação** (configurável): _Mão única_ (quem zera vence a partida) ou _Pontos_ (quem zera soma as cartas dos outros: número = valor, Pular/Inverter/+2 = 20, coringas = 50; vence quem chegar à meta, padrão 500). |

### 2.3 Configurações do anfitrião

| Opção          | Padrão                               | Valores                  |
| -------------- | ------------------------------------ | ------------------------ |
| Pontuação      | Pontos                               | Mão única / Pontos       |
| Meta de pontos | 500                                  | 100 a 1000, de 50 em 50  |
| Tempo por vez  | 30 s                                 | 10 a 120 s, ou desligado |
| Regras da casa | Acumular e Comprar até poder ligadas | Caixinhas da seção 2.4   |

### 2.4 Regras da casa

As duas primeiras são o jogo do grupo (decisão U0): vêm **ligadas** e entraram no motor na etapa U2.
As outras entraram na etapa U6 (RUC-3 a RUC-5) e depois do plano (RUC-6 e RUC-7), desligadas por padrão
(detalhes das decisões nas seções 1.7 e 1.9).

| ID    | Regra                 | Padrão    | Comportamento                                                                                                                                                                                                                                                                                                                                     |
| ----- | --------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RUC-1 | **Acumular**          | Ligada    | Quem recebe +2 ou +4 não compra na hora: na sua vez, pode responder com **+2 sobre +2**, **+4 sobre +2** ou **+4 sobre +4** (nunca +2 sobre +4). O acúmulo passa adiante. Quem não responder (ou não quiser) **compra o total** e perde a vez. Enquanto houver acúmulo, só valem essas respostas ou comprar. Ao estourar o tempo, compra o total. |
| RUC-2 | **Comprar até poder** | Ligada    | Em vez de comprar 1, o jogador compra **até sair uma carta válida** (que pode jogar na hora ou guardar e passar). Monte e descarte esgotados: para de comprar. Não vale para o acúmulo: quem paga +2/+4 compra o total exato.                                                                                                                     |
| RUC-3 | **Corte**             | Desligada | Quem tiver uma carta **idêntica** (cor e número ou símbolo, sem coringas) à do topo pode jogá-la fora da vez; a vez passa a seguir dele.                                                                                                                                                                                                          |
| RUC-4 | **7 e 0**             | Desligada | Jogar um 7 troca de mão com um jogador escolhido; jogar um 0 passa todas as mãos no sentido do jogo.                                                                                                                                                                                                                                              |
| RUC-5 | **Desafio do +4**     | Desligada | O +4 só é legal sem carta da cor atual. O alvo pode desafiar: se o +4 era ilegal, quem jogou compra 4; se era legal, o desafiante compra 6. Com acúmulo ligado, desafiar encerra o acúmulo.                                                                                                                                                       |
| RUC-6 | **Espelho**           | Desligada | Na mesma jogada, dá para descartar junto cartas que combinam com a anterior: **mesma cor, mesmo número ou mesmo símbolo** (sem coringas). Cada efeito conta: dois Pular pulam dois, dois +2 dão +4, Pular e +2 pulam um e o seguinte compra 2.                                                                                                    |
| RUC-7 | **Sequência**         | Desligada | **+2 e +4 de qualquer cor se combinam**: dá para jogar vários na mesma jogada (somando tudo) e, com Acumular, responder um +4 com +2.                                                                                                                                                                                                             |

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
- Dos outros: nome, pontos, **quantidade de cartas**, se está conectado e se já avisou "SUN!".
- A carta do topo, a cor atual, o sentido, de quem é a vez, o prazo e quantas cartas restam no monte.
- **Nunca** a ordem do monte nem as mãos dos outros. A visão é montada pelo motor (`getPlayerView`), como no CAH.

### 2.7 Pacotes de cartas SUN

> **Implementado (16/12/2026)** ✅ O que foi feito e as decisões tomadas no código estão em 1.11;
> as respostas às perguntas de 2.7.6 estão lá mesmo.

Os **pacotes** são conjuntos de cartas especiais novas que o anfitrião **soma ao baralho base** (as 110 cartas
da seção 2.1). Cada pacote tem uma identidade própria:

| Pacote        | Identidade                                     | Frase de efeito                            | Cartas |
| ------------- | ---------------------------------------------- | ------------------------------------------ | ------ |
| **Eclipse**   | Estratégia: defesa, roubo e ataque com alvo    | "Ninguém está seguro, nem quem joga o +4." | 32     |
| **Supernova** | Exagero: compras enormes e efeitos em todos    | "Explodiu. Todo mundo compra."             | 29     |
| **Órbita**    | Efeitos que **ficam na mesa** por várias vezes | "Algumas cartas não vão embora."           | 23     |

#### 2.7.1 Como os pacotes funcionam

- **Escolha na sala:** nas configurações do anfitrião (seção 2.3) entra a opção **Pacotes**, com uma caixinha
  por pacote, todas desligadas por padrão. Pode ligar quantos quiser: com os três, o baralho vai de 110 para
  194 cartas.
- **Gerados em código:** como o baralho base, as cartas dos pacotes são geradas pelo motor, cada cópia com
  um **id único** (ex.: `eclipse-reflect-pink`), sem arquivo de dados nem licença de terceiros.
- **Cartas coloridas e sem cor:** as cartas **coloridas** têm uma cópia por cor (4 no total) e seguem a regra
  RU-04: entram sobre a mesma cor ou sobre o mesmo símbolo. As cartas **sem cor** funcionam como coringa:
  entram sobre qualquer carta, e quem joga escolhe a cor na mesma jogada (RU-05).
- **Alvo:** cartas marcadas com _alvo_ pedem a escolha de outro jogador da mão na hora de jogar, como a Troca
  de Deck (a interface reaproveita o `TargetPicker`). Jogadores desconectados não podem ser escolhidos.
- **Pontos:** em _Pontos_ (RU-12), cada carta tem seu valor na tabela do pacote. Cartas fortes valem mais,
  então guardá-las na mão também é um risco.
- **"Uma volta":** nesta seção, quer dizer **até a vez voltar para quem jogou a carta**. Se ele sair da mão
  ou cair antes disso, o efeito acaba quando a vez passaria por ele.
- **Última carta:** se uma carta de pacote é a última da mão, a mão acaba. Efeitos de compra acontecem mesmo
  assim (como em RU-11). Os outros efeitos (alvo, efeitos que ficam na mesa) são ignorados.

#### 2.7.2 Pacote Eclipse

**A ideia:** dar ao jogador ferramentas para **reagir**. No baralho base, quem recebe +4 só pode responder com
outro +4 ou comprar. No Eclipse dá para devolver, desviar ou cancelar o ataque, e também para roubar e espiar.
É o pacote mais "pensado" dos três.

**Visual:** moldura preta com um anel dourado de eclipse em volta da lente; o símbolo de cada carta fica no
centro do anel.

| Carta                 | Tipo           | Cópias | Pontos | Efeito                                                                              |
| --------------------- | -------------- | ------ | ------ | ----------------------------------------------------------------------------------- |
| **Refletor**          | Colorida       | 4      | 20     | Devolve todo o acúmulo de +2/+4 para quem jogou a **última** carta de compra.       |
| **Desvio**            | Colorida       | 4      | 20     | Passa o acúmulo para o **próximo** jogador, sem somar nada.                         |
| **Anular**            | Sem cor        | 2      | 50     | Zera o acúmulo: ninguém compra.                                                     |
| **Assalto**           | Colorida, alvo | 4      | 20     | Pega **2 cartas aleatórias** da mão do alvo.                                        |
| **Presente de Grego** | Colorida, alvo | 4      | 20     | Dá **2 cartas suas**, escolhidas por você, para o alvo.                             |
| **Telescópio**        | Colorida, alvo | 4      | 20     | Você vê a mão inteira do alvo por 10 segundos. Só você.                             |
| **Mira**              | Colorida, alvo | 4      | 20     | O alvo perde a **próxima vez** dele, não precisa ser o próximo jogador.             |
| **Eco**               | Colorida       | 4      | 20     | Repete o efeito da carta que estava no topo, como se ela fosse jogada de novo.      |
| **Trava de Cor**      | Sem cor        | 2      | 50     | Escolha uma cor: o próximo jogador **só** pode jogar essa cor (nem coringas valem). |

**Detalhes de cada carta:**

- **Refletor, Desvio e Anular** são as **respostas ao acúmulo**. Só têm efeito quando há +2/+4 pendente
  contra você; fora disso, o Refletor e o Desvio são jogados como cartas comuns da cor deles, sem efeito, e o
  Anular vira um coringa simples.
  - Com **Acumular (RUC-1) desligada**, o +2/+4 fica pendente só o tempo de responder com uma dessas três
    cartas, como já acontece com o Desafio do +4 (RUC-5). Quem não tem resposta compra na hora.
  - **Refletor** devolve o acúmulo para quem jogou a última carta de compra, e a vez vai para ele. Ele pode
    responder de novo, inclusive com outro Refletor: o "pingue-pongue" é parte da graça.
  - **Desvio** é mais fraco: o acúmulo segue para o próximo no sentido do jogo, a partir de quem desviou.
  - **Anular** é sem cor: quem joga escolhe a cor e a vez segue normalmente.
  - Responder com qualquer uma das três **encerra o Desafio do +4** daquele acúmulo, como já acontece hoje.
- **Assalto** nunca deixa o alvo sem cartas: pega no máximo `cartas do alvo − 1`. Contra quem tem 1 carta,
  não pega nada (quem grita "SUN!" fica protegido). As cartas roubadas são sorteadas pelo motor
  (`RandomSource`), não escolhidas.
- **Presente de Grego** também não pode zerar a sua mão: você dá no máximo `suas cartas − 1`. Isso impede
  ganhar a mão "dando" as últimas cartas.
- **Assalto e Presente** mexem na quantidade de cartas, então vale a mesma regra do 7 e da Troca de Deck:
  ninguém pode ser pego no "SUN!" por uma mão que mudou sem ele jogar.
- **Telescópio** é a única carta do Eclipse que abre uma exceção na privacidade (seção 2.6): o anfitrião
  manda a mão do alvo **só** para quem jogou, por 10 segundos, e os outros veem apenas um aviso
  ("Ana espiou Bruno").
- **Mira:** se o alvo for o próximo jogador, funciona como um Pular. Se for outro, a vez segue normalmente e
  o alvo é pulado quando chegar a vez dele.
- **Eco** copia o efeito da carta que estava no topo **antes** dele. Sobre um número, não faz nada (vale só
  pela cor). Sobre um +2, é outro +2; sobre um Inverter, vira o sentido de novo; sobre um Assalto, faz outro
  Assalto com alvo novo. O Eco **não copia** a Troca de Deck nem o Buraco Negro (Supernova), fortes demais
  para repetir. Para jogá-lo, vale a regra normal: mesma cor ou outro Eco.
- **Trava de Cor** só vale para a vez do próximo jogador. Se ele não tiver a cor, compra (com Comprar até
  poder, até sair uma carta da cor travada).

#### 2.7.3 Pacote Supernova

**A ideia:** um jogo **mais intenso**, com números absurdos e efeitos que atingem a mesa inteira. As
partidas viram de repente, e o acúmulo pode chegar a valores que a chama da mesa (seção 1.10) já mostra em
vermelho.

**Visual:** moldura laranja e vermelha com raios saindo da lente, como uma estrela explodindo; as cartas de
compra têm o número gigante ocupando quase a carta toda.

| Carta                 | Tipo           | Cópias | Pontos | Efeito                                                                          |
| --------------------- | -------------- | ------ | ------ | ------------------------------------------------------------------------------- |
| **+10**               | Sem cor        | 2      | 80     | O próximo compra 10 e perde a vez.                                              |
| **+6**                | Colorida       | 4      | 30     | O próximo compra 6 e perde a vez.                                               |
| **Congelar**          | Colorida, alvo | 4      | 30     | O alvo perde as **próximas 2 vezes**.                                           |
| **Chuva de Meteoros** | Sem cor        | 2      | 50     | **Todos os outros** compram 3.                                                  |
| **Dobro**             | Sem cor        | 2      | 50     | **Dobra** o acúmulo pendente e passa adiante.                                   |
| **Buraco Negro**      | Sem cor        | 1      | 50     | Junta todas as mãos, embaralha e redistribui em partes iguais.                  |
| **Erupção Solar**     | Colorida       | 4      | 30     | Descarta junto **todos os números** da mesma cor que estão na sua mão.          |
| **Duelo**             | Colorida, alvo | 4      | 20     | Você e o alvo viram uma carta do monte; quem tirar o número **menor** compra 5. |
| **Mão Aberta**        | Colorida, alvo | 4      | 20     | A mão do alvo fica **visível para todos** durante uma volta.                    |
| **Imposto Solar**     | Sem cor        | 2      | 50     | Todos os outros com **menos de 4 cartas** compram até ficar com 4.              |

**A escada de compras:** com o Supernova ligado, o acúmulo segue a escada **+2 < +4 < +6 < +10**: você
responde com uma carta **igual ou maior** que a última (amplia a regra atual "nunca +2 sobre +4"). Com
Sequência (RUC-7), qualquer carta de compra responde qualquer outra, como já acontece com +2 e +4.

**Detalhes de cada carta:**

- **+10** funciona como um coringa +4 maior: escolhe a cor e entra sobre qualquer carta. Com o Desafio do +4
  (RUC-5) ligado, o +10 também pode ser desafiado, com a mesma regra de cor do +4 (blefe: quem jogou compra
  10; desafio errado: o desafiante compra 12).
- **+6** é colorido: entra sobre a mesma cor, sobre outro +6 ou como resposta a um acúmulo de +2/+4/+6. No
  Espelho (RUC-6), dois +6 iguais somam 12.
- **Congelar:** na mesa, o alvo aparece coberto de gelo e um contador mostra quantas vezes ainda vai perder.
  Congelar quem já está congelado **renova** para 2 (não soma). Com 2 jogadores, quem congelou joga três
  vezes seguidas. Se o alvo recebe um acúmulo enquanto está congelado, o acúmulo espera a vez dele, e ele
  compra o total sem poder responder.
- **Chuva de Meteoros** não é acúmulo: ninguém responde com +2/+4. Só o **Escudo Orbital** (Órbita) protege.
  Quem jogou escolhe a cor, e a vez segue para o próximo normalmente.
- **Dobro** só pode ser jogado quando há acúmulo pendente contra você: dobra o total (8 vira 16) e passa
  para o próximo. Para a partida não acabar com o monte, o acúmulo tem **teto de 40 cartas**.
- **Buraco Negro** é a carta mais rara do baralho (1 cópia). As cartas que sobram na divisão vão para os
  jogadores **depois** de quem jogou, nunca para ele. Depois da troca, todo mundo precisa gritar "SUN!" de
  novo, e ninguém pode ser pego antes de jogar (mesma regra do 7). Não entra no Corte, no Espelho nem no Eco.
- **Erupção Solar** só leva junto **números** da cor dela; cartas de ação e coringas ficam na mão (assim não
  dispara uma pilha de efeitos de uma vez). Se a sua mão só tinha números dessa cor, **você zera a mão e
  vence**: é a carta que pode acabar a partida do nada.
- **Duelo:** as duas cartas viradas aparecem para todos na mesa e vão para baixo do descarte, sem efeito. Se
  sair uma carta que não é número, vira outra. Empate: ninguém compra.
- **Mão Aberta** é outra exceção na privacidade (seção 2.6): durante a volta, a visão de todos inclui a mão
  do alvo. A mão é mostrada como está a cada momento: se ele comprar, a carta nova também aparece.
- **Imposto Solar** não cobra de quem jogou. Quem tem 4 cartas ou mais não compra nada.

#### 2.7.4 Pacote Órbita

**A ideia:** cartas que **não são esquecidas no descarte**: ficam "em órbita" em cima de um jogador ou
da mesa e continuam fazendo efeito por algumas vezes. Isso cria bênçãos, maldições e missões, e faz a partida
ter memória.

**Visual:** moldura azul-escura com um anel orbital atravessando a carta. Na mesa 3D, os efeitos ativos
aparecem como pequenas luas girando em volta da cabeça do jogador (ou do centro da mesa), com um número
mostrando quantas vezes ainda faltam.

**A zona de órbita:** quando uma carta da Órbita entra em jogo, ela vai para o descarte normalmente (vira o
topo), mas o **efeito** fica registrado na mesa e aparece na visão de todos. Cada jogador tem no máximo **um
efeito de cada tipo** em cima dele; jogar outro do mesmo tipo renova a duração.

| Carta              | Tipo           | Cópias | Pontos | Efeito                                                                                              |
| ------------------ | -------------- | ------ | ------ | --------------------------------------------------------------------------------------------------- |
| **Satélite**       | Colorida, alvo | 4      | 20     | Nas próximas 3 vezes do alvo, cada carta de ação que ele jogar faz ele comprar 1.                   |
| **Escudo Orbital** | Sem cor        | 2      | 50     | Fica com você e bloqueia o **próximo** ataque que te atingir.                                       |
| **Gravidade**      | Colorida       | 4      | 20     | Durante uma volta, **ninguém** joga coringas nem cartas sem cor.                                    |
| **Sol Nascente**   | Sem cor        | 2      | 50     | Escolha uma cor: durante uma volta, cartas dessa cor entram sobre **qualquer** carta.               |
| **Cometa**         | Sem cor, alvo  | 1      | 50     | O alvo compra 1 no começo de cada vez dele, até passar o Cometa adiante.                            |
| **Lua Cheia**      | Colorida       | 4      | 20     | Durante uma volta, os números se invertem: cada número combina com `9 − ele` (2 com 7, 0 com 9...). |
| **Constelação**    | Colorida       | 4      | 20     | Missão: jogue a cor da Constelação nas suas 3 próximas vezes e todos os outros compram 2.           |
| **Apagão Solar**   | Sem cor        | 2      | 50     | Quem joga escolhe a cor **em segredo**; o selo da cor fica apagado até alguém acertar uma jogada.   |

**Detalhes de cada carta:**

- **Satélite:** "carta de ação" é qualquer carta que não seja número. O contador cai a cada vez do alvo,
  jogue ele ou não. É uma maldição que faz o alvo pensar duas vezes antes de usar os especiais.
- **Escudo Orbital** fica na frente de quem jogou até ser usado ou até a mão acabar. Bloqueia **uma** destas
  coisas, a primeira que vier: um acúmulo de compra (o acúmulo inteiro some, como no Anular), Pular, Mira,
  Congelar, Assalto, Satélite, Cometa, Chuva de Meteoros (só para você), Imposto Solar, Troca de Deck ou a
  troca do 7. O Buraco Negro **atravessa** o escudo (afeta todos igualmente). É a grande defesa contra o
  Supernova.
- **Gravidade** trava a carta que mais salva uma vez ruim, o coringa. Se o próximo jogador só tinha coringas,
  compra.
- **Sol Nascente:** a cor escolhida vira "curinga" por uma volta; ao jogar uma carta dessa cor sobre outra
  cor qualquer, a cor atual passa a ser a da carta jogada. As outras cores seguem a regra normal.
- **Cometa** é a "batata quente". Para se livrar dele, quem está com o Cometa joga qualquer carta de ação, e
  ele passa para o **próximo** jogador. Se a mão acaba com o Cometa em alguém, no modo _Pontos_ essa pessoa
  dá 20 pontos extras para quem venceu a mão. Na mesa 3D, o Cometa voa em volta da cabeça de quem o segura.
- **Lua Cheia:** durante a volta, um número combina com o topo pela **cor** ou pelo **número invertido**
  (topo 2: vale qualquer 7; topo 9: vale qualquer 0). Números iguais deixam de combinar. Cartas de ação e
  coringas seguem a regra normal. A tela mostra a "tabela invertida" enquanto o efeito durar.
- **Constelação** é uma missão pessoal de quem jogou. Ele precisa jogar uma carta da cor da Constelação em
  **cada** uma das suas 3 próximas vezes (pode ser número ou ação). Se comprar sem jogar, ou jogar outra cor,
  a Constelação se apaga sem efeito. Se cumprir, todos os outros compram 2. A mesa mostra as 3 estrelas
  acendendo uma a uma.
- **Apagão Solar:** a cor escolhida fica escondida (nem a visão dos outros a recebe). Quem tentar jogar uma
  carta que não combina **não recebe erro**: a carta volta para a mão, ele compra 2 e passa a vez, e todos
  veem a tentativa errada. O apagão acaba assim que alguém faz uma jogada válida (a cor dessa carta passa a
  valer, e o selo acende de novo).

#### 2.7.5 Como os pacotes convivem com as regras da casa

| Regra                     | Com os pacotes                                                                                                                                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Acumular (RUC-1)**      | +6 e +10 entram no acúmulo pela escada (2.7.3). Refletor, Desvio, Anular e Dobro são respostas válidas. Teto de 40 cartas.                                                                                             |
| **Comprar até poder**     | Igual ao base. Também vale quando a Trava de Cor ou a Gravidade impedem a jogada.                                                                                                                                      |
| **Corte (RUC-3)**         | Só **+6** corta (como o +2). As outras cartas de pacote **não** entram no Corte, como a Troca de Deck.                                                                                                                 |
| **7 e 0 (RUC-4)**         | Sem mudança. O Escudo Orbital bloqueia a troca do 7, mas não a passagem do 0 (que é de todos).                                                                                                                         |
| **Desafio do +4 (RUC-5)** | Vale também para o +10. Responder com Refletor, Desvio ou Anular encerra o desafio.                                                                                                                                    |
| **Espelho (RUC-6)**       | Só **+6** e **Eco** entram (cada Eco repete o efeito da carta anterior da jogada). Cartas com alvo ou que ficam na mesa não entram.                                                                                    |
| **Sequência (RUC-7)**     | +6 e +10 entram junto com +2 e +4, em qualquer ordem, e somam.                                                                                                                                                         |
| **Migração (4.4)**        | Os efeitos em órbita, a Trava, o Congelar, o Apagão e o Cometa fazem parte do estado e precisam ser remontados. Efeitos com tempo (Telescópio) que estavam rolando são cancelados, como o +4 pendente perde o desafio. |

#### 2.7.6 Decisões (respondidas na implementação)

As perguntas abaixo ficaram assim (16/12/2026): **1.** sem limite: os três pacotes somam, e o anfitrião
liga cada um na tela "Escolher jogo" (o baralho vai de 110 a 194). **2.** Pingue-pongue do Refletor sem
limite. **3.** Teto de 40 cartas no acúmulo. **4.** A Erupção Solar **pode** vencer a mão. **5.** O Cometa
vale +20 só no modo Pontos; na Mão única não tem punição extra. **6.** Os três foram feitos juntos.

Texto original das perguntas:

1. **Pacotes e quantidade:** com 10 jogadores e os três pacotes, o baralho tem 194 cartas e cerca de 40%
   delas são especiais. Vale ter um limite, ou uma opção "pacote substitui parte das cartas de ação base"?
2. **Pingue-pongue do Refletor:** fica liberado sem limite, ou cada acúmulo só pode ser refletido uma vez?
3. **Teto do acúmulo:** 40 é bom, ou o grupo prefere sem teto (com o monte reembaralhado, RU-10)?
4. **Erupção Solar vencendo a mão:** é divertido demais ou forte demais? Alternativa: ela não pode zerar a
   mão, sempre deixa 1 carta.
5. **Cometa no modo Mão única:** a compra de 1 por vez basta, ou falta uma punição no fim da partida?
6. **Ordem de implementação:** a sugestão é **Eclipse → Supernova → Órbita**, porque o Eclipse aproveita o
   que já existe (acúmulo, alvo, desafio), o Supernova amplia a escada de compras e a Órbita precisa de uma
   peça nova no estado (a zona de efeitos ativos).

---

## 3. Experiência na mesa (2D e 3D)

| ID     | Requisito                                                                                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RUV-1  | **Mão em leque** (reaproveita `fanLayout`). A mão pode passar de 20 cartas: o leque comprime e, no 2D, a barra rola na horizontal.                                    |
| RUV-2  | Cartas válidas ficam destacadas; as inválidas ficam opacas e não podem ser enviadas (o anfitrião confere mesmo assim).                                                |
| RUV-3  | Coringa: ao clicar, abre a escolha das 4 cores antes de enviar. Teclado: setas + Enter; Esc cancela.                                                                  |
| RUV-4  | Centro da mesa: monte de compra (clicável na sua vez) e descarte, com as últimas cartas levemente giradas para dar volume.                                            |
| RUV-5  | Indicador de **vez** (anel ou luz no boneco da vez) e de **sentido** (setas girando em volta da mesa, invertem com animação).                                         |
| RUV-6  | Cor atual visível sem depender só da cor: ícone ou padrão por cor (acessibilidade para daltônicos).                                                                   |
| RUV-7  | Botão **"SUN!"** grande quando você tem 2 cartas na sua vez ou 1 carta; botão **"Pegou!"** para os outros enquanto a janela estiver aberta. O boneco grita com balão. |
| RUV-8  | Cenas: +4 e Inverter têm efeito curto (carta voando com brilho, setas girando). Fim da mão: contagem de pontos carta a carta.                                         |
| RUV-9  | **2 jogadores**: a mesa precisa de um arranjo de 2 lugares (hoje `scene/seating.ts` vai de 3 a 10).                                                                   |
| RUV-10 | Sons novos: comprar, pular, inverter, +2/+4, "SUN!", "Pegou!" e vitória da mão. Música e volume reaproveitados.                                                       |

Atalhos: **C** compra, **P** passa (depois de comprar), **S** grita "SUN!", **M** larga as cartas na mesa ou pega de volta (no 3D). O **E** continua sendo a roda de emotes.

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
type CardColor = 'cyan' | 'pink' | 'yellow' | 'purple'; // decisão U0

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
      /** Cartas acumuladas por +2/+4 que o jogador da vez terá de comprar (RUC-1); 0 sem acúmulo. */
      readonly drawPenalty: number;
      /** Quem ficou com 1 carta e ainda pode ser pego por não avisar. */
      readonly lastCardRisk: PlayerId | null;
    }
  | { readonly kind: 'handOver'; readonly winnerId: PlayerId; readonly points: number }
  | { readonly kind: 'gameOver'; readonly winnerId: PlayerId };
```

Ações (`UnoAction`):

| Ação                                                                                       | Quem envia | Observação                                                                           |
| ------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `addPlayer`, `removePlayer`, `setConnected`, `updateSettings`, `startGame`, `resetToLobby` | anfitrião  | Mesmo papel do CAH.                                                                  |
| `playCard { cardId, color? }`                                                              | jogador    | `color` obrigatório para coringas e proibido nas outras.                             |
| `drawCard`                                                                                 | jogador    | Uma vez por vez. Com acúmulo, compra o total; com RUC-2, compra até sair uma válida. |
| `passTurn`                                                                                 | jogador    | Só depois de comprar.                                                                |
| `callLastCard`                                                                             | jogador    | Com 2 cartas na própria vez, ou com 1 carta a qualquer momento.                      |
| `catchLastCard { targetId }`                                                               | jogador    | Só enquanto `lastCardRisk === targetId`.                                             |
| `timeout`, `startNextHand`                                                                 | anfitrião  | Disparados pelos temporizadores.                                                     |
| `restoreHand { cardIds }`                                                                  | anfitrião  | Migração (seção 4.4).                                                                |

Configurações (`UnoSettings`): `scoring`, `targetScore`, `turnSeconds` e `houseRules` (`stacking`, `drawUntilPlayable`,
`jumpIn`, `sevenZero`, `wildDrawFourChallenge`); `stacking` e `drawUntilPlayable` começam ligadas.

Erros esperados (lista `UNO_ERRORS`, como `GAME_ERRORS`): `not-your-turn`, `card-not-in-hand`, `card-not-playable`,
`color-required`, `color-not-allowed`, `already-drew`, `must-draw-first`, `only-drawn-card`, `nothing-to-catch`,
`cannot-call-yet`, `penalty-pending` (com acúmulo, só vale responder com +2/+4 ou comprar), além dos de sala (`room-full`, `name-taken`, `not-enough-players`, `wrong-phase`...).

Funções exportadas: `createUnoGame(settings)`, `applyUnoAction(state, action, ctx)`, `getUnoPlayerView(state, id)`,
`restoreUnoGame(view, random)`, `isPlayable(card, top, color)` (a interface usa a mesma regra para destacar cartas),
constantes `UNO_MIN_PLAYERS = 2`, `UNO_MAX_PLAYERS = 10`, `UNO_HAND_SIZE = 7`, `UNO_DECK_SIZE = 110`.

### 4.4 Migração de anfitrião no SUN

O novo anfitrião só sabe o que estava na **visão dele**: a própria mão, o topo, a cor, o sentido, de quem era a vez,
os pontos e **quantas** cartas cada um tinha. Para reconstruir:

1. Recria o baralho completo (110 ids conhecidos) e tira a própria mão e a carta do topo.
2. Todas as outras cartas vão para um **monte provisório** embaralhado (o descarte antigo se perde, sem problema).
3. Cada jogador que volta envia a mão no `hello` (como no CAH). O motor aceita **só cartas que ainda estão no monte
   ou numa mão provisória** (a dele ou a de quem ainda não voltou, que recebe outra carta do monte no lugar) e **no
   máximo a quantidade que a visão mostrava** para aquele jogador (impede alguém de "inventar" uma mão menor ou trocar
   por cartas melhores além do que tinha). Faltando cartas, completa comprando do monte. Vale uma vez por jogador.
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
- `hello.hand` aceita até **110** ids (`UNO_DECK_SIZE`) (uma mão de Última Carta pode crescer muito); a validação por jogo fica no motor.
- Schemas do Uno em `protocol/src/schemas/uno.ts`, com `satisfies z.ZodType<...>` contra os tipos do motor, e testes
  do que é aceito e recusado (cor inválida, coringa sem cor, mão gigante, `value` fora de 0–9...).
- `SessionSnapshot.view` e `lastError` passam a usar a união dos dois jogos.
- **Aumentar `PROTOCOL_VERSION`**: foi para 9 na U1 (campo `game`), 10 com a regra "Trocar cartas" do CAH, 11 na U3 (mensagens do SUN), 12 na U6 (regras da casa novas e desafio do +4), 13 com o Espelho, a Sequência e a última jogada na visão, e **15** com os pacotes de cartas (1.11). Todos precisam recarregar depois de publicar.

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
  Inverter com 2 jogadores, compra e "jogar a comprada", janela do "SUN!", acúmulo de +2/+4, comprar até poder, prazo estourado, monte vazio,
  pontuação, entrada no meio, queda na própria vez, migração com mão inventada (recusada).
- **Simulação** (`uno.simulation.test.ts`, como a do CAH): milhares de partidas aleatórias conferindo invariantes:
  as **110 cartas sempre existem exatamente uma vez** (mãos + monte + descarte), há sempre um jogador da vez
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

| #   | Etapa                            | Entregável                                                                                                                                                                     | Tamanho |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| U0  | **Decisões** ✅                  | Nome final, nomes e cores das 4 cores, desenho das cartas (rascunho), confirmar regras e padrões da seção 2.                                                                   | Pequena |
| U1  | **Base comum** ✅                | `game-kit` extraído, adaptador no `host`, `game` no protocolo (só com o CAH), peças comuns de `features/match` em `shared/`. **O CAH funciona igual**, mesmos testes passando. | Média   |
| U2  | **Motor do SUN** ✅              | `engine-uno` com regras base (RU-01 a RU-12) **e as regras da casa ligadas por padrão (RUC-1 e RUC-2)**, testes e simulação. Sem rede e sem tela.                              | Média   |
| U3  | **Rede** ✅                      | Schemas do Uno, adaptador `unoGame`, temporizadores da vez, pular desconectados, entrada no meio. Testes com transporte em memória. `PROTOCOL_VERSION` 11.                     | Média   |
| U4  | **Protótipo 2D** ⭐ ✅           | Escolha do jogo ao criar sala, regras no lobby, **partida completa em 2D**. Primeiro teste com os amigos.                                                                      | Média   |
| U5  | **Mesa 3D** ✅                   | Cartas 3D com o visual próprio, monte e descarte, indicador de vez e sentido, mesa de 2 lugares, cenas curtas, sons novos.                                                     | Grande  |
| U6  | **Regras da casa + migração** ✅ | RUC-3 a RUC-5 e "Assumir controle" (seção 4.4): a mão do SUN continua depois da queda do anfitrião.                                                                            | Média   |
| U7  | **Polimento** ✅                 | Créditos, README, textos, acessibilidade (cores com ícone), E2E com 10 jogadores e build de produção.                                                                          | Pequena |

Comparação com o projeto original: U2 + U3 + U4 equivalem às etapas 1 a 3 do CAH, mas mais rápidas, porque rede,
sessão, reconexão e lobby já existem. Não há equivalente às etapas 5 a 7 (boneco, social, quarto): já estão prontas.

---

## 7. Riscos e cuidados

| Risco                                                        | Cuidado                                                                                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| A refatoração da U1 quebrar o CAH                            | Fazer a U1 sozinha, sem nada do Uno, e só seguir com todos os testes e fluxos E2E da etapa 9 passando.                            |
| Jogo de vez única trava se alguém some                       | RU-21/RU-22 (pular desconectado) + prazo por vez ligado por padrão.                                                               |
| Corrida no "Pegou!" e no "SUN!"                              | O anfitrião decide pela ordem de chegada; o motor fecha a janela na primeira ação válida.                                         |
| Mãos muito grandes (20+ cartas)                              | Leque comprimido, rolagem no 2D, `hello.hand` até 110, schemas sem limite de 10.                                                  |
| Mesa com 2 jogadores                                         | Arranjo próprio em `seating.ts` (frente a frente) e câmera ajustada.                                                              |
| Daltonismo                                                   | Cada cor com ícone/padrão próprio, não só a cor.                                                                                  |
| Versões diferentes do site entre amigos                      | `PROTOCOL_VERSION` (9 na U1, 11 na U3, 12 na U6, 13 depois, 15 com os pacotes) avisa "versão diferente"; pedir Ctrl + F5 a todos. |
| Nome do repositório e da página ("cartas-contra-humanidade") | Pode continuar; se quiser, renomear depois para algo como "mesa-de-cartas" (muda a URL do Pages).                                 |
