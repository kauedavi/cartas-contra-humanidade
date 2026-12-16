import { describe, expect, it } from 'vitest';
import { shakeAt, type ShakeAxis } from './shake';

const AXES: readonly ShakeAxis[] = ['x', 'y', 'z', 'pitch', 'roll'];

describe('tremor do cenário', () => {
  it('sem força, nada se mexe', () => {
    for (const axis of AXES) expect(shakeAt(12.3, 0, axis)).toBe(0);
  });

  it('nunca passa da força pedida', () => {
    for (const axis of AXES) {
      for (let time = 0; time < 10; time += 0.013) {
        expect(Math.abs(shakeAt(time, 0.02, axis))).toBeLessThanOrEqual(0.02);
      }
    }
  });

  it('com força, o cenário de fato se mexe', () => {
    const offsets = Array.from({ length: 60 }, (_, frame) => shakeAt(frame / 60, 0.02, 'x'));
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeGreaterThan(0.01);
  });
});
