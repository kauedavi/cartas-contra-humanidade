import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import { UNO_HAND_SIZE } from '../settings';
import type { UnoGameState } from '../state';
import { act, countCards, expectError, handIds, rigged, turnOf } from '../testing/fixtures';

/** p1 está a uma carta de vencer; p2 e p3 seguram 70 e 3 pontos. */
const table = (settings = {}) =>
  rigged({
    hands: [['pink-7-a'], ['pink-skip-a', 'wild-a'], ['cyan-3-a']],
    top: 'pink-5-a',
    settings,
  });

const withScore = (state: UnoGameState, playerId: string, score: number): UnoGameState => ({
  ...state,
  players: state.players.map((p) => (p.id === playerId ? { ...p, score } : p)),
});

const win = (state: UnoGameState, cardId = 'pink-7-a', color?: 'cyan') =>
  act(state, { type: 'playCard', playerId: 'p1', cardId, ...(color ? { color } : {}) });

describe('fim da mão (RU-11, RU-12)', () => {
  it('quem zera a mão vence e soma as cartas dos outros', () => {
    const state = win(table());
    expect(state.phase).toEqual({
      kind: 'handOver',
      winnerId: 'p1',
      points: 73,
      cometHolderId: null,
    });
    expect(state.players.find((p) => p.id === 'p1')?.score).toBe(73);
    expect(state.lastHandWinnerId).toBe('p1');
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('chegando à meta, a partida acaba', () => {
    const state = win(withScore(table(), 'p1', 450));
    expect(state.phase).toMatchObject({ kind: 'gameOver', winnerId: 'p1' });
  });

  it('no modo "mão única", quem zera vence a partida', () => {
    expect(win(table({ scoring: 'singleHand' })).phase.kind).toBe('gameOver');
  });

  it('se a última carta é +2, o próximo compra mesmo assim e as cartas contam', () => {
    const state = rigged({
      hands: [['pink-drawTwo-a'], ['cyan-1-a'], ['cyan-2-a']],
      top: 'pink-5-a',
      drawPile: ['cyan-9-a', 'cyan-8-a'],
    });
    const after = win(state, 'pink-drawTwo-a');
    expect(handIds(after, 'p2')).toEqual(['cyan-1-a', 'cyan-9-a', 'cyan-8-a']);
    expect(after.phase).toMatchObject({ kind: 'handOver', points: 1 + 9 + 8 + 2 });
  });

  it('o +4 final soma ao acúmulo pendente', () => {
    const state = rigged({
      hands: [['wildDrawFour-a'], ['cyan-1-a'], ['cyan-2-a']],
      top: 'pink-drawTwo-a',
      drawPenalty: 2,
    });
    const after = win(state, 'wildDrawFour-a', 'cyan');
    expect(handIds(after, 'p2')).toHaveLength(1 + 6);
  });

  it('a próxima mão começa pelo jogador depois do vencedor, com tudo novo (RU-03)', () => {
    const next = act(win(table()), { type: 'startNextHand' });
    expect(turnOf(next)).toMatchObject({ currentId: 'p2', direction: 1, drawPenalty: 0 });
    expect(next.handNumber).toBe(2);
    expect(next.players.every((p) => p.hand.length === UNO_HAND_SIZE)).toBe(true);
    expect(next.players.find((p) => p.id === 'p1')?.score).toBe(73);
    expect(countCards(next)).toBe(UNO_DECK_SIZE);
  });

  it('a próxima mão só começa depois do resultado', () => {
    expectError(table(), { type: 'startNextHand' }, 'wrong-phase');
  });
});
