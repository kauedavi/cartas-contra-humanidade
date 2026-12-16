import { describe, expect, it } from 'vitest';
import {
  UNO_COLORS,
  UNO_DECK_SIZE,
  cardPoints,
  createUnoDeck,
  drawAmount,
  isSameFace,
  isWild,
} from './cards';
import { isPlayable } from './playable';
import { card } from './testing/fixtures';

const deck = createUnoDeck();
const countWhere = (predicate: (c: (typeof deck)[number]) => boolean) =>
  deck.filter(predicate).length;

describe('baralho', () => {
  it('tem 110 cartas com ids únicos', () => {
    expect(deck).toHaveLength(UNO_DECK_SIZE);
    expect(new Set(deck.map((c) => c.id)).size).toBe(UNO_DECK_SIZE);
  });

  it('tem a composição da seção 2.1', () => {
    expect(countWhere((c) => c.kind === 'number' && c.value === 0)).toBe(4);
    expect(countWhere((c) => c.kind === 'number' && c.value > 0)).toBe(72);
    expect(countWhere((c) => c.kind === 'skip')).toBe(8);
    expect(countWhere((c) => c.kind === 'reverse')).toBe(8);
    expect(countWhere((c) => c.kind === 'drawTwo')).toBe(8);
    expect(countWhere((c) => c.kind === 'wild')).toBe(4);
    expect(countWhere((c) => c.kind === 'wildDrawFour')).toBe(4);
  });

  it('tem duas Troca de Deck, metade de cada um dos outros coringas', () => {
    expect(countWhere((c) => c.kind === 'deckSwap')).toBe(2);
    expect(isWild(card('deckSwap-a'))).toBe(true);
    expect(isWild(card('deckSwap-b'))).toBe(true);
  });

  it('divide as cartas coloridas igualmente entre as 4 cores', () => {
    for (const color of UNO_COLORS) {
      expect(countWhere((c) => !isWild(c) && c.color === color)).toBe(25);
    }
  });

  it('gera sempre o mesmo baralho', () => {
    expect(createUnoDeck()).toEqual(deck);
  });
});

describe('pontos e compras', () => {
  it('número vale o próprio valor, especiais 20 e coringas 50', () => {
    expect(cardPoints(card('pink-7-a'))).toBe(7);
    expect(cardPoints(card('cyan-skip-a'))).toBe(20);
    expect(cardPoints(card('yellow-drawTwo-b'))).toBe(20);
    expect(cardPoints(card('wild-c'))).toBe(50);
    expect(cardPoints(card('wildDrawFour-d'))).toBe(50);
    expect(cardPoints(card('deckSwap-a'))).toBe(50);
  });

  it('+2 faz comprar 2, +4 faz comprar 4 e as outras nada', () => {
    expect(drawAmount(card('purple-drawTwo-a'))).toBe(2);
    expect(drawAmount(card('wildDrawFour-a'))).toBe(4);
    expect(drawAmount(card('wild-a'))).toBe(0);
    expect(drawAmount(card('deckSwap-a'))).toBe(0);
    expect(drawAmount(card('purple-3-a'))).toBe(0);
  });
});

describe('isPlayable', () => {
  const top = card('pink-5-a');

  it('aceita a mesma cor, o mesmo número e coringas', () => {
    expect(isPlayable(card('pink-9-a'), top, 'pink')).toBe(true);
    expect(isPlayable(card('cyan-5-a'), top, 'pink')).toBe(true);
    expect(isPlayable(card('wild-a'), top, 'pink')).toBe(true);
    expect(isPlayable(card('wildDrawFour-a'), top, 'pink')).toBe(true);
  });

  it('recusa cor e número diferentes', () => {
    expect(isPlayable(card('cyan-4-a'), top, 'pink')).toBe(false);
    expect(isPlayable(card('cyan-skip-a'), top, 'pink')).toBe(false);
  });

  it('aceita o mesmo símbolo em outra cor', () => {
    expect(isPlayable(card('cyan-skip-a'), card('pink-skip-a'), 'pink')).toBe(true);
    expect(isPlayable(card('cyan-reverse-a'), card('pink-skip-a'), 'pink')).toBe(false);
  });

  it('depois de um coringa, vale só a cor escolhida', () => {
    const wild = card('wild-a');
    expect(isPlayable(card('yellow-1-a'), wild, 'yellow')).toBe(true);
    expect(isPlayable(card('pink-1-a'), wild, 'yellow')).toBe(false);
  });

  it('com acúmulo, só +2 sobre +2 e +4 sobre qualquer um (RUC-1)', () => {
    const drawTwo = card('pink-drawTwo-a');
    const drawFour = card('wildDrawFour-a');
    expect(isPlayable(card('cyan-drawTwo-a'), drawTwo, 'pink', 2)).toBe(true);
    expect(isPlayable(card('wildDrawFour-b'), drawTwo, 'pink', 2)).toBe(true);
    expect(isPlayable(card('wildDrawFour-b'), drawFour, 'pink', 4)).toBe(true);
    expect(isPlayable(card('pink-drawTwo-b'), drawFour, 'pink', 4)).toBe(false);
    expect(isPlayable(card('pink-9-a'), drawTwo, 'pink', 2)).toBe(false);
    expect(isPlayable(card('wild-a'), drawTwo, 'pink', 2)).toBe(false);
    expect(isPlayable(card('deckSwap-a'), drawFour, 'pink', 4)).toBe(false);
  });
});

describe('mesma face', () => {
  it('cópias diferentes da mesma carta têm a mesma face', () => {
    expect(isSameFace(card('pink-7-a'), card('pink-7-b'))).toBe(true);
    expect(isSameFace(card('cyan-skip-a'), card('cyan-skip-b'))).toBe(true);
    expect(isSameFace(card('wild-a'), card('wild-d'))).toBe(true);
  });

  it('cor, número ou tipo diferentes mudam a face', () => {
    expect(isSameFace(card('pink-7-a'), card('cyan-7-a'))).toBe(false);
    expect(isSameFace(card('pink-7-a'), card('pink-8-a'))).toBe(false);
    expect(isSameFace(card('pink-skip-a'), card('pink-reverse-a'))).toBe(false);
    expect(isSameFace(card('wild-a'), card('wildDrawFour-a'))).toBe(false);
  });
});
