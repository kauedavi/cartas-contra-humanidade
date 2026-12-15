import { DEFAULT_UNO_SETTINGS } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import {
  DISCARD_POINT,
  deckFill,
  discardPose,
  unoRoomRotationOf,
  unoSeatsOf,
  unoTableRadiusOf,
} from './unoTableLayout';

function view(playerId: string, ids: readonly string[]): UnoView {
  return {
    game: 'uno',
    playerId,
    hand: [],
    players: ids.map((id) => ({
      id,
      name: id,
      score: 0,
      status: 'active' as const,
      connected: true,
      handSize: 7,
      calledLastCard: false,
    })),
    settings: DEFAULT_UNO_SETTINGS,
    handNumber: 1,
    drawPileSize: 80,
    phase: { kind: 'lobby' },
  };
}

describe('lugares da mesa do SUN', () => {
  it('o jogador local fica na frente (ângulo 0)', () => {
    const seats = unoSeatsOf(view('bia', ['ana', 'bia', 'caio', 'dani']));
    const me = seats.find((seat) => seat.isMe);
    expect(me?.player.id).toBe('bia');
    expect(me?.angle).toBeCloseTo(0);
  });

  it('o próximo jogador (sentido horário) fica à esquerda: o ângulo diminui', () => {
    const seats = unoSeatsOf(view('ana', ['ana', 'bia', 'caio', 'dani']));
    expect(seats[1]?.angle).toBeCloseTo(-Math.PI / 2);
  });

  it('com 2 jogadores, ficam frente a frente numa mesa menor', () => {
    const twoPlayers = view('ana', ['ana', 'bia']);
    expect(Math.abs(unoSeatsOf(twoPlayers)[1]?.angle ?? 0)).toBeCloseTo(Math.PI);
    expect(unoTableRadiusOf(twoPlayers)).toBeLessThan(
      unoTableRadiusOf(view('ana', ['a', 'b', 'c'])),
    );
  });

  it('a sala segue o primeiro lugar, igual para todos', () => {
    const ids = ['ana', 'bia', 'caio'];
    const forAna = unoRoomRotationOf(view('ana', ids));
    const forBia = unoRoomRotationOf(view('bia', ids));
    const anaSeenByBia = unoSeatsOf(view('bia', ids))[0]?.angle;
    expect(forAna).toBeCloseTo(0);
    expect(forBia).toBeCloseTo(anaSeenByBia ?? NaN);
  });
});

describe('descarte e monte', () => {
  it('a mesma carta cai sempre do mesmo jeito', () => {
    expect(discardPose('pink-7-a', 0)).toEqual(discardPose('pink-7-a', 0));
    expect(discardPose('pink-7-a', 0).rotationY).not.toBe(discardPose('pink-7-b', 0).rotationY);
  });

  it('a carta do topo fica por cima das outras, perto do centro do descarte', () => {
    const top = discardPose('cyan-1-a', 0).position;
    const below = discardPose('cyan-1-a', 3).position;
    expect(top[1]).toBeGreaterThan(below[1]);
    expect(Math.abs(top[0] - DISCARD_POINT[0])).toBeLessThan(0.05);
  });

  it('o bolo do monte diminui conforme as cartas acabam', () => {
    expect(deckFill(200)).toBe(1);
    expect(deckFill(0)).toBe(0);
    expect(deckFill(40)).toBeCloseTo(0.5);
  });
});
