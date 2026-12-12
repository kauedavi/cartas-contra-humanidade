import { describe, expect, it } from 'vitest';
import { createSeededRandom, shuffle } from './random';

describe('createSeededRandom', () => {
  it('gera a mesma sequência para a mesma semente', () => {
    const a = createSeededRandom(42);
    const b = createSeededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('gera números em [0, 1)', () => {
    const random = createSeededRandom(7);
    for (let i = 0; i < 1000; i++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('shuffle', () => {
  const items = Array.from({ length: 20 }, (_, i) => i);

  it('não altera o array original e mantém os mesmos itens', () => {
    const copy = [...items];
    const result = shuffle(items, createSeededRandom(1));
    expect(items).toEqual(copy);
    expect([...result].sort((x, y) => x - y)).toEqual(items);
  });

  it('é determinístico com semente', () => {
    expect(shuffle(items, createSeededRandom(5))).toEqual(shuffle(items, createSeededRandom(5)));
  });
});
