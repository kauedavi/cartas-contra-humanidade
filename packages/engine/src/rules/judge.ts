import type { PlayerId } from '../players';
import { fail, ok, type ActionResult } from '../result';
import type { ActionContext, GameState } from '../state';
import { finishRound } from './finish';

/** O Czar revela a próxima resposta, uma de cada vez (RJ-05). */
export function revealNext(state: GameState, playerId: PlayerId): ActionResult {
  const { phase } = state;
  if (phase.kind !== 'judging') return fail('wrong-phase');
  if (phase.round.czarId !== playerId) return fail('not-czar');
  if (phase.revealedCount >= phase.order.length) return fail('nothing-to-reveal');

  return ok({ ...state, phase: { ...phase, revealedCount: phase.revealedCount + 1 } });
}

/** O Czar escolhe a resposta favorita, depois de revelar todas (RJ-06). */
export function chooseWinner(
  state: GameState,
  playerId: PlayerId,
  answerIndex: number,
  ctx: ActionContext,
): ActionResult {
  const { phase } = state;
  if (phase.kind !== 'judging') return fail('wrong-phase');
  if (phase.round.czarId !== playerId) return fail('not-czar');
  if (phase.revealedCount < phase.order.length) return fail('answers-not-revealed');

  const winnerId = Number.isInteger(answerIndex) ? phase.order[answerIndex] : undefined;
  if (winnerId === undefined) return fail('invalid-answer');

  return ok(finishRound(state, winnerId, ctx));
}

/** Prazo do Czar esgotado: revela tudo e escolhe uma resposta aleatória (RJ-04). */
export function chooseRandomWinner(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'judging') return state;

  const winnerId = phase.order[Math.floor(ctx.random() * phase.order.length)];
  if (winnerId === undefined) throw new Error('Julgamento sem respostas');
  return finishRound(state, winnerId, ctx);
}
