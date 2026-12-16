# AGENTS.md — Guia de código do projeto

Regras para **qualquer pessoa ou agente de IA** que escreva código neste repositório.
Visão geral, estrutura e comandos: [README.md](README.md). Requisitos: [docs/requisitos.md](docs/requisitos.md).

---

## 1. Antes de terminar qualquer tarefa

```bash
npm run check   # formatação + lint + tipos + testes (o mesmo que a CI roda)
```

A tarefa **não está pronta** se o `check` falhar. Se alterar a interface, rode também `npm run build`.
Não desative regras do lint, não use `@ts-ignore` e não pule testes para "passar". Corrija a causa.

---

## 2. Arquitetura (regras invioláveis)

### Camadas

```
camada 3   apps/web                                (interface)
camada 2   packages/host · client · bots           (anfitrião, jogador e bots)
camada 1   protocol · net · cards · customization  (contratos, rede, dados)
camada 0   packages/engine · engine-uno → game-kit  (núcleo)
```

- Uma camada só importa camadas **abaixo**. Nunca importe "para cima" nem crie ciclos.
  Na camada 0, os motores de regras (`engine` do CAH e `engine-uno` do SUN) só importam o `game-kit` (peças comuns), nunca um ao outro, e o `game-kit` não importa ninguém.
  Exceção na camada 1: `protocol` usa o schema da skin de `customization` (sem ciclo: `customization` não importa ninguém).
- Importe pacotes **apenas pela porta da frente**: `import { x } from '@cah/engine'`. Nunca use `@cah/engine/src/...`.
- Tudo o que um pacote expõe passa pelo seu `src/index.ts`. Se algo não está lá, é interno.
- O ESLint aplica essas regras (`eslint.config.js`). Ao criar um pacote novo, adicione as fronteiras dele lá.

### Onde cada coisa mora

| Preciso...                                          | Lugar                                                                       |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| Mudar uma regra do jogo                             | `packages/engine` (CAH) ou `packages/engine-uno` (SUN)                      |
| Peça comum aos motores (sorte, montes, `Result`)    | `packages/game-kit`                                                         |
| Ligar um jogo ao anfitrião (estado, visão, prazos)  | `packages/host/src/games` (um `GameAdapter` por jogo)                       |
| Criar ou alterar uma mensagem de rede               | `packages/protocol` (aumente `PROTOCOL_VERSION` se quebrar compatibilidade) |
| Mexer em conexão, reconexão, WebRTC                 | `packages/net`                                                              |
| Ligar mensagens ao motor, filtrar o que cada um vê  | `packages/host`                                                             |
| Lado do jogador (sessão remota, reconexão)          | `packages/client`                                                           |
| Como os bots da sala de admin (`ADM23`) jogam       | `packages/bots` (a sala em si: `apps/web/src/shared/admin`)                 |
| Sessão no React (criar/entrar/sair, F5, identidade) | `apps/web/src/shared/session`                                               |
| Adicionar ou corrigir cartas                        | `packages/cards` (nunca edite `data/` à mão; rode o script)                 |
| Adicionar chapéu, acessório, expressão ou cor       | `packages/customization` (dados) + `apps/web/src/scene/avatar` (desenho 3D) |
| Tela, componente, interação                         | `apps/web/src/features/<funcionalidade>`                                    |
| Componente ou hook usado por várias features        | `apps/web/src/shared` (peças da tela da partida: `shared/match`)            |
| Objeto 3D do cenário (sala, mesa, luz, câmera)      | `apps/web/src/scene`                                                        |

### Princípios de domínio

- **`engine` é puro:** sem DOM, sem `Date.now()`, sem `Math.random()` escondido, sem rede e sem React. Tempo e aleatoriedade entram como parâmetro (`RandomSource`, `now`). As funções recebem estado e devolvem um **novo** estado, sem modificar o recebido.
- **O anfitrião é a autoridade:** o cliente só envia **intenções** ("quero jogar a carta X"). Quem decide se pode é o `host` + `engine`.
- **Nunca confie na rede:** todo dado recebido passa por um schema zod (`protocol`, `customization`) antes de ser usado. Se for inválido, rejeite ou use um padrão, mas nunca quebre o jogo.
- **Privacidade das mãos:** o `host` envia a cada jogador só a visão dele. Nunca transmita o estado completo.

---

## 3. TypeScript

- Modo `strict` + `noUncheckedIndexedAccess` estão ligados. Trate `undefined` explicitamente.
- **Proibido `any`.** Para dados desconhecidos use `unknown` e valide com zod.
- Evite `as` (asserção de tipo). Só use quando a garantia vier de fora do sistema de tipos (ex.: JSON validado por teste), sempre com um comentário explicando.
- Prefira `readonly` e `readonly T[]` em tipos de domínio. Estado é imutável.
- Use `import type` para importar só tipos (o lint corrige automaticamente).
- Modele estados como **uniões discriminadas**, não com vários booleanos:
  ```ts
  type Phase =
    | { kind: 'lobby' }
    | { kind: 'playing'; czarId: PlayerId; deadline: number | null }
    | { kind: 'judging'; czarId: PlayerId }
    | { kind: 'finished'; winnerId: PlayerId };
  ```
- Use `switch` exaustivo nas uniões (o TypeScript avisa quando faltar um caso).
- **Nada de `enum`.** Use união de strings (`'clockwise' | 'random'`) ou um objeto `as const`.

---

## 4. Clean Code

- **Nomes revelam a intenção:** `drawWhiteCards(count)`, e não `get(n)`. Booleanos começam com `is/has/can/should`.
- **Funções pequenas e com uma responsabilidade.** Se precisar de "e" para descrever a função, divida em duas.
- **Retorno antecipado** em vez de `if` aninhado.
- **Sem números mágicos:** `HAND_SIZE`, `MAX_PLAYERS`. Constantes ficam perto de onde fazem sentido, ou em `settings.ts`.
- **Sem código morto** nem código comentado. O histórico do Git guarda o passado.
- **Sem duplicação de regra.** Se a mesma lógica aparece em dois lugares, ela pertence a uma camada mais baixa.
- **Comentários explicam o _porquê_**, não o _quê_. Use JSDoc (`/** */`) em tudo o que é exportado.
- **Erros:** lance `Error` com mensagem clara em português quando for bug do programador. Para falhas esperadas (mensagem inválida, sala cheia), devolva um resultado tipado (`{ ok: false, reason: 'room-full' }`), sem exceção.
- Arquivos com mais de ~200 linhas provavelmente fazem coisas demais. Divida.

---

## 5. Convenções

| Item              | Convenção                                                                            |
| ----------------- | ------------------------------------------------------------------------------------ |
| Idioma do código  | **Inglês** para identificadores (variáveis, funções, tipos, arquivos).               |
| Idioma do texto   | **Português (pt-BR)** para textos da interface, comentários, docs, testes e commits. |
| Componentes React | `PascalCase.tsx`, um componente exportado por arquivo, export nomeado.               |
| Hooks             | `useAlgo.ts`                                                                         |
| Outros arquivos   | `camelCase.ts` / `kebab-case` para pastas                                            |
| Estilos           | `Componente.module.css` ao lado do componente                                        |
| Testes            | `arquivo.test.ts` ao lado do arquivo testado                                         |
| Exports           | **Nomeados** (sem `export default`, exceto onde a ferramenta exigir, ex.: configs)   |
| Alias no front    | `@/` aponta para `apps/web/src`                                                      |

**Commits** seguem _Conventional Commits_, em português:
`feat(engine): adiciona rodízio do Czar`, `fix(net): reconecta após queda`, `docs: atualiza README`.
Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`, `perf`.

---

## 6. Front-end (apps/web)

### React

- Somente **componentes de função** e hooks.
- Um componente faz uma coisa. Lógica com estado vai para um **hook próprio** (`useRandomRound`); o componente só desenha.
- Cada feature tem um `index.ts` que exporta só o que outras partes podem usar.
- Uma feature **não importa outra feature**. Se as duas precisam de algo, mova para `shared/`.
- Estado:
  - local, de um componente → `useState`;
  - compartilhado entre telas e a cena 3D → store **Zustand** da feature (etapa 2+), com seletores (`useStore(s => s.x)`) para evitar renderizações extras;
  - estado do jogo → vem **somente** do anfitrião. Não duplique as regras no cliente.
- Nada de `useEffect` para calcular dados derivados. Calcule durante a renderização, ou com `useMemo` se for caro.
- Listas sempre com `key` estável (id), nunca com o índice, quando os itens podem mudar de ordem.

### Estilos

- **CSS Modules** (`*.module.css`). Nada de estilos inline, exceto valores dinâmicos (ex.: cor da skin).
- Use apenas **tokens** de `shared/styles/tokens.css` (`var(--space-4)`, `var(--color-accent)`). Precisa de um valor novo? Crie um token.
- Layout com flex/grid. Unidades `rem` para tamanhos e `dvh/dvw` para tela cheia.

### Acessibilidade e UX

- Elementos clicáveis são `<button>` ou `<a>`, nunca `<div onClick>`.
- Todo controle precisa ser usável **pelo teclado** e ter foco visível.
- Imagens com `alt`; ícones sozinhos com `aria-label`.
- Respeite `prefers-reduced-motion` em animações da interface.
- Todo texto visível em **português**.

### 3D (React Three Fiber, etapa 4+)

- **Nunca chame `setState` dentro de `useFrame`.** Anime alterando refs (`ref.current.position.x = ...`).
- Reaproveite geometrias e materiais (`useMemo` ou fora do componente). Não crie objetos novos a cada frame.
- Carregue modelos com `useGLTF` e texturas com `useTexture` (com cache), e pré-carregue os assets da sala.
- Modelos `.glb` otimizados (Draco/meshopt) e texturas `.webp`/`.ktx2` com no máximo 1024 px.
- Sombras e pós-processamento respeitam o nível de qualidade gráfica escolhido pelo jogador.
- A interface 2D (mão de cartas, chat, menus) fica **fora** do `<Canvas>`, em HTML por cima da cena.

---

## 7. Testes

- **engine:** toda regra nova vem com teste. Use `createSeededRandom(seed)` para resultados determinísticos
  e os utilitários de `packages/engine/src/testing/fixtures.ts` (`startedGame`, `playAll`, `playRound`, `act`, `expectError`...).
  Regra nova que mexe em cartas ou pontos: inclua o evento na simulação (`game.simulation.test.ts`), que confere as invariantes.
- **protocol / customization:** teste o que é aceito **e** o que é rejeitado.
- **cards:** o teste de integridade do baralho precisa passar após cada importação.
- **web:** teste hooks e lógica de apresentação. Não teste detalhes de implementação de componentes.
- Nomes de teste em português, descrevendo o comportamento: `it('passa o Czar no sentido horário')`.
- Testes não dependem de rede, de relógio real nem de ordem de execução.
- Em testes, `valor!` é permitido (o lint libera): se a premissa falhar, o teste quebra, que é o que queremos. No código de produção, continua proibido.

---

## 8. Dependências e assets

- Antes de adicionar uma biblioteca, verifique se a plataforma ou o código atual já resolve. Cada dependência nova precisa de justificativa.
- Instale no **workspace que usa**: `npm install <pacote> -w @cah/web`.
- Assets de terceiros: somente licenças compatíveis (CC0, CC BY). Registre a origem e a licença na seção **Créditos** do README.
- O projeto é **não comercial** (licença CC BY-NC-SA das cartas). Não adicione anúncios, cobranças ou nada que monetize o jogo.

---

## 9. Segurança

- Nada de `dangerouslySetInnerHTML` com texto vindo de jogadores (chat, apelidos, cartas personalizadas). O React já escapa o texto quando usado normalmente.
- Imagens de rosto: aceite apenas `data:image/*`, redimensione para 256×256 e respeite `MAX_FACE_IMAGE_BYTES`.
- Limite tamanho e frequência de mensagens recebidas (chat, emotes) no `host`.
- Nunca commite `.env` ou chaves de API.
