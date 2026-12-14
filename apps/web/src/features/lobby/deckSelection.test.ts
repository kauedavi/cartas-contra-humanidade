import { MIN_WHITE_CARDS, type Deck } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { deckOptions, onlyDeck, selectionTotals, toggleDeck } from './deckSelection';

const deck = (id: string, black: number, white: number): Deck => ({
  id,
  name: `Pacote ${id}`,
  language: 'pt-BR',
  black: Array.from({ length: black }, (_, i) => ({ id: `${id}-b${i}`, text: '___.', pick: 1 })),
  white: Array.from({ length: white }, (_, i) => ({ id: `${id}-w${i}`, text: `R${i}` })),
});

const base = deck('base', 10, MIN_WHITE_CARDS);
const big = deck('grande', 5, MIN_WHITE_CARDS);
const small = deck('pequeno', 0, 20);
const decks = [base, big, small];

describe('lista de pacotes nas configurações', () => {
  it('mostra contagens, o recomendado e quem está marcado', () => {
    const options = deckOptions(decks, ['pequeno'], 'base');
    expect(options.map((o) => [o.id, o.blackCount, o.whiteCount, o.isIncluded])).toEqual([
      ['base', 10, MIN_WHITE_CARDS, true],
      ['grande', 5, MIN_WHITE_CARDS, true],
      ['pequeno', 0, 20, false],
    ]);
    expect(options.filter((o) => o.isRecommended).map((o) => o.id)).toEqual(['base']);
  });

  it('trava o pacote que, desmarcado, deixaria cartas de menos', () => {
    const allIn = deckOptions(decks, [], 'base');
    expect(allIn.some((o) => o.isLocked)).toBe(false);

    const onlyBase = deckOptions(decks, ['grande', 'pequeno'], 'base');
    expect(onlyBase.find((o) => o.id === 'base')?.isLocked).toBe(true);
    // Pacote desmarcado nunca fica travado: marcar sempre é permitido.
    expect(onlyBase.find((o) => o.id === 'pequeno')?.isLocked).toBe(false);
  });

  it('marca e desmarca sem repetir ids', () => {
    expect(toggleDeck([], 'pequeno', false)).toEqual(['pequeno']);
    expect(toggleDeck(['pequeno'], 'pequeno', false)).toEqual(['pequeno']);
    expect(toggleDeck(['pequeno', 'grande'], 'pequeno', true)).toEqual(['grande']);
  });

  it('"só o recomendado" desativa todos os outros', () => {
    expect(onlyDeck(decks, 'base')).toEqual(['grande', 'pequeno']);
  });

  it('soma as cartas dos pacotes marcados', () => {
    expect(selectionTotals(decks, ['grande'])).toEqual({
      blackCount: 10,
      whiteCount: MIN_WHITE_CARDS + 20,
    });
  });
});
