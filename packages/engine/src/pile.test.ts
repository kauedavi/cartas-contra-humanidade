import { describe, expect, it } from 'vitest';
import { discardCards, drawCards } from './pile';
import { createSeededRandom } from './random';

const random = createSeededRandom(3);

describe('montes de cartas', () => {
  it('compra do topo', () => {
    const { pile, cards } = drawCards({ drawPile: [1, 2, 3], discardPile: [] }, 2, random);
    expect(cards).toEqual([1, 2]);
    expect(pile.drawPile).toEqual([3]);
  });

  it('reembaralha o descarte quando o monte acaba', () => {
    const { pile, cards } = drawCards({ drawPile: [1], discardPile: [2, 3, 4] }, 3, random);
    expect(cards[0]).toBe(1);
    expect([...cards, ...pile.drawPile].sort()).toEqual([1, 2, 3, 4]);
    expect(pile.discardPile).toEqual([]);
  });

  it('devolve o que houver quando não há cartas suficientes', () => {
    expect(drawCards({ drawPile: [1], discardPile: [] }, 5, random).cards).toEqual([1]);
  });

  it('descarta no fim da pilha de descarte', () => {
    expect(discardCards({ drawPile: [], discardPile: [1] }, [2, 3]).discardPile).toEqual([1, 2, 3]);
  });
});
