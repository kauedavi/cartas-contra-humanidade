import { describe, expect, it } from 'vitest';
import { ARM_LENGTHS } from '../dimensions';
import { createAvatarRig } from './avatarRig';
import { rigTargets, type RigInput } from './rigTargets';
import { distanceBetween } from './vec3';

const BASE: RigInput = {
  place: 'table',
  isCelebrating: false,
  live: { lookX: 0, lookY: 0, hands: 'resting', hover: null },
  hasCards: true,
  isFidgeting: false,
  time: 0,
  seed: 1,
};

describe('animação do boneco', () => {
  it('nasce parado na pose inicial', () => {
    const target = rigTargets(BASE);
    const rig = createAvatarRig(target);
    expect(rig.pose.left).toEqual(target.left);
    expect(rig.pose.right).toEqual(target.right);
    expect(rig.pose.headPitch).toBe(target.headPitch);
  });

  it('muda de pose aos poucos, sem pular', () => {
    const rig = createAvatarRig(rigTargets(BASE));
    const celebrate = rigTargets({ ...BASE, isCelebrating: true });
    rig.step(celebrate, 1 / 60);
    const halfway = rig.pose.left.wrist[1];
    expect(halfway).toBeGreaterThan(rigTargets(BASE).left.wrist[1]);
    expect(halfway).toBeLessThan(celebrate.left.wrist[1]);
    for (let frame = 0; frame < 300; frame += 1) rig.step(celebrate, 1 / 60);
    expect(rig.pose.left.wrist[1]).toBeCloseTo(celebrate.left.wrist[1], 3);
  });

  it('os braços resolvidos mantêm o tamanho dos ossos', () => {
    const rig = createAvatarRig(rigTargets({ ...BASE, isCelebrating: true }));
    for (const side of [1, -1] as const) {
      const arm = rig.arm(side);
      expect(distanceBetween(arm.shoulder, arm.elbow)).toBeCloseTo(ARM_LENGTHS.upper, 3);
      expect(distanceBetween(arm.elbow, arm.wrist)).toBeCloseTo(ARM_LENGTHS.lower, 3);
    }
  });
});
