import { describe, expect, it } from 'vitest';
import { TABLE_HEIGHT } from '../../seating';
import { HAND_ANCHOR } from '../dimensions';
import { fingerCurls } from './hands';
import { IDLE_ACTIONS, idleActionAt } from './idleActions';
import { rigTargets, type AvatarLive, type RigInput } from './rigTargets';
import { distanceBetween } from './vec3';

const RESTING: AvatarLive = { lookX: 0, lookY: 0, hands: 'resting', hover: null };
const HOLDING: AvatarLive = { ...RESTING, hands: 'holding' };
/** Sem braços, a mão não pode "descolar" do boneco: fica a no máximo isto da âncora. */
const MAX_REACH = 0.6;

function input(overrides: Partial<RigInput> = {}): RigInput {
  return {
    place: 'table',
    isCelebrating: false,
    live: RESTING,
    hasCards: true,
    isFidgeting: false,
    time: 0,
    seed: 1,
    ...overrides,
  };
}

describe('poses do boneco', () => {
  it('segurando as cartas, olha para baixo, para o leque', () => {
    const pose = rigTargets(input({ live: HOLDING }));
    expect(pose.cardsInHand).toBe(1);
    expect(pose.headPitch).toBeGreaterThan(0.3);
  });

  it('segurando as cartas, os dedos se fecham em volta do leque', () => {
    const pose = rigTargets(input({ live: HOLDING }));
    const curls = fingerCurls(pose.left.gesture ?? 'open');
    expect(curls.index).toBeGreaterThan(0.3);
    expect(curls.index).toBeLessThan(1); // segura, mas não fecha o punho
  });

  it('parado, as mãos ficam relaxadas e o boneco não treme', () => {
    const pose = rigTargets(input());
    expect(pose.right.gesture).toBe('relaxed');
    expect(pose.shake).toBe(0);
  });

  it('sem cartas na mão, não fica segurando nada', () => {
    expect(rigTargets(input({ live: HOLDING, hasCards: false })).cardsInHand).toBe(0);
  });

  it('com as cartas na mesa, apoia as mãos no tampo', () => {
    const pose = rigTargets(input());
    expect(pose.cardsInHand).toBe(0);
    expect(pose.left.wrist[1]).toBeCloseTo(TABLE_HEIGHT + 0.04, 1);
  });

  it('a cabeça segue o mouse: para a direita do jogador e para cima', () => {
    const pose = rigTargets(input({ live: { ...RESTING, lookX: 1, lookY: 1 } }));
    const still = rigTargets(input());
    // A direita do boneco é o lado -X: virar para lá é girar no sentido negativo.
    expect(pose.headYaw).toBeLessThan(0);
    expect(pose.headPitch).toBeLessThan(still.headPitch);
  });

  it('comemorando, levanta as duas mãos até a altura da cabeça', () => {
    const pose = rigTargets(input({ isCelebrating: true }));
    expect(pose.left.wrist[1]).toBeGreaterThan(1.1);
    expect(pose.right.wrist[1]).toBeGreaterThan(1.1);
  });

  it('à toa, de vez em quando faz alguma coisa diferente da pose parada', () => {
    const time = findActionTime('table', 'scratch');
    const idle = rigTargets(input({ time, isFidgeting: true }));
    const still = rigTargets(input({ time }));
    expect(idle.right.wrist).not.toEqual(still.right.wrist);
  });

  it('as mãos flutuam sempre perto do corpo', () => {
    const anchors = {
      left: [HAND_ANCHOR.x, HAND_ANCHOR.y, HAND_ANCHOR.z] as const,
      right: [-HAND_ANCHOR.x, HAND_ANCHOR.y, HAND_ANCHOR.z] as const,
    };
    for (const place of ['standing', 'table'] as const) {
      for (const live of [RESTING, HOLDING]) {
        for (let step = 0; step < 400; step += 1) {
          const pose = rigTargets(input({ place, live, isFidgeting: true, time: step * 0.37 }));
          expect(distanceBetween(anchors.left, pose.left.wrist)).toBeLessThanOrEqual(MAX_REACH);
          expect(distanceBetween(anchors.right, pose.right.wrist)).toBeLessThanOrEqual(MAX_REACH);
        }
      }
    }
  });
});

function findActionTime(place: 'table' | 'standing', id: string): number {
  for (let step = 0; step < 10_000; step += 1) {
    const time = step * 0.1;
    const action = idleActionAt(time, 1, IDLE_ACTIONS[place]);
    if (action?.id === id && action.progress > 0.4 && action.progress < 0.6) return time;
  }
  throw new Error(`ação ${id} não encontrada`);
}
