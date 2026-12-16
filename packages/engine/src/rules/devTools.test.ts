import { describe, expect, it } from 'vitest';
import {
  act,
  currentRound,
  expectError,
  handOf,
  lobbyWith,
  startedGame,
} from '../testing/fixtures';

/** Uma carta branca que está no monte (não está na mão de ninguém). */
const cardInPile = (state: ReturnType<typeof startedGame>) => state.white.drawPile[0]!;

describe('ferramentas da sala de admin', () => {
  it('dá uma carta branca do monte para a mão do jogador', () => {
    const state = startedGame(3);
    const card = cardInPile(state);
    const next = act(state, { type: 'grantCard', playerId: 'p2', cardId: card.id });

    expect(handOf(next, 'p2').at(-1)).toEqual(card);
    expect(handOf(next, 'p2')).toHaveLength(handOf(state, 'p2').length + 1);
    expect(next.white.drawPile.some((c) => c.id === card.id)).toBe(false);
  });

  it('dá uma carta que estava no descarte (ela sai de lá)', () => {
    const base = startedGame(3);
    const card = cardInPile(base);
    const state = {
      ...base,
      white: { drawPile: base.white.drawPile.slice(1), discardPile: [card] },
    };
    const next = act(state, { type: 'grantCard', playerId: 'p1', cardId: card.id });

    expect(next.white.discardPile).toEqual([]);
    expect(handOf(next, 'p1').at(-1)).toEqual(card);
  });

  it('recusa uma carta que já está na mão de alguém', () => {
    const state = startedGame(3);
    const taken = handOf(state, 'p3')[0]!;
    expectError(state, { type: 'grantCard', playerId: 'p1', cardId: taken.id }, 'card-unavailable');
  });

  it('recusa uma carta que está entre as respostas da rodada', () => {
    const state = startedGame(3);
    const player = currentRound(state).participants[0]!;
    const played = handOf(state, player)[0]!;
    const next = act(state, { type: 'playCards', playerId: player, cardIds: [played.id] });
    expectError(next, { type: 'grantCard', playerId: 'p1', cardId: played.id }, 'card-unavailable');
  });

  it('recusa cartas desconhecidas, jogadores desconhecidos e o lobby', () => {
    const state = startedGame(3);
    const card = cardInPile(state);
    expectError(state, { type: 'grantCard', playerId: 'p1', cardId: 'nada' }, 'card-unavailable');
    expectError(state, { type: 'grantCard', playerId: 'x', cardId: card.id }, 'player-not-found');
    expectError(
      lobbyWith(3),
      { type: 'grantCard', playerId: 'p1', cardId: card.id },
      'wrong-phase',
    );
  });

  it('a carta preta escolhida vira a pergunta da próxima rodada', () => {
    const state = startedGame(3);
    const chosen = state.black.drawPile.at(-1)!;
    const next = act(state, { type: 'stackBlackCard', cardId: chosen.id });

    expect(next.black.drawPile[0]).toEqual(chosen);
    expect(next.black.drawPile.filter((c) => c.id === chosen.id)).toHaveLength(1);
    expect(next.black.drawPile).toHaveLength(state.black.drawPile.length);
  });

  it('recusa uma carta preta desconhecida', () => {
    expectError(startedGame(3), { type: 'stackBlackCard', cardId: 'nada' }, 'card-unavailable');
  });
});
