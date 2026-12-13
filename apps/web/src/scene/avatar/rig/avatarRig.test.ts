import { describe, expect, it } from 'vitest';
import { createAvatarRig } from './avatarRig';
import { rigTargets, type RigInput } from './rigTargets';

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
    expect(rig.pose.left).toMatchObject(target.left);
    expect(rig.pose.right).toMatchObject(target.right);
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

  it('os dedos apontam para longe do corpo', () => {
    const rig = createAvatarRig(rigTargets({ ...BASE, isCelebrating: true }));
    // Comemorando, as mãos estão no alto: os dedos apontam para cima.
    expect(rig.hand(1).fingers[1]).toBeGreaterThan(0.5);
    expect(rig.hand(-1).fingers[1]).toBeGreaterThan(0.5);
  });
});
