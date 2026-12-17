import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { unoSoundsBetween } from './unoSounds';

const card = (id: string, value: number): UnoCard => ({ id, kind: 'number', color: 'pink', value });
const top = card('pink-1-a', 1);

function view(changes: Partial<UnoView> = {}, topCard = top): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand: [card('pink-2-a', 2)],
    players: [
      {
        id: 'ana',
        name: 'Ana',
        score: 0,
        status: 'active',
        connected: true,
        handSize: 1,
        calledLastCard: false,
      },
    ],
    settings: DEFAULT_UNO_SETTINGS,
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

describe('sons do SUN', () => {
  it('o fantasma ri só para quem tirou a Troca de Deck do monte', () => {
    const swap: UnoCard = { id: 'deckSwap-a', kind: 'deckSwap' };
    const drew = view({ hand: [card('pink-2-a', 2), swap] });
    expect(unoSoundsBetween(view(), drew)).toEqual(['draw', 'ghostLaugh']);
  });

  it('embaralha quando a mão começa', () => {
    expect(unoSoundsBetween(null, view())).toEqual(['shuffle']);
    expect(unoSoundsBetween(view(), view({ handNumber: 2 }))).toEqual(['shuffle']);
  });

  it('compra e jogada', () => {
    const bigger = view({ hand: [card('a', 3), card('b', 4)] });
    expect(unoSoundsBetween(view(), bigger)).toEqual(['draw']);
    expect(unoSoundsBetween(view(), view({}, card('pink-5-a', 5)))).toEqual(['play']);
  });

  it('cartas especiais têm som próprio, além da batida na mesa', () => {
    const skip: UnoCard = { id: 'pink-skip-a', kind: 'skip', color: 'pink' };
    const drawFour: UnoCard = { id: 'wildDrawFour-a', kind: 'wildDrawFour' };
    expect(unoSoundsBetween(view(), view({}, skip))).toEqual(['play', 'skip']);
    expect(unoSoundsBetween(view(), view({}, drawFour))).toEqual(['play', 'drawPenalty']);
  });

  it('fanfarra quando alguém grita "SUN!"', () => {
    const before = view();
    const after = view({ players: [{ ...before.players[0]!, calledLastCard: true }] });
    expect(unoSoundsBetween(before, after)).toEqual(['sunCall']);
  });

  it('campainha quando alguém é pego sem avisar', () => {
    const atRisk = view();
    const before = view({
      phase: {
        kind: 'turn',
        currentId: 'bia',
        direction: 1,
        color: 'pink',
        topCard: top,
        deadline: null,
        drawPenalty: 0,
        lastCardRisk: 'ana',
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
    });
    const after = view({ players: [{ ...atRisk.players[0]!, handSize: 3 }] });
    expect(unoSoundsBetween(before, after)).toEqual(['caught']);
  });

  it('fim da mão e fim da partida', () => {
    const over = (kind: 'handOver' | 'gameOver'): UnoView =>
      view({
        phase: { kind, winnerId: 'ana', points: 10, cometHolderId: null, topCard: top, hands: [] },
      });
    expect(unoSoundsBetween(view(), over('handOver'))).toEqual(['handWin']);
    expect(unoSoundsBetween(view(), over('gameOver'))).toEqual(['victory']);
  });

  it('nada muda, nada toca', () => {
    expect(unoSoundsBetween(view(), view())).toEqual([]);
  });
});
