# @cah/web — Front-end

**Camada 3.** Interface (React) + cena 3D (React Three Fiber). Só desenha e envia intenções; quem decide é o `host`.

```
src/
├── app/        raiz: troca de telas e providers globais
├── features/   uma pasta por funcionalidade, cada uma com index.ts público
│               home (seu boneco + personalizar, nome, criar/entrar), lobby (bonecos, jogadores e regras),
│               match (partida: mesa 3D com a interface 2D por cima, ou só 2D),
│               skin-editor (personalizar o boneco, com recorte da foto);
│               depois: chat, emotes...
├── scene/      peças 3D genéricas: sala, mesa, bonecos, cartas, montes, câmera (index.ts)
│   │           e cálculos sem Three.js (lite.ts, para a lógica e os testes)
│   └── avatar/ o boneco: corpo, mãos flutuantes, rosto em camadas (canvas), chapéus e acessórios
└── shared/     ui/ (componentes genéricos), styles/ (tokens + global), session/, skin/,
                social/ (emotes e balões em andamento), audio/ (efeitos e música com Web Audio),
                match/ (peças da tela da partida comuns aos jogos: barra do topo, placar, aviso de erro,
                leque, contagem regressiva e presença)

## O boneco (`scene/avatar`)

- **Corpo:** feijão torneado (`BeanBody`) que se funde na cabeça pela tangente, perninhas e pés.
  A cabeça (`Head`) gira inteira com o chapéu e o acessório para onde o boneco olha.
- **Mãos:** sem braços: duas mãos grandes de 4 dedos (`Hands`/`HandModel`) flutuam ao lado do corpo, com os
  dedos apontando para longe dele. O leque de cartas (`HeldCards`) vira um montinho na mesa.
- **Animação (`rig/`):** tudo em funções puras e testadas. `rigTargets` decide a pose-alvo (em pé, à mesa,
  segurando as cartas, comemorando) e mistura as ações à toa de `idleActions` (sorteadas pelo tempo e por uma
  semente, sem estado); `avatarRig` persegue a pose suavemente. Os componentes só leem o rig no `useFrame`.
- **Presença:** à mesa, o boneco lê a cada quadro o que o jogador está fazendo (`readLive`), sem re-renderizar.
  O jogador local publica a dele em `shared/match/usePresence.ts` (mouse, mãos, carta em foco).
- **Rosto:** uma calota na frente da cabeça com uma textura desenhada num `<canvas>`, em camadas:
  foto → decalque de baixo → olhos e sobrancelhas → boca → extras (lágrimas, rubor...) → decalque de cima.
  Cada expressão é uma combinação de peças (`face/expressionFaces.ts`).
- **Chapéus e acessórios:** listas de peças simples (esfera, cilindro, cone...), só dados (`hats/`, `accessories/`).
  Alguns acessórios são desenhados no rosto em vez de modelados (máscaras, tapa-olho, batom: `face/faceDecals.ts`).
- **Adicionar um item:** inclua no catálogo do `@cah/customization` e o desenho aqui com o mesmo `id`.
  O TypeScript avisa se faltar o desenho de algum item do catálogo.
```

Regras: uma feature não importa outra feature (o que for comum vai para `shared/`), e os estilos usam
somente os tokens de `shared/styles/tokens.css`. Detalhes em [AGENTS.md](../../AGENTS.md).
