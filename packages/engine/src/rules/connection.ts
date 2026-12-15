import { discardCards } from '@cah/game-kit';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type ActionResult } from '../result';
import type { ActionContext, GameState } from '../state';
import { advanceIfEveryoneSubmitted, beginRound, restartRound } from './round';
import { closeVotingIfDone } from './vote';

/**
 * Queda ou volta de conexão (RF-06). Mão e pontos são preservados.
 * Se quem caiu era o Czar, a rodada é passada ao próximo.
 */
export function setConnected(
  state: GameState,
  playerId: PlayerId,
  connected: boolean,
  ctx: ActionContext,
): ActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  if (player.connected === connected) return ok(state);

  const updated = {
    ...state,
    players: updatePlayer(state.players, playerId, (p) => ({ ...p, connected })),
  };

  if (connected) {
    return ok(updated.phase.kind === 'waitingForPlayers' ? beginRound(updated, ctx) : updated);
  }
  return ok(handleDeparture(updated, playerId, ctx));
}

/** Saída definitiva: as cartas do jogador vão para o descarte. */
export function removePlayer(
  state: GameState,
  playerId: PlayerId,
  ctx: ActionContext,
): ActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');

  const withoutAnswer = withdrawFromRound(state, playerId);
  const departed = handleDeparture(
    {
      ...withoutAnswer,
      players: updatePlayer(withoutAnswer.players, playerId, (p) => ({ ...p, connected: false })),
    },
    playerId,
    ctx,
  );

  return ok({
    ...departed,
    players: departed.players.filter((p) => p.id !== playerId),
    white: discardCards(departed.white, findPlayer(departed.players, playerId)?.hand ?? []),
  });
}

/** Ajusta a rodada quando um jogador deixa de estar disponível. */
function handleDeparture(state: GameState, playerId: PlayerId, ctx: ActionContext): GameState {
  const { phase } = state;
  const roundInProgress = phase.kind === 'playing' || phase.kind === 'judging';

  if (roundInProgress && phase.round.czarId === playerId) return restartRound(state, ctx);
  if (phase.kind === 'playing') return advanceIfEveryoneSubmitted(state, ctx);
  if (phase.kind === 'judging' && phase.order.length === 0) return restartRound(state, ctx);
  if (phase.kind === 'judging') return closeVotingIfDone(state, ctx);
  return state;
}

/** Retira a resposta do jogador da rodada atual (descartando as cartas). */
function withdrawFromRound(state: GameState, playerId: PlayerId): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing' && phase.kind !== 'judging') return state;

  const submission = phase.round.submissions.find((s) => s.playerId === playerId);
  const round = {
    ...phase.round,
    participants: phase.round.participants.filter((id) => id !== playerId),
    submissions: phase.round.submissions.filter((s) => s.playerId !== playerId),
  };
  const white = submission ? discardCards(state.white, submission.cards) : state.white;

  if (phase.kind === 'playing') return { ...state, white, phase: { ...phase, round } };

  const removedIndex = phase.order.indexOf(playerId);
  const wasRevealed = removedIndex !== -1 && removedIndex < phase.revealedCount;
  return {
    ...state,
    white,
    phase: {
      ...phase,
      round,
      order: phase.order.filter((id) => id !== playerId),
      revealedCount: phase.revealedCount - (wasRevealed ? 1 : 0),
      // Quem sai leva o voto que deu; votos na resposta dele não valem mais.
      votes: phase.votes.filter((v) => v.voterId !== playerId && v.authorId !== playerId),
    },
  };
}
