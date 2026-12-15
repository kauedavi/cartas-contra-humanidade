import { describe, expect, it } from 'vitest';
import { facingCenter, pointOnCircle, seatAngle, tableRadiusFor } from './seating';

describe('tableRadiusFor', () => {
  it('cresce com o número de lugares', () => {
    expect(tableRadiusFor(10)).toBeGreaterThan(tableRadiusFor(3));
  });

  it('com 2 lugares, a mesa é menor (frente a frente)', () => {
    expect(tableRadiusFor(2)).toBeLessThan(tableRadiusFor(3));
    expect(seatAngle(1, 2)).toBeCloseTo(Math.PI);
  });

  it('não passa dos limites com números fora da faixa', () => {
    expect(tableRadiusFor(1)).toBe(tableRadiusFor(3));
    expect(tableRadiusFor(40)).toBe(tableRadiusFor(10));
  });
});

describe('seatAngle', () => {
  it('coloca o lugar da frente no ângulo 0', () => {
    expect(seatAngle(2, 5, 2)).toBe(0);
  });

  it('distribui os lugares igualmente na volta', () => {
    const angles = [0, 1, 2, 3].map((index) => seatAngle(index, 4));
    expect(angles).toEqual([0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]);
  });
});

describe('pointOnCircle e facingCenter', () => {
  it('o ângulo 0 fica no eixo +Z', () => {
    const [x, y, z] = pointOnCircle(0, 2, 1);
    expect(x).toBeCloseTo(0);
    expect(y).toBe(1);
    expect(z).toBeCloseTo(2);
  });

  it('um objeto no lugar 0 gira meia volta para olhar o centro', () => {
    expect(facingCenter(0)).toBeCloseTo(Math.PI);
  });
});
