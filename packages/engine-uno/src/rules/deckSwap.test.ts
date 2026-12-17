import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import { act, countCards, expectError, handIds, rigged, turnOf } from '../testing/fixtures';

/** Três jogadores sobre um 5 rosa; p1 tem a Troca de Deck. */
const table = (settings = {}) =>
  rigged({
    hands: [
      ['deckSwap-a', 'cyan-1-a'],
      ['yellow-1-a', 'yellow-2-a'],
      ['purple-4-a', 'purple-6-a', 'purple-8-a', 'purple-9-a'],
    ],
    top: 'pink-5-a',
    settings,
  });

const swapWith = (targetId?: string) =>
  ({
    type: 'playCard',
    playerId: 'p1',
    cardId: 'deckSwap-a',
    color: 'yellow',
    ...(targetId === undefined ? {} : { targetId }),
  }) as const;

describe('Troca de Deck', () => {
  it('troca a mão de quem jogou com a do alvo escolhido e muda a cor', () => {
    const state = act(table(), swapWith('p3'));
    expect(handIds(state, 'p1')).toEqual(['purple-4-a', 'purple-6-a', 'purple-8-a', 'purple-9-a']);
    expect(handIds(state, 'p3')).toEqual(['cyan-1-a']);
    expect(handIds(state, 'p2')).toEqual(['yellow-1-a', 'yellow-2-a']);
    expect(turnOf(state).color).toBe('yellow');
    expect(turnOf(state).currentId).toBe('p2');
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('funciona mesmo com a regra 7 e 0 desligada', () => {
    const state = act(table({ houseRules: { sevenZero: false } }), swapWith('p2'));
    expect(handIds(state, 'p1')).toEqual(['yellow-1-a', 'yellow-2-a']);
    expect(handIds(state, 'p2')).toEqual(['cyan-1-a']);
  });

  it('exige a cor e um alvo válido: outro jogador da mão', () => {
    expectError(table(), swapWith(), 'target-required');
    expectError(table(), swapWith('p1'), 'invalid-target');
    expectError(table(), swapWith('ninguém'), 'invalid-target');
    expectError(
      table(),
      { type: 'playCard', playerId: 'p1', cardId: 'deckSwap-a', targetId: 'p2' },
      'color-required',
    );
  });

  it('quem recebe 1 carta pela troca não pode ser pego por não ter gritado "SUN!"', () => {
    const state = act(table(), swapWith('p3'));
    expect(turnOf(state).lastCardRisk).toBeNull();
  });

  it('não responde a um +2 pendente', () => {
    const pending = rigged({
      hands: [['deckSwap-a', 'cyan-1-a'], ['yellow-1-a']],
      top: 'pink-drawTwo-a',
      drawPenalty: 2,
    });
    expectError(pending, swapWith('p2'), 'penalty-pending');
  });

  it('como última carta, fecha a mão sem trocar nada', () => {
    const last = rigged({
      hands: [['deckSwap-a'], ['yellow-1-a', 'yellow-2-a']],
      top: 'pink-5-a',
    });
    const state = act(last, swapWith('p2'));
    expect(state.phase.kind).not.toBe('turn');
    expect(handIds(state, 'p2')).toEqual(['yellow-1-a', 'yellow-2-a']);
  });
});
