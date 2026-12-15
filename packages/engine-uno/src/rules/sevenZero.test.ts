import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../cards';
import { act, countCards, expectError, handIds, rigged, turnOf } from '../testing/fixtures';

const sevenZero = { houseRules: { sevenZero: true } };

/** Três jogadores sobre um 5 rosa; p1 tem um 7 e um 0 rosa. */
const table = (settings = {}) =>
  rigged({
    hands: [
      ['pink-7-a', 'pink-0-a', 'cyan-1-a'],
      ['yellow-1-a', 'yellow-2-a'],
      ['purple-4-a', 'purple-6-a', 'purple-8-a', 'purple-9-a'],
    ],
    top: 'pink-5-a',
    settings,
  });

describe('7 e 0 (RUC-4)', () => {
  it('desligada, o 7 é um número comum e não aceita alvo', () => {
    const state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });
    expect(handIds(state, 'p1')).toEqual(['pink-0-a', 'cyan-1-a']);
    expectError(
      table(),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a', targetId: 'p2' },
      'target-not-allowed',
    );
  });

  it('o 7 troca a mão de quem jogou com a do alvo escolhido', () => {
    const state = act(table(sevenZero), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-7-a',
      targetId: 'p3',
    });
    expect(handIds(state, 'p1')).toEqual(['purple-4-a', 'purple-6-a', 'purple-8-a', 'purple-9-a']);
    expect(handIds(state, 'p3')).toEqual(['pink-0-a', 'cyan-1-a']);
    expect(turnOf(state).currentId).toBe('p2');
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('o 7 exige um alvo válido: outro jogador da mão', () => {
    const play = { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' } as const;
    expectError(table(sevenZero), play, 'target-required');
    expectError(table(sevenZero), { ...play, targetId: 'p1' }, 'invalid-target');
    expectError(table(sevenZero), { ...play, targetId: 'ninguém' }, 'invalid-target');
    expectError(
      table(sevenZero),
      { type: 'playCard', playerId: 'p1', cardId: 'cyan-1-a', targetId: 'p2' },
      'target-not-allowed',
    );
  });

  it('o 0 passa todas as mãos no sentido do jogo', () => {
    const state = act(table(sevenZero), { type: 'playCard', playerId: 'p1', cardId: 'pink-0-a' });
    // Sentido horário: p1 → p2 → p3 → p1.
    expect(handIds(state, 'p2')).toEqual(['pink-7-a', 'cyan-1-a']);
    expect(handIds(state, 'p3')).toEqual(['yellow-1-a', 'yellow-2-a']);
    expect(handIds(state, 'p1')).toEqual(['purple-4-a', 'purple-6-a', 'purple-8-a', 'purple-9-a']);
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('no sentido anti-horário, o 0 passa as mãos para o outro lado', () => {
    const state = act(
      rigged({
        hands: [['pink-0-a', 'cyan-1-a'], ['yellow-1-a'], ['purple-4-a']],
        top: 'pink-5-a',
        direction: -1,
        settings: sevenZero,
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-0-a' },
    );
    expect(handIds(state, 'p3')).toEqual(['cyan-1-a']);
    expect(handIds(state, 'p2')).toEqual(['purple-4-a']);
    expect(handIds(state, 'p1')).toEqual(['yellow-1-a']);
  });

  it('com a última carta sendo um 7, a mão acaba sem troca', () => {
    const state = act(
      rigged({ hands: [['pink-7-a'], ['yellow-1-a']], top: 'pink-5-a', settings: sevenZero }),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a', targetId: 'p2' },
    );
    expect(state.phase.kind).not.toBe('turn');
    expect(handIds(state, 'p2')).toEqual(['yellow-1-a']);
  });

  it('quem recebe uma mão nova perde o aviso de "SUN!" e ninguém pode ser pego', () => {
    const called = act(
      rigged({
        hands: [['pink-7-a', 'cyan-1-a'], ['yellow-1-a', 'yellow-2-a'], ['purple-4-a']],
        top: 'pink-5-a',
        settings: sevenZero,
      }),
      { type: 'callLastCard', playerId: 'p1' },
    );
    const state = act(called, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-7-a',
      targetId: 'p2',
    });
    expect(state.players.every((p) => !p.calledLastCard)).toBe(true);
    expect(turnOf(state).lastCardRisk).toBeNull();
  });
});
