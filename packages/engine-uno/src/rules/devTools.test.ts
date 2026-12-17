import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import type { UnoGameState } from '../state';
import {
  act,
  card,
  countCards,
  expectError,
  handIds,
  lobbyWith,
  rigged,
  topId,
  turnOf,
} from '../testing/fixtures';

const table = (drawPile: string[] = []) =>
  rigged({
    hands: [
      ['cyan-3-a', 'cyan-4-a'],
      ['yellow-1-a', 'pink-2-a'],
    ],
    top: 'pink-5-a',
    drawPile,
  });

/** Tira todas as cópias com esses ids do monte e põe no descarte, embaixo do topo. */
const toDiscard = (state: UnoGameState, ids: string[]): UnoGameState => ({
  ...state,
  pile: {
    drawPile: state.pile.drawPile.filter((c) => !ids.includes(c.id)),
    discardPile: [...ids.map(card), ...state.pile.discardPile],
  },
});

describe('dar carta na sala de admin', () => {
  it('o jogador recebe a carta pedida, que sai do monte', () => {
    const state = table();
    const next = act(state, { type: 'grantCard', playerId: 'p2', cardId: 'wildDrawFour-a' });

    expect(handIds(next, 'p2')).toEqual(['yellow-1-a', 'pink-2-a', 'wildDrawFour-a']);
    expect(next.pile.drawPile.some((c) => c.id === 'wildDrawFour-a')).toBe(false);
    expect(countCards(next)).toBe(UNO_DECK_SIZE);
  });

  it('se a cópia pedida não está livre, vale outra cópia com a mesma face', () => {
    const next = act(table(), { type: 'grantCard', playerId: 'p1', cardId: 'pink-2-a' });
    expect(handIds(next, 'p1')).toContain('pink-2-b');
  });

  it('usa uma cópia do descarte, mas nunca o topo', () => {
    const state = toDiscard(table(), ['deckSwap-a', 'deckSwap-b']);
    const next = act(state, { type: 'grantCard', playerId: 'p1', cardId: 'deckSwap-a' });

    expect(handIds(next, 'p1')).toContain('deckSwap-a');
    expect(topId(next)).toBe('pink-5-a');
    expect(countCards(next)).toBe(UNO_DECK_SIZE);
    // A outra cópia do 5 rosa está na mão do p2: só sobraria o topo.
    const topOnly = rigged({ hands: [['cyan-1-a'], ['pink-5-b']], top: 'pink-5-a' });
    expectError(
      topOnly,
      { type: 'grantCard', playerId: 'p1', cardId: 'pink-5-a' },
      'card-unavailable',
    );
  });

  it('recusa quando todas as cópias estão em mãos ou no topo', () => {
    const state = rigged({ hands: [['pink-0-a'], ['cyan-1-a']], top: 'pink-5-a' });
    expectError(
      state,
      { type: 'grantCard', playerId: 'p2', cardId: 'pink-0-a' },
      'card-unavailable',
    );
  });

  it('quem recebe carta perde o "SUN!" e deixa de poder ser pego', () => {
    const base = table();
    const state: UnoGameState = {
      ...base,
      players: base.players.map((p) => (p.id === 'p1' ? { ...p, calledLastCard: true } : p)),
      phase: { ...turnOf(base), lastCardRisk: 'p1' },
    };
    const next = act(state, { type: 'grantCard', playerId: 'p1', cardId: 'cyan-9-a' });

    expect(next.players.find((p) => p.id === 'p1')?.calledLastCard).toBe(false);
    expect(turnOf(next).lastCardRisk).toBeNull();
  });

  it('recusa fora de uma mão, jogadores desconhecidos e cartas que não existem', () => {
    expectError(
      lobbyWith(2),
      { type: 'grantCard', playerId: 'p1', cardId: 'pink-2-a' },
      'wrong-phase',
    );
    expectError(
      table(),
      { type: 'grantCard', playerId: 'x', cardId: 'pink-2-a' },
      'player-not-found',
    );
    expectError(table(), { type: 'grantCard', playerId: 'p1', cardId: 'nada' }, 'card-unavailable');
  });
});
