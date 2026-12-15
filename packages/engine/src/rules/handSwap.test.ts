import { describe, expect, it } from 'vitest';
import type { GameAction } from '../actions';
import { DEFAULT_SETTINGS, HAND_SWAP_MAX_CARDS, type HandSwapInterval } from '../settings';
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

const withSwap = (everyRounds: HandSwapInterval = 1) => ({
  houseRules: { ...DEFAULT_SETTINGS.houseRules, handSwap: { enabled: true, everyRounds } },
});

/** Termina a rodada atual (todos jogam e o Czar escolhe) e começa a próxima. */
function nextRound(state: GameState): GameState {
  const judging = playAll(state);
  const czarId = currentRound(judging).czarId!;
  const revealed = currentRound(judging).submissions.reduce(
    (s) => act(s, { type: 'revealNext', playerId: czarId }),
    judging,
  );
  const over = act(revealed, { type: 'chooseWinner', playerId: czarId, answerIndex: 0 });
  return act(over, { type: 'startNextRound' });
}

const lastSwapOf = (state: GameState, playerId: string) =>
  state.players.find((p) => p.id === playerId)!.lastHandSwapRound;

describe('Trocar cartas', () => {
  const game = startedGame(4, withSwap());
  const player = currentRound(game).participants[0]!;
  /** Troca as `count` primeiras cartas da mão do jogador. */
  const swap = (state: GameState, count = HAND_SWAP_MAX_CARDS): GameAction => ({
    type: 'swapHand',
    playerId: player,
    cardIds: handOf(state, player)
      .slice(0, count)
      .map((c) => c.id),
  });

  it('vem desligada por padrão', () => {
    expect(DEFAULT_SETTINGS.houseRules.handSwap.enabled).toBe(false);
    const off = startedGame(4);
    expectError(off, swap(off), 'rule-disabled');
  });

  it('troca as cartas escolhidas por outras, de graça e sem perder carta do jogo', () => {
    const swapped = handOf(game, player).slice(0, 3);
    const state = act(game, swap(game));

    const hand = handOf(state, player);
    expect(hand).toHaveLength(10);
    expect(hand.some((card) => swapped.includes(card))).toBe(false);
    expect(state.white.discardPile).toEqual(expect.arrayContaining([...swapped]));
    expect(countCards(state)).toEqual(countCards(game));
    expect(state.players.find((p) => p.id === player)?.score).toBe(0);
    expect(lastSwapOf(state, player)).toBe(1);
  });

  it(`aceita de 1 a ${HAND_SWAP_MAX_CARDS} cartas por troca`, () => {
    expect(lastSwapOf(act(game, swap(game, 1)), player)).toBe(1);
    expectError(game, swap(game, HAND_SWAP_MAX_CARDS + 1), 'wrong-card-count');
    expectError(game, swap(game, 0), 'wrong-card-count');
  });

  it('vale durante a sua jogada', () => {
    expect(act(game, swap(game)).phase.kind).toBe('playing');
  });

  it('com intervalo de 1 rodada, troca uma vez por rodada, sem limite na partida', () => {
    let state = act(game, swap(game));
    expectError(state, swap(state), 'swap-on-cooldown');
    for (let i = 0; i < 4; i++) {
      state = nextRound(state);
      state = act(state, swap(state));
    }
    expect(lastSwapOf(state, player)).toBe(5);
  });

  it('com intervalo de 3 rodadas, espera duas rodadas inteiras', () => {
    const start = startedGame(4, withSwap(3));
    const round3 = nextRound(nextRound(act(start, swap(start))));
    expectError(round3, swap(round3), 'swap-on-cooldown');
    const round4 = nextRound(round3);
    expect(lastSwapOf(act(round4, swap(round4)), player)).toBe(4);
  });

  it('recusa cartas que não estão na mão ou repetidas', () => {
    const card = handOf(game, player)[0]!.id;
    const other = handOf(game, currentRound(game).participants[1]!)[0]!.id;
    expectError(
      game,
      { type: 'swapHand', playerId: player, cardIds: [card, card] },
      'duplicate-card',
    );
    expectError(game, { type: 'swapHand', playerId: player, cardIds: [other] }, 'card-not-in-hand');
  });

  it('o intervalo zera quando a partida volta ao lobby', () => {
    const lobby = act(act(game, swap(game)), { type: 'resetToLobby' });
    expect(lastSwapOf(lobby, player)).toBeNull();
  });
});
