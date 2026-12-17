import { DEFAULT_UNO_SETTINGS } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { unoSeatsOf, unoTableRadiusOf } from './unoTableLayout';
import { burstFor, showsOwnPawn, unoShotFor } from './unoShots';

const pink7 = { id: 'pink-7-a', kind: 'number', color: 'pink', value: 7 } as const;

function view(phase: UnoView['phase']): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand: [],
    players: ['ana', 'bia', 'caio'].map((id) => ({
      id,
      name: id,
      score: 0,
      status: 'active' as const,
      connected: true,
      handSize: 3,
      calledLastCard: false,
    })),
    settings: DEFAULT_UNO_SETTINGS,
    handNumber: 2,
    drawPileSize: 50,
    phase,
  };
}

const over = (kind: 'handOver' | 'gameOver') =>
  view({ kind, winnerId: 'bia', points: 30, cometHolderId: null, topCard: pink7, hands: [] });

function shotOf(target: UnoView, isMotionReduced = false) {
  return unoShotFor(
    target,
    { seats: unoSeatsOf(target), radius: unoTableRadiusOf(target) },
    isMotionReduced,
  );
}

describe('câmera da mesa do SUN', () => {
  it('durante a vez, fica na primeira pessoa (sem mostrar o próprio boneco)', () => {
    const shot = shotOf(view({ kind: 'waitingForPlayers' }));
    expect(shot.kind).toBe('fixed');
    expect(showsOwnPawn(shot)).toBe(false);
  });

  it('no fim da mão, olha para quem zerou; no fim da partida, dá voltas', () => {
    expect(shotOf(over('handOver')).kind).toBe('fixed');
    expect(showsOwnPawn(shotOf(over('handOver')))).toBe(true);
    expect(shotOf(over('gameOver')).kind).toBe('orbit');
  });

  it('com movimento reduzido, a câmera não sai do lugar', () => {
    expect(showsOwnPawn(shotOf(over('gameOver'), true))).toBe(false);
  });
});

describe('efeitos das cartas especiais', () => {
  it('números não têm efeito', () => {
    expect(burstFor(pink7)).toBeNull();
  });

  it('o +4 tem a onda maior e dourada', () => {
    const drawFour = burstFor({ id: 'w4', kind: 'wildDrawFour' });
    const skip = burstFor({ id: 's', kind: 'skip', color: 'cyan' });
    expect(drawFour?.color).toBe('gold');
    expect(drawFour?.size).toBeGreaterThan(skip?.size ?? Infinity);
    expect(skip?.color).toBe('cyan');
  });

  it('cartas de pacote: as coloridas na cor delas; o +10 é maior que o +4', () => {
    expect(burstFor({ id: 'f', kind: 'freeze', color: 'pink' })?.color).toBe('pink');
    const drawTen = burstFor({ id: 'd10', kind: 'drawTen' });
    const drawFour = burstFor({ id: 'w4', kind: 'wildDrawFour' });
    expect(drawTen?.color).toBe('gold');
    expect(drawTen?.size).toBeGreaterThan(drawFour?.size ?? Infinity);
    expect(burstFor({ id: 'o', kind: 'orbitalShield' })?.color).toBe('white');
  });

  it('a Troca de Deck tem a onda grande e roxa, como a arte dela', () => {
    expect(burstFor({ id: 'deckSwap-a', kind: 'deckSwap' })).toEqual({
      color: 'purple',
      size: 1.4,
    });
  });
});
