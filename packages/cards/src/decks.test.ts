import { BLANK, MAX_PICK } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { DECKS } from './index';

/** Vírgula baixa, espaço não separável, BOM e caractere de substituição (encoding quebrado). */
const BROKEN_CHARS = [0x201a, 0x00a0, 0xfeff, 0xfffd];

describe.each(DECKS.map((deck) => [deck.id, deck] as const))('baralho %s', (_, deck) => {
  const allCards = [...deck.black, ...deck.white];

  it('tem cartas suficientes para 10 jogadores', () => {
    expect(deck.white.length).toBeGreaterThanOrEqual(10 * 10 * 2);
    expect(deck.black.length).toBeGreaterThan(0);
  });

  it('tem ids únicos', () => {
    expect(new Set(allCards.map((card) => card.id)).size).toBe(allCards.length);
  });

  it('não tem textos vazios, espaços duplos ou caracteres quebrados', () => {
    for (const card of allCards) {
      expect(card.text, card.id).not.toBe('');
      expect(card.text, card.id).not.toMatch(/\s{2,}/);
      for (const code of BROKEN_CHARS) {
        expect(card.text.includes(String.fromCharCode(code)), card.id).toBe(false);
      }
    }
  });

  it('tem "pick" coerente com o número de lacunas', () => {
    for (const card of deck.black) {
      const blanks = card.text.split(BLANK).length - 1;
      expect(blanks, card.id).toBeLessThanOrEqual(MAX_PICK);
      // Com lacunas, pick = nº de lacunas. Sem lacunas (pergunta), pick vem do marcador "(2)"/"(3)".
      if (blanks > 0) expect(card.pick, card.id).toBe(blanks);
    }
  });

  it('não deixa o marcador "(2)"/"(3)" no texto da carta', () => {
    for (const card of deck.black) {
      expect(card.text, card.id).not.toMatch(/\([23]\)\s*$/);
    }
  });
});
