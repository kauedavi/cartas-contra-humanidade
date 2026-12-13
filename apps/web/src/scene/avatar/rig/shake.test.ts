import { describe, expect, it } from 'vitest';
import { NO_SHAKE, shakeOffset } from './shake';

describe('tremida do boneco', () => {
  it('sem intensidade, fica parado', () => {
    expect(shakeOffset(0, 1.23)).toEqual(NO_SHAKE);
  });

  it('a tremida é pequena: o boneco não sai do lugar', () => {
    for (let time = 0; time < 2; time += 0.017) {
      const { x, y, roll } = shakeOffset(1, time);
      expect(Math.abs(x)).toBeLessThan(0.02);
      expect(Math.abs(y)).toBeLessThan(0.02);
      expect(Math.abs(roll)).toBeLessThan(0.05);
    }
  });

  it('mais intensidade, mais tremida', () => {
    const time = 0.3;
    expect(Math.abs(shakeOffset(1, time).roll)).toBeGreaterThan(
      Math.abs(shakeOffset(0.2, time).roll),
    );
  });
});
