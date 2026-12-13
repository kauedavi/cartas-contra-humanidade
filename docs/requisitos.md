# Cartas Contra a Humanidade 3D — Documento de Requisitos

> Versão 1 · 12/12/2026 · Jogo casual entre amigos, **sem fins comerciais**.
> Cartas: [pentalpha/Cards-Against-Humanity-BR](https://github.com/pentalpha/Cards-Against-Humanity-BR) — licença **CC BY-NC-SA** (exige crédito; proibido vender).

---

## 1. Visão geral

Jogo de cartas multiplayer **3D no navegador (PC)**, de 3 a 10 jogadores, baseado em _Cartas Contra a Humanidade_.
Os jogadores são bonecos cartoon em formato de **feijão** (cabeção, mãos flutuantes e perninhas, estilo Fall Guys), sentados ao redor de uma mesa em uma sala
temática ("o quarto de um viciado em jogos"), em visão de **primeira pessoa**.

- **Sem servidor de jogo:** o navegador de um jogador (o **anfitrião**) controla a partida; os demais se conectam a ele por **WebRTC (P2P)**.
- **Hospedagem:** apenas a página estática, no **GitHub Pages** (grátis).
- **Uso principal:** vários PCs **na mesma rede Wi-Fi**, no mesmo ambiente. Jogar pela internet também funciona na maioria dos casos.

### Glossário

| Termo                    | Significado                                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| **Anfitrião (host)**     | O navegador que guarda o estado oficial da partida (baralho, mãos, pontos). É um papel técnico.          |
| **Czar**                 | O jogador que lê a carta preta e escolhe a vencedora da rodada. É um papel do jogo e muda a cada rodada. |
| **Carta preta**          | Pergunta ou frase com lacuna(s) `___`.                                                                   |
| **Carta branca**         | Resposta.                                                                                                |
| **Ponto de Genialidade** | Ponto ganho ao vencer uma rodada (a carta preta vai para o vencedor).                                    |

> **Atenção:** anfitrião e Czar são papéis diferentes. O anfitrião pode ser o Czar em uma rodada e não ser em outra.

---

## 2. Requisitos funcionais

### 2.1 Sala e conexão

| ID    | Requisito                                                                                                                                                                                                                             | Prioridade |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| RF-01 | Criar sala gera um **código curto** (ex.: `KX7P`) e um link de convite.                                                                                                                                                               | Alta       |
| RF-02 | Entrar na sala pelo código ou pelo link, informando um apelido. A tela inicial mostra o seu boneco e permite personalizá-lo antes de entrar.                                                                                          | Alta       |
| RF-03 | Lobby com a lista de jogadores, a pré-visualização de cada boneco e o botão "Pronto".                                                                                                                                                 | Alta       |
| RF-04 | O anfitrião configura as regras no lobby (ver 2.3) e inicia a partida (mínimo 3 jogadores, máximo 10).                                                                                                                                | Alta       |
| RF-05 | **Entrar no meio da partida:** o novo jogador assiste como espectador e entra ao **fim da rodada atual**, recebendo 10 cartas.                                                                                                        | Alta       |
| RF-06 | **Reconexão:** quem cair e voltar (mesmo navegador) recupera a **mão e a pontuação**. Nas rodadas em que esteve fora, não joga e não pontua. Se era o Czar, a rodada é passada ao próximo.                                            | Alta       |
| RF-07 | **Saída do anfitrião (migração):** se o anfitrião sair, o jogo pausa e aparece para todos um botão **"Assumir controle"**. O primeiro a clicar vira o novo anfitrião, a rodada atual é reiniciada e as mãos e pontos são preservados. | Média      |
| RF-08 | O anfitrião pode expulsar jogadores.                                                                                                                                                                                                  | Baixa      |

### 2.2 Regras do jogo — base (foco da primeira versão)

| ID    | Requisito                                                                                                            |
| ----- | -------------------------------------------------------------------------------------------------------------------- |
| RJ-01 | Cada jogador começa com **10 cartas brancas**.                                                                       |
| RJ-02 | O primeiro Czar é sorteado. Depois a vez segue a **ordem configurada** (padrão: sentido horário).                    |
| RJ-03 | O Czar revela uma carta preta. Os demais escolhem 1 carta branca, ou **2–3 nas cartas "Escolha 2/3"**, **em ordem**. |
| RJ-04 | **Tempo-limite** por jogada (configurável). Ao estourar, o sistema joga carta(s) aleatória(s) pelo jogador.          |
| RJ-05 | Respostas embaralhadas e **anônimas**. O Czar as revela uma a uma, mostrando a frase completa montada.               |
| RJ-06 | O Czar escolhe a vencedora, que ganha 1 ponto. A autoria de todas as respostas é revelada.                           |
| RJ-07 | Todos compram cartas até voltar a ter 10.                                                                            |
| RJ-08 | Fim: quem atingir a **meta de pontos** vence (padrão **7**, configurável).                                           |
| RJ-09 | Se o baralho acabar, as cartas descartadas são reembaralhadas (brancas e pretas).                                    |

### 2.3 Configurações do anfitrião

| Opção                     | Padrão                                                  |
| ------------------------- | ------------------------------------------------------- |
| Meta de pontos            | 7                                                       |
| Tempo para jogar cartas   | 60 s (ou desligado)                                     |
| Tempo para o Czar decidir | 60 s (ou desligado)                                     |
| Ordem do Czar             | Horário / anti-horário / vencedor da rodada / aleatório |
| Estilo de regras          | **Padrão** (o Czar escolhe) / Deus Está Morto           |
| Reiniciar o Universo      | Desligado (regra extra, combina com qualquer estilo)    |

### 2.4 Regras da casa (segunda prioridade)

| ID    | Regra                    | Comportamento                                                                                     |
| ----- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| RC-02 | **Reiniciar o Universo** | A qualquer momento fora da sua jogada, o jogador gasta 1 ponto para trocar quantas cartas quiser. |
| RC-03 | **Deus Está Morto**      | Sem Czar: todos votam (não é possível votar na própria resposta). Empate é decidido por sorteio.  |

**Como escolher (lobby):** "Estilo de regras" é uma lista com **Padrão** (o Czar escolhe, regra oficial) e
**Deus Está Morto**; novos estilos entram nessa lista. "Reiniciar o Universo" é uma **regra extra** (caixinha), que
vale junto com qualquer estilo. No Deus Está Morto, as respostas aparecem todas abertas, o prazo do Czar vira o
prazo da votação (ao acabar, valem os votos dados) e quem cai deixa de ser esperado.
| Futuro | Rando Cardrissian (jogador-robô), Apostas, Sobrevivência, Negócio Sério, Armado até os Dentes, Eu Nunca, Haicai final | A arquitetura de regras deve permitir adicioná-las depois. |

### 2.5 Cartas

| ID    | Requisito                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RD-01 | Usar **somente as cartas em português** do repositório.                                                                                                                                                                               |
| RD-02 | Um script de importação converte os CSVs em `cartas.json`, corrigindo encoding quebrado (`‚` → `é` etc.), espaços duplos e lacunas de tamanhos diferentes, e detectando quantas respostas cada carta pede (lacunas + marcador `(2)`). |
| RD-03 | **Preparado para baralhos extras:** formato de baralho com `id`, `nome` e listas de cartas, para no futuro ser possível ativar ou desativar pacotes (ex.: "piadas internas").                                                         |
| RD-04 | Tela de **créditos** com a licença CC BY-NC-SA e os autores das cartas e dos recursos usados. ✅                                                                                                                                      |

**Conteúdo atual:** 115 pretas (96 pedem 1 resposta, 16 pedem 2 e 3 pedem 3) e 491 brancas. Arquivo gerado: `packages/cards/data/br-base.json`.

### 2.6 Personagem e personalização

**Corpo:** boneco cartoon em formato de feijão: cabeça redonda que se funde num corpo de pera, duas mãos flutuantes de
4 dedos (sem braços), perninhas curtas e pés arredondados (referência: Fall Guys).

| ID    | Requisito                                                                                                                                                                                                                                                        |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RP-01 | **Cor do corpo:** seletor de cor livre e paleta pronta. Cor das mãos separada (opcional).                                                                                                                                                                        |
| RP-02 | **Foto/imagem no rosto:** upload de PNG/JPG/WebP ou **link de imagem** (baixado pelo próprio navegador; vai pela rede só a foto recortada, nunca o link), com **ferramenta de recorte** (mover, zoom e girar, recorte circular). A imagem cobre o rosto inteiro. |
| RP-03 | **Camadas combináveis:** cada camada (foto, olhos, boca, acessório de rosto, chapéu) pode ser ligada ou desligada de forma independente. Dá para usar foto com acessórios por cima, só olhos cartoon, ou os dois.                                                |
| RP-04 | **Olhos** com várias expressões, trocadas automaticamente por eventos e por emotes.                                                                                                                                                                              |
| RP-05 | **Bocas** combinando com as expressões.                                                                                                                                                                                                                          |
| RP-06 | **Chapéus** e **acessórios de rosto** (lista inicial abaixo).                                                                                                                                                                                                    |
| RP-07 | A skin fica salva no navegador (localStorage) e é enviada aos outros jogadores ao entrar. A imagem é comprimida para 256×256 WebP.                                                                                                                               |
| RP-08 | O editor de skin fica acessível pelo lobby e tem pré-visualização 3D giratória.                                                                                                                                                                                  |

**Lista inicial (expansível):**

- **Expressões (olhos + boca):** neutro, feliz, rindo, gargalhada (lágrimas), sorriso malicioso, apaixonado, bravo, furioso (veia saltando), chocado, enojado, triste, chorando, entediado, sono/dormindo, desconfiado (olhar de lado), convencido, envergonhado/corado, "morto" (olhos em X), confuso (espiral), estrelas nos olhos (ganhou).
- **Chapéus:** cartola, boné (normal e virado para trás), coroa, chapéu de bruxo, cowboy, pirata, viking, chef, festa (cone), cone de trânsito, capacete de obra, chapéu de papel alumínio, sombrero, gorro de Papai Noel, touca de banho, tiara de unicórnio, auréola, chifres de diabo, panela, caixa de pizza na cabeça.
- **Acessórios de rosto:** bigode (vários estilos), barba, monóculo, binóculo, óculos escuros, óculos nerd, óculos de coração, óculos 3D, nariz de palhaço, cachimbo, charuto, chupeta, tapa-olho, máscara de ninja, máscara cirúrgica, band-aid, piercing, dente de ouro, batom.

**Expressões automáticas (RP-04):** o Czar fica entediado enquanto espera e desconfiado ao julgar; quem já jogou fica
convencido; o vencedor da rodada ri e os outros reagem (triste, bravo, chocado ou enojado); no fim, o campeão fica
com estrelas nos olhos e os outros choram; quem cai "dorme". Fora disso, vale a expressão padrão da skin.

**Presença na mesa:** cada boneco mostra o que o jogador está fazendo de verdade. A cabeça segue o mouse dele (o
mesmo olhar da câmera em primeira pessoa); enquanto ele olha a mão, o boneco segura o leque de cartas (só o verso)
e levanta a carta que está com o mouse em cima; ao abaixar as cartas, ele as larga na mesa e volta a olhar ao
redor. Parado, o boneco faz coisas à toa (coçar a cabeça, se espreguiçar, tamborilar na mesa, mão no queixo...).
Os montes de compra ficam na mesa: as cartas voam do monte para a mão de quem compra, e o Czar pega a carta preta
do monte e a põe no centro. Essas informações vão por uma mensagem leve (`presence`), fora do estado da partida.

### 2.7 Emotes, animações e chat

| ID    | Requisito                                                                                                                                                                                             |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RE-01 | **Roda de emotes** (tecla de atalho, ex.: segurar `E`) com 8 a 12 opções.                                                                                                                             |
| RE-02 | Emotes de **mão:** dedo do meio, joinha, joinha para baixo, aplauso, facepalm, acenar, apontar, socar a mesa, "chef's kiss", dar de ombros, mão no queixo (pensativo), contar dinheiro (para o Czar). |
| RE-03 | Emotes de **rosto:** trocam a expressão por alguns segundos (irritado, rindo, chocado...).                                                                                                            |
| RE-04 | **Animações automáticas:** segurar o leque de cartas, jogar a carta na mesa, coroa aparecendo no Czar, comemorar ao ganhar ponto, cara de entediado quando estiver esperando muito tempo. ✅          |
| RE-07 | Ao fazer um emote de mão, o boneco larga as cartas na mesa; a tecla `C` volta a pegá-las.                                                                                                             |
| RE-05 | **Chat lateral retrátil** no canto, com notificação de mensagem nova quando fechado. Mensagens também aparecem como balão rápido acima do boneco.                                                     |
| RE-06 | Limite de frequência para emotes e chat (evitar spam).                                                                                                                                                |

### 2.8 Câmera e cena

| ID    | Requisito                                                                                                                                                                                                                                                                                                               |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RV-01 | **Primeira pessoa**, sentado no seu lugar da mesa. O mouse olha ao redor dentro de um limite (não gira 360°).                                                                                                                                                                                                           |
| RV-02 | **Momentos cinematográficos** (fora da escolha de carta): abertura da partida (passeio pela sala), revelação da carta preta, revelação das respostas pelo Czar, vencedor da rodada (close no boneco), vitória final. Todos podem ser pulados.                                                                           |
| RV-03 | A **mão de cartas** fica em interface 2D sobre o 3D, para leitura confortável. As cartas jogadas na mesa são 3D.                                                                                                                                                                                                        |
| RV-04 | Mesa redonda que se adapta de 3 a 10 lugares (cadeiras distribuídas igualmente).                                                                                                                                                                                                                                        |
| RV-05 | **Sala "quarto do viciado em jogos":** caixas de pizza empilhadas, latas de energético, pôsteres paródia, setup gamer com luz RGB, pufe, controles espalhados, roupa no chão, prateleira de bonecos, cortina blackout, luminária, mancha suspeita no tapete. Estilo **cartoon humorístico** (referência: Fall Guys). ✅ |
| RV-06 | Opção de qualidade gráfica (baixa/média/alta) para PCs mais fracos. ✅                                                                                                                                                                                                                                                  |

**O quarto (RV-05):** tudo é feito em código, com formas arredondadas e texturas pintadas em canvas, sem arquivos de
modelo, no mesmo estilo cartoon dos bonecos. A mesa fica no centro e os móveis ficam encostados nas paredes, fora do
anel das cadeiras (um teste garante isso até na mesa de 10 lugares):

- **Norte:** setup gamer com dois monitores (um joguinho de plataforma e a tela "VOCÊ MORREU"), teclado e fitas de
  LED RGB que mudam de cor devagar, gabinete com fans RGB e a cadeira gamer puxada para o lado.
- **Leste:** janela com a noite lá fora (lua, estrelas e prédios), cortina blackout meio aberta e a prateleira de
  bonecos (mini feijões, robô, troféu, espada).
- **Sul:** cama bagunçada, roupa no chão, abajur no canto e a porta.
- **Oeste:** torre de caixas de pizza (com uma fatia esquecida em cima) e o pufe com um **gato dormindo** (respira,
  mexe o rabo e solta "Zzz").
- **Centro:** luminária pendurada em cima da mesa (a luz principal), tapete redondo com a mancha suspeita, latas de
  energético e controles espalhados, e seis pôsteres paródia de jogos inventados (lista em `posterCatalog.ts`).

A sala gira junto com os lugares, então ela fica igual para todo mundo: se o gato aparece atrás do Caio na sua tela,
ele aparece atrás do Caio na tela de todos. Quem pede menos movimento ao sistema vê o RGB e o gato parados.

**Qualidade gráfica (RV-06):** no botão ⚙ (ajustes), junto com o som. Fica salva no navegador. Na primeira vez, o jogo
escolhe sozinho: **baixa** se o PC tiver até 4 núcleos ou até 4 GB de memória; senão, **média**. A **alta** é só manual,
porque o navegador não informa nada sobre a placa de vídeo.

| Nível | Sombras                  | Luzes coloridas (RGB, abajur) | Luar | Latas e controles | Densidade de pixels |
| ----- | ------------------------ | ----------------------------- | ---- | ----------------- | ------------------- |
| Baixa | Não                      | Não (só o brilho das peças)   | Não  | Não               | 1×                  |
| Média | Sim (luminária, 1024 px) | Sim                           | Não  | Sim               | até 1,5×            |
| Alta  | Sim (luminária, 2048 px) | Sim                           | Sim  | Sim               | até 2×              |

### 2.9 Áudio

| ID    | Requisito                                                                                                               |
| ----- | ----------------------------------------------------------------------------------------------------------------------- |
| RA-01 | Efeitos: embaralhar, comprar, jogar carta, virar carta, ponto ganho, vitória, timer acabando, mensagem de chat, emotes. |
| RA-02 | Música ambiente **opcional**, com volume separado para música e efeitos.                                                |

---

## 3. Requisitos não funcionais

| ID     | Requisito                                                                                                                                    |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| RNF-01 | **Plataforma:** navegadores de PC (Chrome, Edge, Firefox) atualizados. Celular fica fora do escopo por enquanto.                             |
| RNF-02 | **Desempenho:** 60 FPS em PC intermediário na qualidade média, com 10 jogadores.                                                             |
| RNF-03 | **Rede:** latência de jogada menor que 200 ms na mesma rede. Mensagens pequenas (JSON), com imagens enviadas só uma vez.                     |
| RNF-04 | **Integridade:** apenas o anfitrião conhece o baralho e as mãos. Cada jogador recebe somente o que pode ver. O anfitrião valida toda jogada. |
| RNF-05 | **Custo zero:** GitHub Pages, servidor de sinalização gratuito do PeerJS e recursos gráficos e sonoros gratuitos (CC0).                      |
| RNF-06 | **Código:** TypeScript. As regras do jogo ficam separadas da rede e da interface, com testes automatizados.                                  |
| RNF-07 | **Idioma:** interface em português.                                                                                                          |

---

## 4. Arquitetura

```
┌──────────────────────── Navegador do ANFITRIÃO ────────────────────────┐
│  Motor de Regras (TS puro)  ←→  Estado oficial (baralho, mãos, pontos)  │
│          ↑ ações validadas          ↓ "visões" filtradas por jogador    │
│  Camada de Rede (PeerJS / WebRTC DataChannel)                           │
└───────────────┬───────────────┬───────────────┬────────────────────────┘
                │ P2P           │ P2P           │ P2P
          [Jogador 2]     [Jogador 3]  ...  [Jogador 10]
           Cena 3D + UI   Cena 3D + UI        Cena 3D + UI

  Sinalização (apenas para iniciar a conexão): servidor gratuito do PeerJS
  Página: GitHub Pages
```

- O anfitrião também é um jogador: ele roda o motor **e** a cena, e conversa com o próprio motor sem passar pela rede.
- **Mesma rede Wi-Fi:** o WebRTC conecta direto pelos IPs locais (rápido e estável). A internet só é usada no instante da sinalização.
- **Internet (casas diferentes):** funciona na maioria das redes. Algumas operadoras (NAT simétrico, 4G) podem exigir um servidor TURN. Isso fica opcional e configurável.

### Migração de anfitrião (RF-07)

1. Todos detectam a queda do anfitrião (heartbeat ou canal fechado) e tentam reconectar ao **mesmo código de sala**.
2. O jogo pausa e, depois de 3 s, aparece o botão **"Assumir controle"**.
3. Quem clica registra o código da sala no servidor de sinalização. O servidor só deixa um navegador usar cada
   código, então **o primeiro vence**; os outros acabam reconectando a ele sozinhos, e o link de convite continua
   valendo. Se o anfitrião caiu sem fechar a aba, o código só é liberado quando o servidor percebe (até ~1 min).
4. O novo anfitrião começa com o que ele já sabia (placar, jogadores, regras, skins e chat). Ao reconectar, cada
   jogador envia **a própria mão** junto com a identificação (`hello`). A resposta (`welcome`) diz quem é o
   anfitrião atual, e o lobby e o placar passam a marcá-lo com 🏠.
5. O novo anfitrião refaz o baralho (todas as cartas − a mão dele), devolve a cada um só as cartas que ainda estão no
   monte (ninguém "pega" a carta de outro) e **reinicia a rodada** quando houver 3 jogadores conectados.
6. Se o anfitrião **recarregar a página (F5)**, a aba dele volta como jogador: mostra "Voltando para a sala…" até
   alguém assumir e então reencontra a mesa, com os pontos (a mão é nova: ela só existia na memória da página).
7. Limites conhecidos: o descarte não é público, então cartas já usadas podem voltar mais cedo; e, como o novo
   anfitrião não conhece os tokens secretos, o primeiro a se apresentar com o id de um jogador fica com o lugar.

### Pilha tecnológica

| Camada            | Tecnologia                                                    | Por quê                                                         |
| ----------------- | ------------------------------------------------------------- | --------------------------------------------------------------- |
| Linguagem / build | **TypeScript + Vite**                                         | Tipagem, build rápido, deploy estático.                         |
| Interface         | **React**                                                     | Lobby, editor de skin, mão de cartas, chat e menus.             |
| 3D                | **Three.js** via **React Three Fiber**                        | Cena declarativa integrada ao React.                            |
| Estado local      | Lojas próprias + `useSyncExternalStore` do React              | Estado simples compartilhado entre UI e cena, sem dependência.  |
| Rede              | **PeerJS** (WebRTC)                                           | P2P com sinalização gratuita.                                   |
| Recorte de imagem | **Canvas próprio** (sem biblioteca)                           | RP-02: mover, zoom e girar em ~150 linhas testadas.             |
| Áudio             | **Web Audio API** (do navegador)                              | Efeitos e música gerados na hora: sem arquivos nem dependência. |
| Testes            | **Vitest**                                                    | Motor, protocolo, rede, anfitrião e lógica da interface.        |
| Deploy            | **GitHub Actions → GitHub Pages**                             | Publica a cada push.                                            |
| Assets 3D/som     | **Gerados em código** (geometrias, texturas em canvas, áudio) | Sem arquivos de terceiros: nada a licenciar e carrega rápido.   |

---

## 5. Fora do escopo (por enquanto)

- Versão para celular.
- Chat de voz (usar Discord ou conversar pessoalmente).
- Contas, login, ranking global, salvamento de partidas.
- Cartas em inglês.
- Baralhos personalizados (a estrutura fica preparada, RD-03).
- Regras da casa além das listadas em 2.4.

---

## 6. Plano de etapas

Cada etapa termina com algo **jogável ou testável**.

| #   | Etapa                            | Entregável                                                                                                            |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 0   | ✅ **Fundação**                  | Projeto Vite + TS + React, repositório no GitHub, deploy automático no Pages, script que gera `cartas.json`.          |
| 1   | ✅ **Motor de regras**           | Regras base + "Escolha 2/3" + tempo-limite, em TS puro com testes. Sem rede e sem gráficos.                           |
| 2   | ✅ **Rede**                      | Criar e entrar em sala por código, anfitrião autoritativo, reconexão, entrada no meio da partida.                     |
| 3   | ✅ **Protótipo 2D** ⭐           | **Partida completa jogável em 2D** (cartas na tela, sem 3D). Primeiro teste real com os amigos na mesma rede.         |
| 4   | ✅ **Mesa 3D**                   | Mesa, lugares de 3 a 10, cartas 3D animadas, câmera em primeira pessoa e momentos cinematográficos. Peões simples.    |
| 5   | ✅ **Personagem**                | Boneco feijão com mãos flutuantes, olhar e leque sincronizados, ações à toa, montes de compra, editor de skin e foto. |
| 6   | ✅ **Social**                    | Emotes (mão e rosto), roda de emotes, chat lateral, sons e música.                                                    |
| 7   | ✅ **A sala**                    | Quarto do viciado em jogos, iluminação, pôsteres, qualidade gráfica.                                                  |
| 8   | ✅ **Regras da casa + migração** | Reiniciar o Universo, Deus Está Morto, "Assumir controle".                                                            |
| 9   | ✅ **Polimento**                 | Créditos, ajustes, correção de bugs, testes com 10 jogadores.                                                         |
