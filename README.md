# 🃏 Cartas Contra a Humanidade 3D

Jogos de cartas multiplayer **3D no navegador**, entre amigos, na mesma sala:

- **Cartas Contra a Humanidade** (3 a 10 jogadores), baseado em _Cards Against Humanity_;
- **SUN** (2 a 10 jogadores), um jogo de descarte com cartas e visual próprios, nas regras dos jogos
  tradicionais da família do Mau-Mau: combine cor, número ou símbolo e grite **"SUN!"** quando ficar com uma carta.
  O anfitrião troca de jogo no lobby, sem ninguém sair da sala. Regras e plano: [docs/ultima-carta.md](docs/ultima-carta.md).

Cada jogador é um boneco cartoon personalizável (formato de feijão, estilo Fall Guys), sentado ao redor de uma mesa num quarto bagunçado de gamer.

- **Sem servidor de jogo:** o navegador de um dos jogadores (o **anfitrião**) controla a partida, e os outros se conectam direto a ele por **WebRTC (P2P)**.
- **Hospedagem grátis:** a página é estática e fica no **GitHub Pages**.
- **Uso principal:** vários PCs na mesma rede Wi-Fi. Também funciona pela internet na maioria das redes.

> **Projeto sem fins comerciais.** As cartas vêm de [pentalpha/Cards-Against-Humanity-BR](https://github.com/pentalpha/Cards-Against-Humanity-BR),
> sob a licença [CC BY-NC-SA 2.0](https://creativecommons.org/licenses/by-nc-sa/2.0/), a mesma de _Cards Against Humanity_.
> Não venda nem monetize este jogo.

📄 Requisitos completos e plano de etapas: [docs/requisitos.md](docs/requisitos.md)

---

## Começando

**Pré-requisitos:** Node.js 22+ (recomendado 24, ver `.nvmrc`) e Git.

```bash
npm install        # instala as dependências de todos os módulos
npm run dev        # abre o jogo em http://localhost:5173
```

Para testar em outros PCs da mesma rede, abra o endereço "Network" que o `npm run dev` mostra no terminal
(ex.: `http://192.168.0.10:5173`). Se não abrir, libere o Node.js no Firewall do Windows.

### Testando a conexão

- **Um PC só:** abra várias abas (ou janelas anônimas). Cada aba é um jogador diferente.
- **Vários PCs:** use o site publicado (`https://kauedavi.github.io/cartas-contra-humanidade/`) ou o endereço
  "Network" do `npm run dev`. Um cria a sala e manda o código ou o link; os outros entram.
- **Recarregar a página (F5)** como jogador volta sozinho para a sala, com a mesma mão e os mesmos pontos.
  Já o botão **Sair** libera o lugar: quem sai e entra de novo começa do zero.
  Se o **anfitrião** sair, cair ou recarregar a página, a partida pausa e aparece o botão **Assumir controle**:
  quem clicar primeiro vira o novo anfitrião (mãos e pontos continuam; a rodada recomeça). Quem recarregou volta
  como jogador: a aba dele mostra "Voltando para a sala…" até alguém assumir.
- **Partida rápida para testar:** no lobby, o anfitrião pode baixar a meta para 3 pontos e desligar o tempo.
- **Sala de admin (testar sozinho):** digite o código **`ADM23`** no campo "Entrar". A sala roda só no seu
  navegador (sem internet e sem ninguém de fora), já com 3 bots, e a barra do topo ganha o menu **🛠 Admin**:
  - **Cartas:** todas as cartas do jogo escolhido (CAH ou SUN). Clicar numa carta a dá para você ou para um bot,
    como uma compra. No CAH, as pretas viram a próxima pergunta.
  - **Bots:** velocidade (pausados, lentos, normal, rápidos), pôr e tirar bots e ver a mão de cada um.
    No SUN eles jogam seguindo as regras (e às vezes esquecem o "SUN!", para testar o "Pegou!"); no CAH, aleatório.
  - **Partida:** voltar ao lobby e copiar a visão da partida em JSON (para relatar um bug).
- **Mesa 3D:** o mouse olha ao redor; `Esc` pula as cenas de cinema. PC fraco ou sem 3D? O botão **Ver em 2D**
  (no topo) troca para a interface 2D, e a escolha fica salva no navegador.
- Problemas de conexão? Abra o console do navegador (F12): em desenvolvimento, o PeerJS mostra logs.

### Comandos

| Comando                | O que faz                                                                      |
| ---------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`          | Servidor de desenvolvimento com recarga automática.                            |
| `npm run build`        | Gera o site final em `apps/web/dist/`.                                         |
| `npm run preview`      | Serve o build localmente, para conferir antes de publicar.                     |
| `npm test`             | Roda os testes de todos os módulos.                                            |
| `npm run typecheck`    | Verifica os tipos TypeScript de todos os módulos.                              |
| `npm run lint`         | Procura problemas de código e violações da arquitetura.                        |
| `npm run format`       | Formata todo o código (Prettier).                                              |
| `npm run check`        | **Tudo acima de uma vez.** Rode antes de cada commit; é o mesmo que a CI roda. |
| `npm run cards:import` | Regera o baralho (`packages/cards/data/`) a partir dos CSVs originais.         |

---

## Estrutura do projeto

O projeto é um **monorepo**: um repositório com vários módulos independentes (os _workspaces_ do npm).
Cada módulo tem uma responsabilidade única e declara de quem depende.

```
cartas-contra-humanidade/
├── apps/
│   └── web/                  🎨 FRONT-END: tudo o que o jogador vê e toca
│       ├── public/           arquivos servidos como estão (favicon, modelos 3D, sons)
│       └── src/
│           ├── app/          raiz da aplicação: troca de telas, providers globais
│           ├── features/     uma pasta por funcionalidade (lobby, partida, editor de skin, chat...)
│           ├── scene/        cena 3D compartilhada: o quarto (room/), mesa, câmera e o boneco (avatar/)
│           └── shared/       peças reutilizáveis: componentes de UI, hooks, estilos, utilitários
│
├── packages/
│   ├── game-kit/             ⚙️ BACK-END: peças comuns dos motores (sorte com semente, montes, resultado)
│   ├── engine/               ⚙️ BACK-END: regras do CAH (TypeScript puro)
│   ├── engine-uno/           ⚙️ BACK-END: regras do SUN, o segundo jogo (TypeScript puro)
│   ├── protocol/             ⚙️ BACK-END: formato das mensagens de rede (contrato)
│   ├── net/                  ⚙️ BACK-END: transporte P2P (WebRTC/PeerJS)
│   ├── host/                 ⚙️ BACK-END: o "servidor" que roda no navegador do anfitrião
│   ├── client/               ⚙️ o lado do jogador: conecta ao anfitrião, envia jogadas, recebe a visão
│   ├── bots/                 🤖 jogadores automáticos da sala de admin (ADM23), para testar sozinho
│   ├── cards/                🗂️ DADOS: baralhos + script de importação dos CSVs
│   └── customization/        👤 PERSONALIZAÇÃO: catálogo de chapéus, acessórios, expressões e formato da skin
│
├── docs/                     documentação (requisitos, decisões)
├── .github/workflows/        CI (verificações) + deploy automático no GitHub Pages
├── AGENTS.md                 regras de código para pessoas e IAs que mexem no projeto
└── README.md
```

### "Back-end" sem servidor?

Não existe servidor próprio na nuvem. O que seria o back-end (regras, validação, estado oficial da partida) roda
**dentro do navegador do anfitrião**. Mesmo assim, ele fica **isolado em módulos próprios**, sem nenhum
código de interface, exatamente como um back-end tradicional:

```
                ┌──────────── navegador do ANFITRIÃO ────────────┐
 jogador  ──►   │ net ──► protocol (valida) ──► host ──► engine  │
 (P2P)    ◄──   │ net ◄── visão filtrada ◄──── host ◄──          │
                │                                ▲               │
                │                     apps/web (a tela dele)     │
                └────────────────────────────────────────────────┘
```

### Mapa de dependências

Os módulos são organizados em camadas. Uma camada só pode importar camadas **abaixo** dela, **nunca acima**.
O ESLint bloqueia importações proibidas.

```
 camada 3   apps/web                                  (interface: React + 3D)
              │
 camada 2   host · client · bots                      (anfitrião, jogador e bots)
              │
 camada 1   protocol · net · cards · customization    (contratos, rede, dados)
              │
 camada 0   engine · engine-uno → game-kit            (núcleo: regras; o game-kit não depende de ninguém)
```

| Módulo               | Responsabilidade                                                                                | Pode usar             |
| -------------------- | ----------------------------------------------------------------------------------------------- | --------------------- |
| `@cah/game-kit`      | Peças comuns dos motores: aleatoriedade com semente, montes de cartas, `Result`.                | nada                  |
| `@cah/engine`        | Regras: rodadas, Czar, pontos, embaralhar, montar frases. Funções puras e testáveis.            | game-kit              |
| `@cah/engine-uno`    | Regras do SUN: vez, sentido, cartas especiais, acúmulo, "SUN!", pontos. Puras e testáveis.      | game-kit              |
| `@cah/protocol`      | Tipos e validação (zod) de cada mensagem da rede. Versionado.                                   | engine, customization |
| `@cah/net`           | Conexão P2P: criar e entrar em sala, enviar e receber. Exposto por uma interface `Transport`.   | nada                  |
| `@cah/host`          | Liga rede + protocolo + motor. Guarda o estado oficial e envia a cada um só o que ele pode ver. | camadas 0 e 1         |
| `@cah/cards`         | Baralhos em JSON e o script que os gera.                                                        | engine (tipos)        |
| `@cah/customization` | Catálogo de itens e o formato (schema) da skin.                                                 | nada                  |
| `@cah/client`        | Lado do jogador: conecta, se identifica a cada reconexão, envia jogadas, recebe a visão.        | camadas 0 e 1         |
| `@cah/bots`          | Bots da sala de admin: decidem a jogada pela própria visão e a enviam pela sessão.              | camadas 0 e 1         |
| `@cah/web`           | Interface React + cena 3D.                                                                      | todos acima           |

---

## Por que cada escolha

| Escolha                                 | Motivo                                                                                                                                                         | O que esperamos ganhar                                                                                                  |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Monorepo com npm workspaces**         | Separa back-end, front-end, dados e personalização em módulos de verdade, cada um com seu `package.json`. Usa o npm que você já tem, sem ferramenta extra.     | Fronteiras claras: dá para mexer na personalização sem medo de quebrar as regras. Cada módulo pode ser testado sozinho. |
| **TypeScript em modo estrito**          | Tipos pegam erros antes de rodar: carta sem `id`, mensagem com campo errado, `undefined` esquecido.                                                            | Menos bugs em produção e refatorações seguras. O editor autocompleta tudo.                                              |
| **Motor de regras puro** (`engine`)     | As regras são a parte mais delicada. Sem rede, sem tela e sem aleatoriedade escondida (o embaralhamento aceita semente), elas podem ser testadas com precisão. | Testes rápidos e confiáveis. Dá para reproduzir um bug com a mesma semente.                                             |
| **Anfitrião autoritativo**              | Só o anfitrião conhece o baralho e as mãos e valida cada jogada.                                                                                               | Ninguém vê a mão dos outros pelo console do navegador, e o estado nunca fica divergente entre jogadores.                |
| **Interface `Transport`** (`net`)       | O jogo depende de uma interface, não do PeerJS diretamente.                                                                                                    | Dá para trocar a biblioteca de rede, ou testar o anfitrião com uma rede falsa em memória.                               |
| **zod** (validação)                     | Dados que chegam pela rede vêm de outros navegadores e podem estar errados ou maliciosos. O zod valida e já gera o tipo TypeScript.                            | Uma skin ou mensagem inválida é rejeitada em vez de quebrar o jogo de todo mundo.                                       |
| **Vite**                                | Ferramenta de build moderna: abre o projeto em milissegundos e recarrega ao salvar.                                                                            | Ciclo de desenvolvimento rápido e build otimizado para o GitHub Pages.                                                  |
| **React**                               | Lobby, editor de skin, mão de cartas, chat e menus são muita interface com estado. É o ecossistema mais usado e com mais material.                             | Interface organizada em componentes reutilizáveis.                                                                      |
| **React Three Fiber** (etapa 4)         | Three.js escrito como componentes React. A cena 3D e a interface compartilham o mesmo estado.                                                                  | Um boneco 3D vira um componente `<Avatar skin={...} />`, simples de compor e manter.                                    |
| **CSS Modules + design tokens**         | CSS puro, que você já conhece, com escopo por componente (sem conflito de nomes). As cores e espaçamentos ficam centralizados em `tokens.css`.                 | Visual consistente, e o tema pode mudar em um só lugar.                                                                 |
| **Feature folders** (`features/`)       | Cada funcionalidade (chat, lobby...) guarda seus componentes, hooks e estilos juntos.                                                                          | Para mexer no chat, abra só `features/chat/`.                                                                           |
| **Vitest**                              | Testes rápidos, integrados ao Vite e com a mesma configuração do TypeScript.                                                                                   | Confiança para mudar o código.                                                                                          |
| **ESLint + Prettier**                   | O ESLint aponta erros e **bloqueia importações que quebram a arquitetura**. O Prettier formata tudo igual.                                                     | Código uniforme e arquitetura protegida automaticamente.                                                                |
| **GitHub Actions + Pages**              | A cada push na `main`, a CI verifica tudo e publica o site.                                                                                                    | Deploy sem esforço e sem publicar nada quebrado.                                                                        |
| **Baralho gerado por script**           | Os CSVs originais ficam intocados em `sources/`. O script limpa (encoding, espaços, lacunas) e gera o JSON. Um teste garante a integridade.                    | Rastreabilidade, e adicionar baralhos novos fica fácil.                                                                 |
| **Catálogo de personalização separado** | Os itens (id + nome) ficam em `customization`. O desenho 3D de cada item fica no front com o mesmo id.                                                         | Para criar um chapéu novo: uma linha no catálogo + um componente 3D.                                                    |

---

## Publicando no GitHub Pages (uma vez só)

1. Crie um repositório **público** no GitHub (ex.: `cartas-contra-humanidade`), **sem** README.
2. Na pasta do projeto:
   ```bash
   git add .
   git commit -m "chore: fundação do projeto (etapa 0)"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/cartas-contra-humanidade.git
   git push -u origin main
   ```
3. No GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Acompanhe na aba **Actions**. Quando ficar verde, o jogo estará em
   `https://SEU-USUARIO.github.io/cartas-contra-humanidade/`.

O endereço base (`/nome-do-repositorio/`) é definido automaticamente pelo workflow. Não é preciso configurar nada.

---

## Créditos

No jogo, os créditos ficam no botão **Créditos e licença** (tela inicial e painel ⚙ da sala).

- _Cards Against Humanity_ — [cardsagainsthumanity.com](https://cardsagainsthumanity.com) (CC BY-NC-SA 2.0)
- Tradução e adaptação BR — [pentalpha/Cards-Against-Humanity-BR](https://github.com/pentalpha/Cards-Against-Humanity-BR) (mesma licença)
- Pacotes oficiais extras (Caixas Vermelha, Azul, Absurda e Super, Brilha no Escuro e pacotes menores) — tradução e adaptação feitas para este projeto, em `packages/cards/sources/pacotes-oficiais` (mesma licença)
- **SUN:** regras de jogos tradicionais de descarte (domínio público); o nome, as cartas e o visual neon foram criados
  para este projeto e são desenhados em código. Não é afiliado ao UNO nem à Mattel.
- O quarto, os bonecos, os pôsteres, a música e os sons são feitos em código (sem arquivos de terceiros).
  Recursos de terceiros, se entrarem, serão listados aqui e em `apps/web/src/features/credits/credits.ts`.
- Bibliotecas: React, Three.js, React Three Fiber, PeerJS e Zod (MIT); o site é montado com Vite (MIT) e
  TypeScript (Apache 2.0). Os servidores públicos e gratuitos do PeerJS ajudam os navegadores a se encontrarem.
- Projeto de fãs, sem fins comerciais e sem ligação com a Cards Against Humanity LLC.
