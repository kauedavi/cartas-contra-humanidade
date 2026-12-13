import { describe, expect, it } from 'vitest';
import { RGB_CYCLE_SECONDS, rgbHueAt } from './rgbCycle';

describe('rgbHueAt', () => {
  it('dá uma volta completa no arco-íris a cada ciclo', () => {
    expect(rgbHueAt(0)).toBe(0);
    expect(rgbHueAt(RGB_CYCLE_SECONDS / 2)).toBeCloseTo(0.5);
    expect(rgbHueAt(RGB_CYCLE_SECONDS * 3 + 1)).toBeCloseTo(rgbHueAt(1));
  });

  it('desloca o ciclo com o offset, sem sair de 0–1', () => {
    expect(rgbHueAt(0, 0.25)).toBeCloseTo(0.25);
    const hue = rgbHueAt(RGB_CYCLE_SECONDS * 0.9, 0.5);
    expect(hue).toBeGreaterThanOrEqual(0);
    expect(hue).toBeLessThan(1);
    expect(hue).toBeCloseTo(0.4);
  });
});
