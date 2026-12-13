import { fail, ok, type ActionResult } from '../result';
import type { ActionContext, GameState } from '../state';
import { chooseRandomWinner } from './judge';
import { autoPlayPending } from './play';
import { startJudging } from './round';
import { tallyVotes } from './vote';

/**
 * O anfitrião avisa que o prazo acabou. O motor confere o horário
 * (`ctx.now`) para não aceitar um aviso adiantado.
 */
export function timeout(state: GameState, ctx: ActionContext): ActionResult {
  const { phase } = state;
  if (phase.kind !== 'playing' && phase.kind !== 'judging') return fail('wrong-phase');
  if (phase.deadline === null) return fail('no-deadline');
  if (ctx.now < phase.deadline) return fail('deadline-not-reached');

  if (phase.kind === 'playing') {
    return ok(startJudging(autoPlayPending(state, ctx.random), ctx));
  }
  // Sem Czar, vale a votação até aqui (quem não votou fica de fora).
  if (phase.round.czarId === null) return ok(tallyVotes(state, ctx));
  return ok(chooseRandomWinner(state, ctx));
}
