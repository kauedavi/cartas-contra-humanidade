import { findPlayer } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import type { ActionContext, UnoGameState } from '../state';
import { drawUntilPlayable, giveCards } from './deck';
import { advanceTurn, closeLastCardWindow, drawAndPass } from './turn';

/**
 * O anfitrião avisa que o prazo da vez acabou (RU-09). O motor confere o horário
 * (`ctx.now`) para não aceitar um aviso adiantado.
 *
 * - Com acúmulo pendente: compra o total e passa.
 * - Jogador conectado que ainda não comprou: compra como numa compra normal (1 carta, ou
 *   até sair uma que serve, com RUC-2), guarda a carta e passa. Se já comprou, só passa.
 * - Jogador que caiu na própria vez (RU-22): a vez é pulada sem comprar.
 */
export function timeout(state: UnoGameState, ctx: ActionContext): UnoActionResult {
  const { phase } = state;
  if (phase.kind !== 'turn') return fail('wrong-phase');
  if (phase.deadline === null) return fail('no-deadline');
  if (ctx.now < phase.deadline) return fail('deadline-not-reached');

  const turn = closeLastCardWindow(phase);
  if (turn.drawPenalty > 0) return ok(drawAndPass(state, turn, turn.drawPenalty, ctx));

  const isConnected = findPlayer(state.players, turn.currentId)?.connected === true;
  if (!isConnected || turn.drawnCardId !== null) return ok(advanceTurn(state, turn, ctx));

  const drawn = state.settings.houseRules.drawUntilPlayable
    ? drawUntilPlayable(state, turn.currentId, turn.color, ctx.random)
    : giveCards(state, turn.currentId, 1, ctx.random);
  return ok(advanceTurn(drawn.state, turn, ctx));
}
