import { describe, expect, it } from 'vitest';
import { isTicking } from './timerTicks';

describe('tique do relógio', () => {
  it('o relógio só faz tique nos últimos segundos', () => {
    expect(isTicking(null)).toBe(false);
    expect(isTicking(30)).toBe(false);
    expect(isTicking(3)).toBe(true);
    expect(isTicking(0)).toBe(false);
  });
});
