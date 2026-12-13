import { findPlayer, type PlayerId } from '../players';
import { fail, ok, type ActionResult } from '../result';
import type { ActionContext, GameState, Phase } from '../state';
import { finishRound } from './finish';

type JudgingPhase = Extract<Phase, { kind: 'judging' }>;

/**
 * "Deus Está Morto" (RC-03): sem Czar, cada participante vota numa resposta
 * que não seja a dele. Quando todos votam, a mais votada ganha o ponto.
 */
export function vote(
  state: GameState,
  playerId: PlayerId,
  answerIndex: number,
  ctx: ActionContext,
): ActionResult {
  const { phase } = state;
  if (phase.kind !== 'judging') return fail('wrong-phase');
  if (phase.round.czarId !== null || !phase.round.participants.includes(playerId)) {
    return fail('not-a-voter');
  }
  if (phase.votes.some((v) => v.voterId === playerId)) return fail('already-voted');

  const authorId = Number.isInteger(answerIndex) ? phase.order[answerIndex] : undefined;
  if (authorId === undefined) return fail('invalid-answer');
  if (authorId === playerId) return fail('own-answer');

  const voted: GameState = {
    ...state,
    phase: { ...phase, votes: [...phase.votes, { voterId: playerId, authorId }] },
  };
  return ok(closeVotingIfDone(voted, ctx));
}

/**
 * Encerra a votação quando não falta ninguém: quem caiu não conta, e quem só
 * teria a própria resposta para escolher também não.
 */
export function closeVotingIfDone(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'judging' || phase.round.czarId !== null) return state;
  return pendingVoters(state, phase).length === 0 ? tallyVotes(state, ctx) : state;
}

/** Conta os votos e dá o ponto à resposta mais votada. Empate (ou ninguém votou) vai para sorteio. */
export function tallyVotes(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'judging') return state;

  const count = (authorId: PlayerId) => phase.votes.filter((v) => v.authorId === authorId).length;
  const most = Math.max(0, ...phase.order.map(count));
  const tied = phase.order.filter((authorId) => count(authorId) === most);
  const winnerId = tied[Math.floor(ctx.random() * tied.length)];
  if (winnerId === undefined) throw new Error('Votação sem respostas');
  return finishRound(state, winnerId, ctx);
}

function pendingVoters(state: GameState, phase: JudgingPhase): readonly PlayerId[] {
  const voted = new Set(phase.votes.map((v) => v.voterId));
  return phase.round.participants.filter(
    (id) =>
      !voted.has(id) &&
      findPlayer(state.players, id)?.connected === true &&
      phase.order.some((authorId) => authorId !== id),
  );
}
