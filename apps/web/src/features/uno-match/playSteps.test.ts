import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { giftCountOf, nextPlayStep, targetCardOf, targetNeedFor } from './playSteps';

const pink7: UnoCard = { id: 'pink-7-a', kind: 'number', color: 'pink', value: 7 };
const pink3: UnoCard = { id: 'pink-3-a', kind: 'number', color: 'pink', value: 3 };
const cyan5: UnoCard = { id: 'cyan-5-a', kind: 'number', color: 'cyan', value: 5 };
const heist: UnoCard = { id: 'eclipse-heist-pink', kind: 'heist', color: 'pink' };
const gift: UnoCard = { id: 'eclipse-gift-pink', kind: 'gift', color: 'pink' };
const echo: UnoCard = { id: 'eclipse-echo-pink', kind: 'echo', color: 'pink' };
const comet: UnoCard = { id: 'orbit-comet-a', kind: 'comet' };
const wild: UnoCard = { id: 'wild-a', kind: 'wild' };

/** Visão da Ana na vez dela, com o topo "7 Rosa" e o efeito que um Eco repetiria. */
function view(hand: readonly UnoCard[], topEffect: UnoCard['kind'] | null = null): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand,
    players: ['ana', 'bia'].map((id) => ({
      id,
      name: id,
      score: 0,
      status: 'active' as const,
      connected: true,
      handSize: 5,
      calledLastCard: false,
    })),
    settings: DEFAULT_UNO_SETTINGS,
    handNumber: 1,
    drawPileSize: 80,
    phase: {
      kind: 'turn',
      currentId: 'ana',
      direction: 1,
      color: 'pink',
      topCard: pink7,
      deadline: null,
      drawPenalty: 0,
      penaltyFloor: 0,
      penaltyFrom: null,
      lastCardRisk: null,
      drawFourBy: null,
      drawnCardId: null,
      lastPlay: null,
      topEffect,
      effects: [],
      revealedHands: [],
      peek: null,
      miss: null,
    },
  };
}

describe('passos da jogada (cor, alvo e presentes)', () => {
  it('número vai direto; coringa pede a cor', () => {
    expect(nextPlayStep(view([pink3]), [pink3], {})).toBe('ready');
    expect(nextPlayStep(view([wild]), [wild], {})).toBe('color');
    expect(nextPlayStep(view([wild]), [wild], { color: 'cyan' })).toBe('ready');
  });

  it('carta de pacote com alvo pede o alvo, mesmo sendo sem cor (Cometa: cor e depois alvo)', () => {
    expect(nextPlayStep(view([heist, cyan5]), [heist], {})).toBe('target');
    expect(nextPlayStep(view([comet, cyan5]), [comet], {})).toBe('color');
    expect(nextPlayStep(view([comet, cyan5]), [comet], { color: 'pink' })).toBe('target');
    expect(targetNeedFor(view([heist]), [heist])).toBe('pack');
  });

  it('Presente de Grego: alvo e depois as cartas, sem nunca zerar a mão', () => {
    const hand = [gift, pink3, cyan5, pink7];
    expect(nextPlayStep(view(hand), [gift], { targetId: 'bia' })).toBe('gift');
    expect(giftCountOf(view(hand), [gift])).toBe(2);
    expect(giftCountOf(view([gift, pink3]), [gift])).toBe(0);
    expect(giftCountOf(view([gift, pink3, cyan5]), [gift])).toBe(1);
    expect(nextPlayStep(view([gift, pink3]), [gift], { targetId: 'bia' })).toBe('ready');
  });

  it('o Eco pede alvo quando repete uma carta com alvo', () => {
    expect(nextPlayStep(view([echo, cyan5], 'heist'), [echo], {})).toBe('target');
    expect(nextPlayStep(view([echo, cyan5], 'skip'), [echo], {})).toBe('ready');
    expect(targetCardOf(view([echo], 'heist'), [echo])).toEqual({ card: echo, kind: 'heist' });
  });
});
