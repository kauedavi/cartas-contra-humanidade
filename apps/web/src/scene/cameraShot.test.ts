import { describe, expect, it } from 'vitest';
import { MOUSE_LOOK_LIMIT, aimFromPointer, resolveShot, type CameraShot } from './cameraShot';

const center = { x: 0, y: 0 };

const firstPerson: CameraShot = {
  kind: 'fixed',
  id: 'eu',
  position: [0, 1, 2],
  target: [0, 1, 0],
  mouseLook: true,
};

describe('resolveShot', () => {
  it('com o mouse no centro, olha direto para o alvo', () => {
    const { target } = resolveShot(firstPerson, 0, center);
    expect(target[0]).toBeCloseTo(0);
    expect(target[1]).toBeCloseTo(1);
    expect(target[2]).toBeCloseTo(0);
  });

  it('mouse à direita vira o olhar para a direita (+X, para quem olha para -Z)', () => {
    expect(resolveShot(firstPerson, 0, { x: 1, y: 0 }).target[0]).toBeGreaterThan(0.5);
  });

  it('mouse para cima levanta o olhar', () => {
    expect(resolveShot(firstPerson, 0, { x: 0, y: 1 }).target[1]).toBeGreaterThan(1.3);
  });

  it('não passa do limite mesmo com o mouse fora da tela', () => {
    const atEdge = resolveShot(firstPerson, 0, { x: 1, y: 0 }).target;
    const beyond = resolveShot(firstPerson, 0, { x: 5, y: 0 }).target;
    expect(beyond).toEqual(atEdge);
  });

  it('sem mouseLook, ignora o mouse', () => {
    const fixed: CameraShot = { ...firstPerson, mouseLook: false };
    expect(resolveShot(fixed, 0, { x: 1, y: 1 }).target).toEqual([0, 1, 0]);
  });

  it('a órbita gira com o tempo e mantém a distância do centro', () => {
    const orbit: CameraShot = {
      kind: 'orbit',
      id: 'abertura',
      center: [0, 1, 0],
      radius: 3,
      height: 2,
      startAngle: 0,
      speed: 1,
    };
    const start = resolveShot(orbit, 0, center).position;
    const later = resolveShot(orbit, 1, center).position;
    expect(later).not.toEqual(start);
    expect(Math.hypot(later[0], later[2])).toBeCloseTo(3);
    expect(later[1]).toBe(2);
  });
});

describe('mira com o mouse', () => {
  it('mouse no centro mira para a frente, um pouco para baixo', () => {
    const aim = aimFromPointer({ x: 0, y: 0 }, 16 / 10);
    expect(aim.yaw).toBeCloseTo(0);
    expect(aim.pitch).toBeLessThan(0);
  });

  it('mouse na borda direita mira bem para a direita do boneco (yaw negativo)', () => {
    const aim = aimFromPointer({ x: 1, y: 0 }, 16 / 10);
    expect(aim.yaw).toBeLessThan(-MOUSE_LOOK_LIMIT.yaw);
    expect(aim.yaw).toBeGreaterThan(-Math.PI / 2);
  });

  it('mouse em cima mira para cima', () => {
    expect(aimFromPointer({ x: 0, y: 1 }, 1).pitch).toBeGreaterThan(0.5);
  });
});
