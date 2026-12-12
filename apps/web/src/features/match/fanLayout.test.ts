import { describe, expect, it } from 'vitest';
import { fanAngles } from './fanLayout';

describe('fanAngles', () => {
  it('o leque é simétrico, com o meio em zero', () => {
    const angles = fanAngles(5);
    expect(angles[2]).toBe(0);
    expect(angles[0]).toBe(-(angles[4] ?? 0));
  });

  it('as cartas vão da esquerda para a direita', () => {
    const angles = fanAngles(10);
    expect([...angles].sort((a, b) => a - b)).toEqual(angles);
  });

  it('uma mão cheia não abre além do limite', () => {
    const angles = fanAngles(20);
    expect((angles.at(-1) ?? 0) - (angles[0] ?? 0)).toBeLessThanOrEqual(54);
  });

  it('uma carta só fica reta; sem cartas, sem ângulos', () => {
    expect(fanAngles(1)).toEqual([0]);
    expect(fanAngles(0)).toEqual([]);
  });
});
