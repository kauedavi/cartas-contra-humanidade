import { describe, expect, it } from 'vitest';
import { IDLE_ACTIONS, actionWeight, idleActionAt } from './idleActions';

const STANDING = IDLE_ACTIONS.standing;

function sample(seed: number, actions = STANDING) {
  return Array.from({ length: 600 }, (_, step) => idleActionAt(step * 0.5, seed, actions));
}

describe('ações à toa do boneco', () => {
  it('é determinística: mesmo tempo e semente dão a mesma ação', () => {
    expect(idleActionAt(42.3, 7, STANDING)).toEqual(idleActionAt(42.3, 7, STANDING));
  });

  it('alterna entre ficar parado e fazer coisas da lista', () => {
    const actions = sample(3);
    expect(actions.some((action) => action === null)).toBe(true);
    const ids = new Set(actions.flatMap((action) => (action ? [action.id] : [])));
    expect(ids.size).toBeGreaterThan(2);
    for (const id of ids) expect(STANDING).toContain(id);
  });

  it('o progresso fica sempre entre 0 e 1', () => {
    for (const action of sample(11)) {
      if (!action) continue;
      expect(action.progress).toBeGreaterThanOrEqual(0);
      expect(action.progress).toBeLessThan(1);
    }
  });

  it('bonecos com sementes diferentes não ficam sincronizados', () => {
    const first = sample(1).map((action) => action?.id ?? null);
    const second = sample(2).map((action) => action?.id ?? null);
    expect(first).not.toEqual(second);
  });

  it('à mesa, só usa ações de mesa', () => {
    for (const action of sample(5, IDLE_ACTIONS.table)) {
      if (action) expect(IDLE_ACTIONS.table).toContain(action.id);
    }
  });

  it('sem ações possíveis, fica parado', () => {
    expect(idleActionAt(10, 1, [])).toBeNull();
  });

  it('o peso da ação entra e sai suavemente', () => {
    expect(actionWeight(0)).toBe(0);
    expect(actionWeight(0.5)).toBe(1);
    expect(actionWeight(1)).toBe(0);
    expect(actionWeight(0.1)).toBeGreaterThan(0);
    expect(actionWeight(0.1)).toBeLessThan(1);
  });
});
