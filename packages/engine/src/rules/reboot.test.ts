import { describe, expect, it } from 'vitest';
import { updatePlayer } from '../players';
import { DEFAULT_SETTINGS } from '../settings';
import type { GameState } from '../state';
import {
  act,
  countCards,
  currentRound,
  expectError,
  handOf,
  playAll,
  startedGame,
} from '../testing/fixtures';

const withReboot = { houseRules: { ...DEFAULT_SETTINGS.houseRules, rebootTheUniverse: true } };

function withScore(state: GameState, playerId: string, score: number): GameState {
  return { ...state, players: updatePlayer(state.players, playerId, (p) => ({ ...p, score })) };
}

describe('Reiniciar o Universo', () => {
  const game = startedGame(4, withReboot);
  const { czarId, participants } = currentRound(game);
  const czar = czarId!;
  const player = participants[0]!;

  it('gasta 1 ponto e troca as cartas escolhidas por outras', () => {
    const before = withScore(game, czar, 2);
    const swapped = handOf(before, czar).slice(0, 3);
    const state = act(before, {
      type: 'rebootHand',
      playerId: czar,
      cardIds: swapped.map((c) => c.id),
    });

    const hand = handOf(state, czar);
    expect(state.players.find((p) => p.id === czar)?.score).toBe(1);
    expect(hand).toHaveLength(10);
    expect(hand.some((card) => swapped.includes(card))).toBe(false);
    expect(state.white.discardPile).toEqual(expect.arrayContaining(swapped));
    expect(countCards(state)).toEqual(countCards(game));
  });

  it('precisa da regra ligada', () => {
    const off = withScore(startedGame(4), czar, 2);
    const cardIds = [handOf(off, czar)[0]!.id];
    expectError(off, { type: 'rebootHand', playerId: czar, cardIds }, 'rule-disabled');
  });

  it('precisa ter pelo menos 1 ponto', () => {
    const cardIds = [handOf(game, czar)[0]!.id];
    expectError(game, { type: 'rebootHand', playerId: czar, cardIds }, 'not-enough-points');
  });

  it('não vale durante a sua jogada, só depois de jogar', () => {
    const state = withScore(game, player, 1);
    const cardIds = [handOf(state, player)[0]!.id];
    expectError(state, { type: 'rebootHand', playerId: player, cardIds }, 'must-play-first');

    const judging = playAll(state);
    const afterPlay = act(judging, {
      type: 'rebootHand',
      playerId: player,
      cardIds: [handOf(judging, player)[0]!.id],
    });
    expect(afterPlay.players.find((p) => p.id === player)?.score).toBe(0);
  });

  it('recusa cartas que não estão na mão, repetidas ou nenhuma', () => {
    const state = withScore(game, czar, 1);
    const card = handOf(state, czar)[0]!.id;
    const other = handOf(state, player)[0]!.id;
    expectError(state, { type: 'rebootHand', playerId: czar, cardIds: [] }, 'wrong-card-count');
    expectError(
      state,
      { type: 'rebootHand', playerId: czar, cardIds: [card, card] },
      'duplicate-card',
    );
    expectError(
      state,
      { type: 'rebootHand', playerId: czar, cardIds: [other] },
      'card-not-in-hand',
    );
  });
});
