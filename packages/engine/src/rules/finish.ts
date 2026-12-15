import { discardCards } from '@cah/game-kit';
import type { PlayerId } from '../players';
import type { ActionContext, GameState } from '../state';
import { refillHands } from './hands';

/** Dá o ponto ao vencedor, descarta as cartas da rodada e verifica o fim de jogo. */
export function finishRound(state: GameState, winnerId: PlayerId, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'judging') return state;

  const { round, order, votes } = phase;
  const players = state.players.map((p) => (p.id === winnerId ? { ...p, score: p.score + 1 } : p));
  const winner = players.find((p) => p.id === winnerId);
  const reachedGoal = winner !== undefined && winner.score >= state.settings.pointsToWin;

  const finished = refillHands(
    {
      ...state,
      players,
      lastRoundWinnerId: winnerId,
      black: discardCards(state.black, [round.blackCard]),
      white: discardCards(
        state.white,
        round.submissions.flatMap((s) => s.cards),
      ),
    },
    ctx.random,
  );

  return {
    ...finished,
    phase: { kind: reachedGoal ? 'gameOver' : 'roundOver', round, order, winnerId, votes },
  };
}
