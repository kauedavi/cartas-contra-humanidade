import { describe, expect, it } from 'vitest';
import { FLIP_HEIGHT, flipPose } from './cardFlip';

const HALF_CARD_WIDTH = 0.5;
/** Folga para erros de arredondamento (sin(π) não dá zero exato em ponto flutuante). */
const EPSILON = 1e-9;

describe('flipPose', () => {
  it('começa e termina deitada na mesa', () => {
    expect(flipPose(0)).toEqual({ lift: 0, turn: 0 });
    expect(flipPose(1)).toEqual({ lift: 0, turn: 1 });
  });

  it('primeiro sobe, depois gira', () => {
    const rising = flipPose(0.2);
    expect(rising.lift).toBeGreaterThan(0);
    expect(rising.turn).toBe(0);
  });

  it('nunca atravessa a mesa: a borda da carta girando fica sempre acima do tampo', () => {
    for (let step = 0; step <= 100; step += 1) {
      const { lift, turn } = flipPose(step / 100);
      const edgeDrop = HALF_CARD_WIDTH * Math.abs(Math.sin(turn * Math.PI));
      expect(lift * FLIP_HEIGHT + EPSILON).toBeGreaterThanOrEqual(edgeDrop);
    }
  });
});
