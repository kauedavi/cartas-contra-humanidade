import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import type { UnoGameState } from '../state';
import {
  act,
  card,
  countCards,
  expectError,
  handIds,
  rigged,
  topId,
  turnOf,
} from '../testing/fixtures';

const drawOne = { houseRules: { stacking: true, drawUntilPlayable: false } };

const table = (drawPile: string[], settings = drawOne) =>
  rigged({
    hands: [
      ['cyan-3-a', 'cyan-4-a'],
      ['yellow-1-a', 'yellow-2-a'],
      ['purple-1-a', 'purple-2-a'],
    ],
    top: 'pink-5-a',
    drawPile,
    settings,
  });

const withPile = (
  state: UnoGameState,
  drawPile: string[],
  discardPile: string[],
): UnoGameState => ({
  ...state,
  pile: { drawPile: drawPile.map(card), discardPile: discardPile.map(card) },
});

describe('comprar 1 carta (RU-06)', () => {
  it('se a carta comprada serve, o jogador pode jogá-la', () => {
    const state = act(table(['pink-9-a']), { type: 'drawCard', playerId: 'p1' });
    expect(handIds(state, 'p1')).toContain('pink-9-a');
    expect(turnOf(state)).toMatchObject({ currentId: 'p1', drawnCardId: 'pink-9-a' });

    const played = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-9-a' });
    expect(topId(played)).toBe('pink-9-a');
    expect(turnOf(played).currentId).toBe('p2');
  });

  it('depois de comprar, só a carta comprada pode ser jogada, e uma compra por vez', () => {
    const state = rigged({
      hands: [['pink-1-a', 'cyan-4-a'], ['yellow-1-a']],
      top: 'pink-5-a',
      drawPile: ['pink-9-a'],
      settings: drawOne,
    });
    const drawn = act(state, { type: 'drawCard', playerId: 'p1' });
    expectError(drawn, { type: 'playCard', playerId: 'p1', cardId: 'pink-1-a' }, 'only-drawn-card');
    expectError(drawn, { type: 'drawCard', playerId: 'p1' }, 'already-drew');
  });

  it('pode guardar a carta comprada e passar a vez', () => {
    const drawn = act(table(['pink-9-a']), { type: 'drawCard', playerId: 'p1' });
    const passed = act(drawn, { type: 'passTurn', playerId: 'p1' });
    expect(handIds(passed, 'p1')).toContain('pink-9-a');
    expect(turnOf(passed)).toMatchObject({ currentId: 'p2', drawnCardId: null });
  });

  it('só passa depois de comprar', () => {
    expectError(table([]), { type: 'passTurn', playerId: 'p1' }, 'must-draw-first');
  });

  it('se a carta comprada não serve, a vez passa sozinha', () => {
    const state = act(table(['yellow-9-a']), { type: 'drawCard', playerId: 'p1' });
    expect(handIds(state, 'p1')).toHaveLength(3);
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawnCardId: null });
  });

  it('só o jogador da vez compra', () => {
    expectError(table([]), { type: 'drawCard', playerId: 'p2' }, 'not-your-turn');
  });
});

describe('comprar até poder (RUC-2)', () => {
  const untilPlayable = { houseRules: { stacking: true, drawUntilPlayable: true } };

  it('compra até sair uma carta que dá para jogar', () => {
    const state = act(table(['yellow-9-a', 'purple-8-a', 'cyan-5-b', 'pink-1-b'], untilPlayable), {
      type: 'drawCard',
      playerId: 'p1',
    });
    expect(handIds(state, 'p1')).toEqual([
      'cyan-3-a',
      'cyan-4-a',
      'yellow-9-a',
      'purple-8-a',
      'cyan-5-b',
    ]);
    expect(turnOf(state)).toMatchObject({ currentId: 'p1', drawnCardId: 'cyan-5-b' });
  });

  it('para quando o monte e o descarte acabam, sem travar', () => {
    const state = withPile(table([], untilPlayable), ['yellow-9-a', 'purple-8-a'], ['pink-5-a']);
    const after = act(state, { type: 'drawCard', playerId: 'p1' });
    expect(handIds(after, 'p1')).toHaveLength(4);
    expect(turnOf(after).currentId).toBe('p2');
  });

  it('não vale para o acúmulo: compra o total exato', () => {
    const state = rigged({
      hands: [['cyan-3-a'], ['yellow-1-a']],
      top: 'wildDrawFour-a',
      color: 'pink',
      drawPenalty: 4,
      settings: untilPlayable,
    });
    const after = act(state, { type: 'drawCard', playerId: 'p1' });
    expect(handIds(after, 'p1')).toHaveLength(5);
    expect(turnOf(after)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
  });
});

describe('monte vazio (RU-10)', () => {
  it('reembaralha o descarte sem mexer na carta do topo', () => {
    const state = withPile(table([]), [], ['cyan-1-a', 'cyan-2-a', 'pink-5-a']);
    const after = act(state, { type: 'drawCard', playerId: 'p1' });
    expect(topId(after)).toBe('pink-5-a');
    expect(after.pile.discardPile).toHaveLength(1);
    expect(handIds(after, 'p1').some((id) => id === 'cyan-1-a' || id === 'cyan-2-a')).toBe(true);
  });

  it('sem nenhuma carta para comprar, a vez passa (a partida não trava)', () => {
    const state = withPile(table([]), [], ['pink-5-a']);
    const after = act(state, { type: 'drawCard', playerId: 'p1' });
    expect(handIds(after, 'p1')).toHaveLength(2);
    expect(turnOf(after).currentId).toBe('p2');
  });

  it('as 108 cartas continuam existindo depois de várias compras', () => {
    let state = table([]);
    for (let i = 0; i < 30; i++) {
      state = act(state, { type: 'drawCard', playerId: turnOf(state).currentId });
      if (turnOf(state).drawnCardId !== null) {
        state = act(state, { type: 'passTurn', playerId: turnOf(state).currentId });
      }
    }
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });
});
