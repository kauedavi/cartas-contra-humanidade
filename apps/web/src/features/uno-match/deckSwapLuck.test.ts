import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { gotDeckSwapFromPile, isDeckSwap } from './deckSwapLuck';

const number = (id: string, value: number): UnoCard => ({
  id,
  kind: 'number',
  color: 'pink',
  value,
});
const swap: UnoCard = { id: 'deckSwap-a', kind: 'deckSwap' };
const pink2 = number('pink-2-a', 2);
const top = number('pink-1-a', 1);

function view(hand: readonly UnoCard[], changes: Partial<UnoView> = {}, topCard = top): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand,
    players: [],
    settings: {
      ...DEFAULT_UNO_SETTINGS,
      houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, sevenZero: true },
    },
    handNumber: 1,
    drawPileSize: 80,
    phase: {
      kind: 'turn',
      currentId: 'ana',
      direction: 1,
      color: 'pink',
      topCard,
      deadline: null,
      drawPenalty: 0,
      lastCardRisk: null,
      drawFourBy: null,
      drawnCardId: null,
      penaltyFloor: 0,
      penaltyFrom: null,
      topEffect: null,
      effects: [],
      revealedHands: [],
      peek: null,
      miss: null,
      lastPlay: null,
    },
    ...changes,
  };
}

describe('Troca de Deck tirada do monte', () => {
  it('reconhece a carta rara', () => {
    expect(isDeckSwap(swap)).toBe(true);
    expect(isDeckSwap(pink2)).toBe(false);
  });

  it('aparece quando o jogador compra a carta', () => {
    expect(gotDeckSwapFromPile(view([pink2]), view([pink2, swap]))).toBe(true);
  });

  it('aparece quando a carta vem na distribuição da mão nova', () => {
    expect(gotDeckSwapFromPile(view([pink2]), view([swap], { handNumber: 2 }))).toBe(true);
  });

  it('não aparece de novo enquanto a carta continua na mão', () => {
    expect(gotDeckSwapFromPile(view([pink2, swap]), view([swap]))).toBe(false);
  });

  it('aparece ao comprar a segunda cópia, mesmo com a primeira na mão', () => {
    const second: UnoCard = { id: 'deckSwap-b', kind: 'deckSwap' };
    expect(gotDeckSwapFromPile(view([swap]), view([swap, second]))).toBe(true);
  });

  it('não aparece ao abrir a partida (F5) nem sem a carta', () => {
    expect(gotDeckSwapFromPile(null, view([swap]))).toBe(false);
    expect(gotDeckSwapFromPile(view([]), view([pink2]))).toBe(false);
  });

  it('não aparece quando a carta chega numa troca de mãos', () => {
    const seven = number('cyan-7-a', 7);
    const zero = number('cyan-0-a', 0);
    expect(gotDeckSwapFromPile(view([pink2]), view([swap], {}, seven))).toBe(false);
    expect(gotDeckSwapFromPile(view([pink2]), view([swap], {}, zero))).toBe(false);
  });

  it('não aparece quando o 7 que trocou as mãos veio no meio de uma jogada com várias cartas', () => {
    const seven = number('pink-7-a', 7);
    const next = view([swap], {}, pink2);
    if (next.phase.kind !== 'turn') throw new Error('A visão deveria estar na vez');
    const played: UnoView = {
      ...next,
      phase: { ...next.phase, lastPlay: { playedBy: 'bia', cards: [seven, pink2] } },
    };
    expect(gotDeckSwapFromPile(view([pink2]), played)).toBe(false);
  });
});
