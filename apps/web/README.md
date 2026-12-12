# @cah/web — Front-end

**Camada 3.** Interface (React) + cena 3D (React Three Fiber). Só desenha e envia intenções; quem decide é o `host`.

```
src/
├── app/        raiz: troca de telas e providers globais
├── features/   uma pasta por funcionalidade, cada uma com index.ts público
│               home (criar/entrar), lobby (jogadores + regras), match (partida 2D);
│               depois: chat, emotes, avatar, skin-editor...
├── scene/      cena 3D compartilhada: sala, mesa, câmera, luzes (etapa 4)
└── shared/     ui/ (componentes genéricos), styles/ (tokens + global), hooks/, utils/
```

Regras: uma feature não importa outra feature (o que for comum vai para `shared/`), e os estilos usam
somente os tokens de `shared/styles/tokens.css`. Detalhes em [AGENTS.md](../../AGENTS.md).
