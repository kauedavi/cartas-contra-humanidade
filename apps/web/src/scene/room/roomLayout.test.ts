import { describe, expect, it } from 'vitest';
import {
  FLOOR_SPOTS,
  ROOM_HALF,
  SEAT_ZONE_RADIUS,
  WALL_SPOTS,
  nearestDistanceToCenter,
} from './roomLayout';

describe('planta do quarto', () => {
  it('deixa livre o anel das cadeiras, mesmo na mesa de 10 lugares', () => {
    for (const [name, spot] of Object.entries(FLOOR_SPOTS)) {
      expect(nearestDistanceToCenter(spot), name).toBeGreaterThanOrEqual(SEAT_ZONE_RADIUS);
    }
  });

  it('mantém os móveis dentro das paredes', () => {
    for (const [name, spot] of Object.entries(FLOOR_SPOTS)) {
      expect(Math.abs(spot.x) + spot.halfX, name).toBeLessThanOrEqual(ROOM_HALF);
      expect(Math.abs(spot.z) + spot.halfZ, name).toBeLessThanOrEqual(ROOM_HALF);
    }
  });

  it('não deixa dois móveis no mesmo lugar', () => {
    const spots = Object.entries(FLOOR_SPOTS);
    for (const [index, [nameA, a]] of spots.entries()) {
      for (const [nameB, b] of spots.slice(index + 1)) {
        const overlapsX = Math.abs(a.x - b.x) < a.halfX + b.halfX;
        const overlapsZ = Math.abs(a.z - b.z) < a.halfZ + b.halfZ;
        expect(overlapsX && overlapsZ, `${nameA} × ${nameB}`).toBe(false);
      }
    }
  });

  it('prende as peças de parede numa parede de verdade', () => {
    for (const [name, { position }] of Object.entries(WALL_SPOTS)) {
      const [x, , z] = position;
      const touchesWall = Math.max(Math.abs(x), Math.abs(z)) > ROOM_HALF - 0.1;
      expect(touchesWall, name).toBe(true);
    }
  });

  it('mede a folga a partir do ponto mais próximo da pegada', () => {
    expect(nearestDistanceToCenter({ x: 0, z: -4, halfX: 1, halfZ: 0.5 })).toBeCloseTo(3.5);
    expect(nearestDistanceToCenter({ x: 3, z: 4, halfX: 0, halfZ: 0 })).toBeCloseTo(5);
  });
});
