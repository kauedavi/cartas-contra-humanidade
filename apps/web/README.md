# @cah/web — Front-end

**Camada 3.** Interface (React) + cena 3D (React Three Fiber). Só desenha e envia intenções; quem decide é o `host`.

```
src/
├── app/        raiz: troca de telas e providers globais
├── features/   uma pasta por funcionalidade, cada uma com index.ts público
│               home (criar/entrar), lobby (jogadores + regras),
│               match (partida: mesa 3D com a interface 2D por cima, ou só 2D);
│               depois: chat, emotes, avatar, skin-editor...
├── scene/      peças 3D genéricas: sala, mesa, peões, cartas, câmera (index.ts)
│               e cálculos sem Three.js (lite.ts, para a lógica e os testes)
└── shared/     ui/ (componentes genéricos), styles/ (tokens + global), hooks/, utils/
```

Regras: uma feature não importa outra feature (o que for comum vai para `shared/`), e os estilos usam
somente os tokens de `shared/styles/tokens.css`. Detalhes em [AGENTS.md](../../AGENTS.md).
