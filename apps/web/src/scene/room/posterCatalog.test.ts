import { describe, expect, it } from 'vitest';
import { POSTERS, posterById } from './posterCatalog';

describe('catálogo de pôsteres', () => {
  it('tem ids únicos', () => {
    const ids = POSTERS.map((poster) => poster.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('acha o pôster pelo id e reclama de id desconhecido', () => {
    expect(posterById('pizza').title).toBe('PIZZA FRIA 3');
    expect(() => posterById('nao-existe')).toThrow();
  });
});
