import { NO_PACKS, UNO_DECK_SIZE, UNO_MAX_DECK_SIZE, unoDeckSize } from '@cah/engine-uno';
import { describe, expect, it } from 'vitest';
import { unoPackOptions } from './unoPackOptions';

describe('pacotes do SUN no lobby', () => {
  it('os três pacotes, na ordem do plano, com as quantidades da seção 2.7', () => {
    const options = unoPackOptions(NO_PACKS);
    expect(options.map((option) => [option.id, option.cardCount])).toEqual([
      ['eclipse', 32],
      ['supernova', 29],
      ['orbit', 23],
    ]);
    expect(options.every((option) => !option.isIncluded)).toBe(true);
  });

  it('com os três, o baralho vai de 110 para 194 cartas', () => {
    const all = { eclipse: true, supernova: true, orbit: true };
    expect(unoDeckSize(NO_PACKS)).toBe(UNO_DECK_SIZE);
    expect(unoDeckSize(all)).toBe(UNO_MAX_DECK_SIZE);
    expect(UNO_DECK_SIZE + unoPackOptions(all).reduce((sum, o) => sum + o.cardCount, 0)).toBe(194);
  });

  it('a dica lista as cartas do pacote pelo nome', () => {
    const eclipse = unoPackOptions(NO_PACKS)[0];
    expect(eclipse?.cardNames).toContain('Refletor');
    expect(eclipse?.cardNames).toContain('Trava de Cor');
  });
});
