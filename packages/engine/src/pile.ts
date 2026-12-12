import { shuffle, type RandomSource } from './random';

/** Monte de compra + pilha de descarte de um tipo de carta. */
export interface Pile<T> {
  readonly drawPile: readonly T[];
  readonly discardPile: readonly T[];
}

export function createPile<T>(cards: readonly T[], random: RandomSource): Pile<T> {
  return { drawPile: shuffle(cards, random), discardPile: [] };
}

export function emptyPile<T>(): Pile<T> {
  return { drawPile: [], discardPile: [] };
}

/**
 * Compra `count` cartas do topo. Se o monte acabar, o descarte é reembaralhado
 * e vira o novo monte (RJ-09). Se não houver cartas suficientes nem assim,
 * devolve as que existirem.
 */
export function drawCards<T>(
  pile: Pile<T>,
  count: number,
  random: RandomSource,
): { readonly pile: Pile<T>; readonly cards: readonly T[] } {
  if (count <= 0) return { pile, cards: [] };

  let { drawPile, discardPile } = pile;
  if (drawPile.length < count && discardPile.length > 0) {
    drawPile = [...drawPile, ...shuffle(discardPile, random)];
    discardPile = [];
  }

  return {
    pile: { drawPile: drawPile.slice(count), discardPile },
    cards: drawPile.slice(0, count),
  };
}

export function discardCards<T>(pile: Pile<T>, cards: readonly T[]): Pile<T> {
  return { ...pile, discardPile: [...pile.discardPile, ...cards] };
}
