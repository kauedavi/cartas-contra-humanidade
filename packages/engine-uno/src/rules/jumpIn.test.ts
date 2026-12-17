import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import { act, countCards, expectError, handIds, rigged, topId, turnOf } from '../testing/fixtures';

const jumpIn = { houseRules: { jumpIn: true } };

/** Quatro jogadores; o topo é o 5 rosa e é a vez do p1. p3 tem o outro 5 rosa. */
const table = (settings = {}, top = 'pink-5-a') =>
  rigged({
    hands: [
      ['cyan-1-a', 'cyan-2-a'],
      ['yellow-1-a', 'yellow-2-a'],
      ['pink-5-b', 'pink-skip-b', 'purple-5-a'],
      ['purple-1-a', 'purple-2-a', 'pink-drawTwo-b'],
    ],
    top,
    settings,
  });

describe('Corte (RUC-3)', () => {
  it('desligado, ninguém joga fora da vez', () => {
    expectError(table(), { type: 'playCard', playerId: 'p3', cardId: 'pink-5-b' }, 'not-your-turn');
  });

  it('quem tem a carta idêntica joga fora da vez e a vez segue a partir dele', () => {
    const state = act(table(jumpIn), { type: 'playCard', playerId: 'p3', cardId: 'pink-5-b' });
    expect(topId(state)).toBe('pink-5-b');
    expect(handIds(state, 'p3')).not.toContain('pink-5-b');
    expect(turnOf(state).currentId).toBe('p4');
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('só vale carta idêntica: mesma cor e mesmo número ou símbolo', () => {
    // Mesmo número, outra cor.
    expectError(
      table(jumpIn),
      { type: 'playCard', playerId: 'p3', cardId: 'purple-5-a' },
      'not-your-turn',
    );
    // Mesma cor, outro símbolo.
    expectError(
      table(jumpIn),
      { type: 'playCard', playerId: 'p3', cardId: 'pink-skip-b' },
      'not-your-turn',
    );
    expectError(
      table(jumpIn),
      { type: 'playCard', playerId: 'p3', cardId: 'yellow-9-a' },
      'card-not-in-hand',
    );
  });

  it('o efeito da carta cortada vale a partir de quem cortou', () => {
    const state = act(table(jumpIn, 'pink-skip-a'), {
      type: 'playCard',
      playerId: 'p3',
      cardId: 'pink-skip-b',
    });
    // p3 cortou com Pular: p4 é pulado e a vez vai para p1.
    expect(turnOf(state).currentId).toBe('p1');
  });

  it('com acúmulo, cortar um +2 com outro +2 passa o total adiante', () => {
    const state = act(
      rigged({
        hands: [['cyan-1-a'], ['yellow-1-a'], ['pink-drawTwo-b', 'cyan-3-a'], ['purple-1-a']],
        top: 'pink-drawTwo-a',
        drawPenalty: 2,
        current: 'p2',
        settings: jumpIn,
      }),
      { type: 'playCard', playerId: 'p3', cardId: 'pink-drawTwo-b' },
    );
    expect(turnOf(state)).toMatchObject({ currentId: 'p4', drawPenalty: 4 });
    expect(handIds(state, 'p2')).toEqual(['yellow-1-a']);
  });

  it('coringa nunca corta', () => {
    expectError(
      rigged({
        hands: [['cyan-1-a'], ['wild-b']],
        top: 'wild-a',
        color: 'cyan',
        settings: jumpIn,
      }),
      { type: 'playCard', playerId: 'p2', cardId: 'wild-b', color: 'pink' },
      'not-your-turn',
    );
  });
});
