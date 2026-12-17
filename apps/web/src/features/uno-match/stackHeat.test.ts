import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { desperateIdOf, heatTierOf, stackHeatOf } from './stackHeat';

const pinkDrawTwo: UnoCard = { id: 'pink-drawTwo-a', kind: 'drawTwo', color: 'pink' };

const player = (id: string) => ({
  id,
  name: id,
  score: 0,
  status: 'active' as const,
  connected: true,
  handSize: 5,
  calledLastCard: false,
});

/** Visão da Ana, com a Bia na vez e `drawPenalty` cartas acumuladas. */
function viewWith(drawPenalty: number): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand: [],
    players: [player('ana'), player('bia')],
    settings: DEFAULT_UNO_SETTINGS,
    handNumber: 1,
    drawPileSize: 80,
    phase: {
      kind: 'turn',
      currentId: 'bia',
      direction: 1,
      color: 'pink',
      topCard: pinkDrawTwo,
      deadline: null,
      drawPenalty,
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
  };
}

describe('calor do acúmulo de +2/+4', () => {
  it('sem acúmulo, não há chama', () => {
    expect(stackHeatOf(viewWith(0))).toBeNull();
  });

  it('fora da vez (fim da mão, pausa), não há chama', () => {
    const view: UnoView = { ...viewWith(8), phase: { kind: 'waitingForPlayers' } };
    expect(stackHeatOf(view)).toBeNull();
  });

  it('até 6 é fogo comum, passou de 6 fica ciano, de 10 roxo e de 20 vermelho', () => {
    expect(heatTierOf(2)).toBe('ember');
    expect(heatTierOf(6)).toBe('ember');
    expect(heatTierOf(7)).toBe('cyan');
    expect(heatTierOf(8)).toBe('cyan');
    expect(heatTierOf(10)).toBe('purple');
    expect(heatTierOf(19)).toBe('purple');
    expect(heatTierOf(20)).toBe('red');
    expect(heatTierOf(40)).toBe('red');
  });

  it('a chama cresce com o acúmulo e fica cheia no vermelho', () => {
    const small = stackHeatOf(viewWith(2))!;
    const big = stackHeatOf(viewWith(12))!;
    expect(small.strength).toBeLessThan(big.strength);
    expect(stackHeatOf(viewWith(20))!.strength).toBe(1);
    expect(stackHeatOf(viewWith(36))!.strength).toBe(1);
  });

  it('a casa só treme a partir do roxo, e treme mais no vermelho', () => {
    expect(stackHeatOf(viewWith(8))!.quake).toBe('none');
    expect(stackHeatOf(viewWith(10))!.quake).toBe('light');
    expect(stackHeatOf(viewWith(24))!.quake).toBe('strong');
  });

  it('no vermelho, quem vai receber as cartas (o jogador da vez) fica desesperado', () => {
    expect(desperateIdOf(stackHeatOf(viewWith(20)))).toBe('bia');
    expect(desperateIdOf(stackHeatOf(viewWith(18)))).toBeNull();
    expect(desperateIdOf(null)).toBeNull();
  });
});
