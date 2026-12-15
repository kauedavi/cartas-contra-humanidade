import { isPlayable } from '../playable';
import type { PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { topCard, type ActionContext, type UnoGameState } from '../state';
import { drawUntilPlayable, giveCards } from './deck';
import { advanceTurn, closeLastCardWindow, drawAndPass, requireTurn } from './turn';

/**
 * Compra na própria vez (RU-06), uma vez só.
 *
 * - Com acúmulo pendente (RUC-1): compra o total e perde a vez.
 * - Senão compra 1 (ou até poder jogar, com RUC-2). Se a última carta comprada serve,
 *   o jogador pode jogá-la ou passar; se não serve, a vez passa sozinha.
 */
export function drawCard(
  state: UnoGameState,
  playerId: PlayerId,
  ctx: ActionContext,
): UnoActionResult {
  const found = requireTurn(state, playerId);
  if (typeof found === 'string') return fail(found);
  if (found.drawnCardId !== null) return fail('already-drew');

  const turn = closeLastCardWindow(found);
  if (turn.drawPenalty > 0) return ok(drawAndPass(state, turn, turn.drawPenalty, ctx));

  const drawn = state.settings.houseRules.drawUntilPlayable
    ? drawUntilPlayable(state, playerId, turn.color, ctx.random)
    : giveCards(state, playerId, 1, ctx.random);
  const last = drawn.cards.at(-1);

  if (last && isPlayable(last, topCard(state), turn.color)) {
    return ok({ ...drawn.state, phase: { ...turn, drawnCardId: last.id } });
  }
  return ok(advanceTurn(drawn.state, turn, ctx));
}

/** Guarda a carta comprada e passa a vez (RU-06). */
export function passTurn(
  state: UnoGameState,
  playerId: PlayerId,
  ctx: ActionContext,
): UnoActionResult {
  const turn = requireTurn(state, playerId);
  if (typeof turn === 'string') return fail(turn);
  if (turn.drawnCardId === null) return fail('must-draw-first');
  return ok(advanceTurn(state, closeLastCardWindow(turn), ctx));
}
