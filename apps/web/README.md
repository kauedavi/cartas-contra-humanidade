# @cah/web — Front-end

**Camada 3.** Interface (React) + cena 3D (React Three Fiber). Só desenha e envia intenções; quem decide é o `host`.

```
src/
├── app/        raiz: troca de telas e providers globais
├── features/   uma pasta por funcionalidade, cada uma com index.ts público
│               home (criar/entrar), lobby (bonecos, jogadores e regras),
│               match (partida: mesa 3D com a interface 2D por cima, ou só 2D),
│               skin-editor (personalizar o boneco, com recorte da foto);
│               depois: chat, emotes...
├── scene/      peças 3D genéricas: sala, mesa, peões, cartas, câmera (index.ts)
│   │           e cálculos sem Three.js (lite.ts, para a lógica e os testes)
│   └── avatar/ o boneco: corpo, mãos, rosto em camadas (canvas), chapéus e acessórios
└── shared/     ui/ (componentes genéricos), styles/ (tokens + global), session/, skin/

## O boneco (`scene/avatar`)

- **Corpo:** peão torneado (`PawnBody`) + duas mãos de 4 dedos flutuando (`FloatingHands`).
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
