import { describe, expect, it } from 'vitest';
import { act, ctx, expectError, handIds, rigged, turnOf } from '../testing/fixtures';

const table = (settings = {}) =>
  rigged({
    hands: [
      ['cyan-3-a', 'cyan-4-a'],
      ['yellow-1-a', 'yellow-2-a'],
    ],
    top: 'pink-5-a',
    drawPile: ['yellow-9-a', 'purple-8-a', 'pink-9-a', 'cyan-1-a'],
    settings: { turnSeconds: 30, ...settings },
  });

const DEADLINE = 30_000;

describe('prazo da vez (RU-09)', () => {
  it('não aceita aviso adiantado nem prazo desligado', () => {
    expectError(table(), { type: 'timeout' }, 'deadline-not-reached', ctx(DEADLINE - 1));
    expectError(table({ turnSeconds: null }), { type: 'timeout' }, 'no-deadline', ctx(DEADLINE));
  });

  it('com "comprar até poder", compra até sair uma que serve, guarda e passa a vez', () => {
    const state = act(table(), { type: 'timeout' }, ctx(DEADLINE));
    expect(handIds(state, 'p1')).toEqual([
      'cyan-3-a',
      'cyan-4-a',
      'yellow-9-a',
      'purple-8-a',
      'pink-9-a',
    ]);
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', deadline: DEADLINE + DEADLINE });
  });

  it('sem "comprar até poder", compra só 1 carta e passa a vez', () => {
    const drawOne = { houseRules: { stacking: true, drawUntilPlayable: false } };
    const state = act(table(drawOne), { type: 'timeout' }, ctx(DEADLINE));
    expect(handIds(state, 'p1')).toEqual(['cyan-3-a', 'cyan-4-a', 'yellow-9-a']);
    expect(turnOf(state).currentId).toBe('p2');
  });

  it('se já comprou, só passa a vez', () => {
    const drawn = act(table(), { type: 'drawCard', playerId: 'p1' });
    expect(turnOf(drawn).drawnCardId).toBe('pink-9-a');
    const state = act(drawn, { type: 'timeout' }, ctx(DEADLINE));
    expect(handIds(state, 'p1')).toHaveLength(5);
    expect(turnOf(state).currentId).toBe('p2');
  });

  it('com acúmulo pendente, compra o total', () => {
    const state = rigged({
      hands: [['cyan-3-a'], ['yellow-1-a']],
      top: 'pink-drawTwo-a',
      drawPenalty: 6,
    });
    const after = act(state, { type: 'timeout' }, ctx(DEADLINE));
    expect(handIds(after, 'p1')).toHaveLength(7);
    expect(turnOf(after)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
  });

  it('fecha a janela do "Pegou!"', () => {
    const state = rigged({ hands: [['cyan-3-a'], ['yellow-1-a']], top: 'pink-5-a' });
    const risky = { ...state, phase: { ...turnOf(state), lastCardRisk: 'p2' } };
    expect(turnOf(act(risky, { type: 'timeout' }, ctx(DEADLINE))).lastCardRisk).toBeNull();
  });
});
