# @cah/game-kit — Peças comuns dos motores

**Camada 0 (núcleo).** Não depende de nenhum pacote do projeto, nem de React, rede ou navegador.
É usado pelos motores de regras (`@cah/engine` e, a partir da etapa U2, `@cah/engine-uno`), que não
importam um ao outro.

| Arquivo     | O que tem                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------- |
| `random.ts` | `RandomSource`, `createSeededRandom` (gerador com semente) e `shuffle` (Fisher–Yates).      |
| `pile.ts`   | `Pile<T>` (monte de compra + descarte), `createPile`, `drawCards` (reembaralha) e descarte. |
| `result.ts` | `Result<S, E>` com `ok`/`fail`, e `ActionContext` (relógio e aleatoriedade de uma ação).    |

Tudo é puro: a aleatoriedade e o relógio entram por parâmetro, e nenhuma função altera o que recebe.

```ts
import { createSeededRandom, drawCards, type Result } from '@cah/game-kit';

const random = createSeededRandom(42); // mesma semente, mesma sequência (bom para testes)
const { pile, cards } = drawCards({ drawPile: [1, 2, 3], discardPile: [] }, 2, random);

type MyResult = Result<MyState, 'wrong-phase' | 'room-full'>; // cada motor com os seus tipos
```
