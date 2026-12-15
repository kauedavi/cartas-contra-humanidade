import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../cards';
import { act, countCards, expectError, handIds, rigged, topId, turnOf } from '../testing/fixtures';

const noStacking = { houseRules: { stacking: false, drawUntilPlayable: false } };

/** Três jogadores; p1 tem várias opções sobre um 5 rosa. */
const table = (settings = {}) =>
  rigged({
    hands: [
      [
        'pink-7-a',
        'cyan-5-a',
        'cyan-3-a',
        'pink-skip-a',
        'pink-reverse-a',
        'pink-drawTwo-a',
        'wild-a',
        'wildDrawFour-a',
      ],
      ['yellow-1-a', 'yellow-2-a', 'cyan-drawTwo-a', 'wildDrawFour-b'],
      ['purple-4-a', 'purple-6-a', 'wildDrawFour-c'],
    ],
    top: 'pink-5-a',
    settings,
  });

describe('descartar', () => {
  it('aceita a mesma cor e passa a vez no sentido horário', () => {
    const state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });
    expect(topId(state)).toBe('pink-7-a');
    expect(handIds(state, 'p1')).not.toContain('pink-7-a');
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', color: 'pink' });
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('aceita o mesmo número e troca a cor atual', () => {
    const state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'cyan-5-a' });
    expect(turnOf(state).color).toBe('cyan');
  });

  it('recusa carta que não combina, carta de fora da mão e jogada fora da vez', () => {
    expectError(
      table(),
      { type: 'playCard', playerId: 'p1', cardId: 'cyan-3-a' },
      'card-not-playable',
    );
    expectError(
      table(),
      { type: 'playCard', playerId: 'p1', cardId: 'yellow-1-a' },
      'card-not-in-hand',
    );
    expectError(
      table(),
      { type: 'playCard', playerId: 'p2', cardId: 'yellow-1-a' },
      'not-your-turn',
    );
  });

  it('coringa exige a cor escolhida e a usa como cor atual (RU-05)', () => {
    expectError(table(), { type: 'playCard', playerId: 'p1', cardId: 'wild-a' }, 'color-required');
    expectError(
      table(),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a', color: 'cyan' },
      'color-not-allowed',
    );
    const state = act(table(), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'wild-a',
      color: 'purple',
    });
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', color: 'purple' });
  });

  it('recusa jogar fora de uma mão', () => {
    const lobby = act(table(), { type: 'resetToLobby' });
    expectError(lobby, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' }, 'wrong-phase');
  });
});

describe('cartas especiais', () => {
  it('Pular: o próximo perde a vez', () => {
    const state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'pink-skip-a' });
    expect(turnOf(state).currentId).toBe('p3');
  });

  it('Inverter: muda o sentido e a vez volta para o anterior', () => {
    const state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'pink-reverse-a' });
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', direction: -1 });
    const next = act(state, {
      type: 'playCard',
      playerId: 'p3',
      cardId: 'wildDrawFour-c',
      color: 'cyan',
    });
    expect(turnOf(next).currentId).toBe('p2');
  });

  it('Inverter com 2 jogadores funciona como Pular', () => {
    const state = rigged({
      hands: [['pink-reverse-a', 'pink-1-a'], ['cyan-1-a']],
      top: 'pink-5-a',
    });
    const after = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-reverse-a' });
    expect(turnOf(after).currentId).toBe('p1');
  });

  it('Pular com 2 jogadores devolve a vez a quem jogou', () => {
    const state = rigged({ hands: [['pink-skip-a', 'pink-1-a'], ['cyan-1-a']], top: 'pink-5-a' });
    expect(
      turnOf(act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-skip-a' })).currentId,
    ).toBe('p1');
  });

  it('sem acúmulo, +2 faz o próximo comprar 2 e perder a vez', () => {
    const state = act(table(noStacking), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-drawTwo-a',
    });
    expect(handIds(state, 'p2')).toHaveLength(6);
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 0 });
  });

  it('sem acúmulo, +4 faz o próximo comprar 4 e troca a cor', () => {
    const state = act(table(noStacking), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'wildDrawFour-a',
      color: 'yellow',
    });
    expect(handIds(state, 'p2')).toHaveLength(8);
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', color: 'yellow' });
  });
});

describe('acúmulo de +2 e +4 (RUC-1)', () => {
  it('passa o total adiante até alguém comprar', () => {
    let state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' });
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 2 });
    expect(handIds(state, 'p2')).toHaveLength(4);

    state = act(state, { type: 'playCard', playerId: 'p2', cardId: 'cyan-drawTwo-a' });
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 4, color: 'cyan' });

    state = act(state, {
      type: 'playCard',
      playerId: 'p3',
      cardId: 'wildDrawFour-c',
      color: 'yellow',
    });
    expect(turnOf(state)).toMatchObject({ currentId: 'p1', drawPenalty: 8 });

    state = act(state, { type: 'drawCard', playerId: 'p1' });
    expect(handIds(state, 'p1')).toHaveLength(7 + 8);
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('com acúmulo, só vale responder com +2/+4 ou comprar', () => {
    const state = act(table(), { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' });
    expectError(
      state,
      { type: 'playCard', playerId: 'p2', cardId: 'yellow-1-a' },
      'penalty-pending',
    );
  });

  it('nunca +2 sobre +4', () => {
    const state = act(table(), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'wildDrawFour-a',
      color: 'cyan',
    });
    expectError(
      state,
      { type: 'playCard', playerId: 'p2', cardId: 'cyan-drawTwo-a' },
      'penalty-pending',
    );
    const after = act(state, {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'wildDrawFour-b',
      color: 'pink',
    });
    expect(turnOf(after).drawPenalty).toBe(8);
  });
});
