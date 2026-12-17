import { DEFAULT_UNO_SETTINGS, type UnoCard, type UnoHouseRules } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { canStartChain, draftCards, drawTotalOf, followerIds } from './playDraft';

const pink9a: UnoCard = { id: 'pink-9-a', kind: 'number', color: 'pink', value: 9 };
const pink9b: UnoCard = { id: 'pink-9-b', kind: 'number', color: 'pink', value: 9 };
const cyan9: UnoCard = { id: 'cyan-9-a', kind: 'number', color: 'cyan', value: 9 };
const pinkDrawTwo: UnoCard = { id: 'pink-drawTwo-a', kind: 'drawTwo', color: 'pink' };
const cyanDrawTwo: UnoCard = { id: 'cyan-drawTwo-a', kind: 'drawTwo', color: 'cyan' };
const drawFour: UnoCard = { id: 'wildDrawFour-a', kind: 'wildDrawFour' };
const HAND = [pink9a, pink9b, cyan9, pinkDrawTwo, cyanDrawTwo, drawFour];

/** Visão da Ana, na vez dela, com o topo "5 Rosa" e as regras pedidas. */
function view(rules: Partial<UnoHouseRules>, drawnCardId: string | null = null): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand: HAND,
    players: [],
    settings: {
      ...DEFAULT_UNO_SETTINGS,
      houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, ...rules },
    },
    handNumber: 1,
    drawPileSize: 60,
    phase: {
      kind: 'turn',
      currentId: 'ana',
      direction: 1,
      color: 'pink',
      topCard: { id: 'pink-5-a', kind: 'number', color: 'pink', value: 5 },
      deadline: null,
      drawPenalty: 0,
      lastCardRisk: null,
      drawFourBy: null,
      drawnCardId,
      penaltyFloor: 0,
      penaltyFrom: null,
      topEffect: null,
      effects: [],
      revealedHands: [],
      peek: null,
      miss: null,
      lastPlay: null,
    },
  };
}

const ids = (set: ReadonlySet<string>) => [...set].sort();

describe('jogada com várias cartas', () => {
  it('Espelho: depois de uma carta, vão junto as da mesma cor, número ou símbolo (sem coringas)', () => {
    const followers = followerIds(view({ mirror: true }), [pink9a]);
    expect(ids(followers)).toEqual([cyan9.id, pink9b.id, pinkDrawTwo.id].sort());
    const afterDrawTwo = followerIds(view({ mirror: true }), [pinkDrawTwo]);
    expect(ids(afterDrawTwo)).toEqual([cyanDrawTwo.id, pink9a.id, pink9b.id].sort());
  });

  it('Sequência: depois de um +2/+4, qualquer outro +2/+4', () => {
    const followers = followerIds(view({ drawSequence: true }), [pinkDrawTwo]);
    expect(ids(followers)).toEqual([cyanDrawTwo.id, drawFour.id].sort());
  });

  it('sem as regras, nada vai junto e a jogada não começa', () => {
    expect(canStartChain(view({}), pink9a)).toBe(false);
    expect(canStartChain(view({ mirror: true }), pink9a)).toBe(true);
  });

  it('depois de comprar, a carta comprada vai sozinha', () => {
    expect(canStartChain(view({ mirror: true }, pink9a.id), pink9a)).toBe(false);
  });

  it('a jogada montada vale enquanto as cartas estão na mão e combinam', () => {
    const playable = new Set([pink9a.id, pinkDrawTwo.id]);
    const sequence = view({ drawSequence: true });
    expect(draftCards(sequence, [pinkDrawTwo.id, drawFour.id], playable)).toEqual([
      pinkDrawTwo,
      drawFour,
    ]);
    expect(draftCards(sequence, [pinkDrawTwo.id, pink9a.id], playable)).toBeNull();
    expect(draftCards(sequence, [pinkDrawTwo.id, 'sumiu'], playable)).toBeNull();
    // A primeira carta deixou de servir (a vez passou, por exemplo).
    expect(draftCards(sequence, [pinkDrawTwo.id], new Set())).toBeNull();
  });

  it('soma as compras dos +2 e +4', () => {
    expect(drawTotalOf([pinkDrawTwo, cyanDrawTwo, drawFour])).toBe(8);
    expect(drawTotalOf([pink9a, pink9b])).toBe(0);
  });
});
