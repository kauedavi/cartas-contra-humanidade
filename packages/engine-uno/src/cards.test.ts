import { describe, expect, it } from 'vitest';
import { UNO_COLORS, UNO_PACKS, cardPoints, drawAmount, isSameFace, isWild, packOf } from './cards';
import { UNO_DECK_SIZE, createUnoDeck } from './packs';
import { card } from './testing/fixtures';

const deck = createUnoDeck();
const countWhere = (predicate: (c: (typeof deck)[number]) => boolean) =>
  deck.filter(predicate).length;

describe('baralho base', () => {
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

  it('gera sempre o mesmo baralho e sem cartas de pacote', () => {
    expect(createUnoDeck()).toEqual(deck);
    expect(deck.every((c) => packOf(c.kind) === null)).toBe(true);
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

  it('cartas dos pacotes valem o da tabela de cada pacote (2.7)', () => {
    expect(cardPoints(card('eclipse-reflect-pink'))).toBe(20);
    expect(cardPoints(card('eclipse-nullify-a'))).toBe(50);
    expect(cardPoints(card('supernova-drawTen-a'))).toBe(80);
    expect(cardPoints(card('supernova-drawSix-cyan'))).toBe(30);
    expect(cardPoints(card('supernova-freeze-cyan'))).toBe(30);
    expect(cardPoints(card('supernova-solarFlare-yellow'))).toBe(30);
    expect(cardPoints(card('supernova-duel-purple'))).toBe(20);
    expect(cardPoints(card('supernova-blackHole-a'))).toBe(50);
    expect(cardPoints(card('orbit-satellite-pink'))).toBe(20);
    expect(cardPoints(card('orbit-comet-a'))).toBe(50);
  });

  it('a escada de compras: +2, +4, +6 e +10; as outras nada', () => {
    expect(drawAmount(card('purple-drawTwo-a'))).toBe(2);
    expect(drawAmount(card('wildDrawFour-a'))).toBe(4);
    expect(drawAmount(card('supernova-drawSix-pink'))).toBe(6);
    expect(drawAmount(card('supernova-drawTen-b'))).toBe(10);
    expect(drawAmount(card('wild-a'))).toBe(0);
    expect(drawAmount(card('deckSwap-a'))).toBe(0);
    expect(drawAmount(card('supernova-doubler-a'))).toBe(0);
    expect(drawAmount(card('purple-3-a'))).toBe(0);
  });
});

describe('tipos de carta', () => {
  it('as cartas sem cor dos pacotes são coringas; as coloridas não', () => {
    expect(isWild(card('eclipse-colorLock-a'))).toBe(true);
    expect(isWild(card('orbit-solarBlackout-b'))).toBe(true);
    expect(isWild(card('eclipse-echo-cyan'))).toBe(false);
    expect(isWild(card('orbit-constellation-yellow'))).toBe(false);
  });

  it('sabe de que pacote é cada tipo de carta', () => {
    expect(packOf('reflect')).toBe('eclipse');
    expect(packOf('colorLock')).toBe('eclipse');
    expect(packOf('drawTen')).toBe('supernova');
    expect(packOf('openHand')).toBe('supernova');
    expect(packOf('comet')).toBe('orbit');
    expect(packOf('fullMoon')).toBe('orbit');
    expect(packOf('skip')).toBeNull();
    expect(packOf('number')).toBeNull();
    expect(UNO_PACKS).toEqual(['eclipse', 'supernova', 'orbit']);
  });
});

describe('mesma face', () => {
  it('cópias diferentes da mesma carta têm a mesma face', () => {
    expect(isSameFace(card('pink-7-a'), card('pink-7-b'))).toBe(true);
    expect(isSameFace(card('cyan-skip-a'), card('cyan-skip-b'))).toBe(true);
    expect(isSameFace(card('wild-a'), card('wild-d'))).toBe(true);
    expect(isSameFace(card('supernova-drawTen-a'), card('supernova-drawTen-b'))).toBe(true);
  });

  it('cor, número ou tipo diferentes mudam a face', () => {
    expect(isSameFace(card('pink-7-a'), card('cyan-7-a'))).toBe(false);
    expect(isSameFace(card('pink-7-a'), card('pink-8-a'))).toBe(false);
    expect(isSameFace(card('pink-skip-a'), card('pink-reverse-a'))).toBe(false);
    expect(isSameFace(card('wild-a'), card('wildDrawFour-a'))).toBe(false);
    expect(isSameFace(card('eclipse-echo-pink'), card('eclipse-echo-cyan'))).toBe(false);
  });
});
