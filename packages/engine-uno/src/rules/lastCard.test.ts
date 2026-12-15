import { describe, expect, it } from 'vitest';
import { act, expectError, handIds, rigged, turnOf } from '../testing/fixtures';

const table = () =>
  rigged({
    hands: [
      ['pink-7-a', 'cyan-3-a'],
      ['pink-1-a', 'yellow-2-a', 'yellow-3-a'],
      ['purple-4-a', 'purple-5-a'],
    ],
    top: 'pink-5-a',
    settings: { houseRules: { stacking: true, drawUntilPlayable: false } },
  });

const playSeven = (state = table()) =>
  act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });

describe('"SUN!" e "Pegou!" (RU-08)', () => {
  it('quem fica com 1 carta sem avisar pode ser pego e compra 2', () => {
    const risky = playSeven();
    expect(turnOf(risky).lastCardRisk).toBe('p1');

    const caught = act(risky, { type: 'catchLastCard', playerId: 'p3', targetId: 'p1' });
    expect(handIds(caught, 'p1')).toHaveLength(3);
    expect(turnOf(caught)).toMatchObject({ lastCardRisk: null, currentId: 'p2' });
  });

  it('vale o primeiro "Pegou!": o segundo não acha mais nada', () => {
    const caught = act(playSeven(), { type: 'catchLastCard', playerId: 'p3', targetId: 'p1' });
    expectError(
      caught,
      { type: 'catchLastCard', playerId: 'p2', targetId: 'p1' },
      'nothing-to-catch',
    );
  });

  it('quem avisou com 2 cartas na própria vez fica protegido', () => {
    const called = act(table(), { type: 'callLastCard', playerId: 'p1' });
    const played = playSeven(called);
    expect(turnOf(played).lastCardRisk).toBeNull();
    expectError(
      played,
      { type: 'catchLastCard', playerId: 'p2', targetId: 'p1' },
      'nothing-to-catch',
    );
  });

  it('quem tem 1 carta ainda pode avisar antes de ser pego', () => {
    const saved = act(playSeven(), { type: 'callLastCard', playerId: 'p1' });
    expect(turnOf(saved).lastCardRisk).toBeNull();
    expect(saved.players.find((p) => p.id === 'p1')?.calledLastCard).toBe(true);
  });

  it('a janela fecha quando o próximo jogador age', () => {
    const next = act(playSeven(), { type: 'playCard', playerId: 'p2', cardId: 'pink-1-a' });
    expect(turnOf(next).lastCardRisk).toBeNull();
    expectError(
      next,
      { type: 'catchLastCard', playerId: 'p3', targetId: 'p1' },
      'nothing-to-catch',
    );
  });

  it('ninguém pega a si mesmo', () => {
    expectError(
      playSeven(),
      { type: 'catchLastCard', playerId: 'p1', targetId: 'p1' },
      'nothing-to-catch',
    );
  });

  it('só avisa com 2 cartas na própria vez ou com 1 carta', () => {
    expectError(table(), { type: 'callLastCard', playerId: 'p2' }, 'cannot-call-yet');
    expectError(table(), { type: 'callLastCard', playerId: 'p3' }, 'cannot-call-yet');
  });

  it('comprar cartas desfaz o aviso', () => {
    const state = rigged({
      hands: [['cyan-3-a'], ['yellow-1-a']],
      top: 'pink-5-a',
      drawPile: ['yellow-9-a'],
      settings: { houseRules: { stacking: true, drawUntilPlayable: false } },
    });
    const called = act(state, { type: 'callLastCard', playerId: 'p1' });
    expect(called.players[0]?.calledLastCard).toBe(true);
    const drawn = act(called, { type: 'drawCard', playerId: 'p1' });
    expect(drawn.players[0]?.calledLastCard).toBe(false);
  });
});
