import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../../seating';
import { reachableWrist, solveElbow } from './armIk';
import { distanceBetween } from './vec3';

const LENGTHS = { upper: 0.25, lower: 0.25 };
const SHOULDER: Vec3 = [0.2, 0.84, 0];
const OUTWARD: Vec3 = [1, -0.5, -0.5];

describe('IK do braço', () => {
  it('o cotovelo fica a um braço do ombro e a um antebraço do punho', () => {
    const wrist: Vec3 = [0.2, 0.78, 0.4];
    const elbow = solveElbow(SHOULDER, wrist, LENGTHS, OUTWARD);
    expect(distanceBetween(SHOULDER, elbow)).toBeCloseTo(0.25, 4);
    expect(distanceBetween(elbow, wrist)).toBeCloseTo(0.25, 4);
  });

  it('o cotovelo dobra para o lado pedido', () => {
    const wrist: Vec3 = [0.2, 0.84, 0.3];
    const elbow = solveElbow(SHOULDER, wrist, LENGTHS, OUTWARD);
    expect(elbow[0]).toBeGreaterThan(SHOULDER[0]);
  });

  it('com o punho longe demais, o braço estica na direção dele', () => {
    const far: Vec3 = [0.2, 0.84, 2];
    const elbow = solveElbow(SHOULDER, far, LENGTHS, OUTWARD);
    expect(distanceBetween(SHOULDER, elbow)).toBeCloseTo(0.25, 3);
    expect(elbow[2]).toBeCloseTo(0.25, 2);
    const wrist = reachableWrist(elbow, far, LENGTHS.lower);
    expect(wrist[2]).toBeCloseTo(0.5, 2);
  });
});
