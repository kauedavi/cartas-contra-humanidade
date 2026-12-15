import { DRAW_FOUR_AMOUNT, isWild, type UnoCard, type UnoColor } from '../cards';
import { findPlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { CHALLENGE_FAIL_PENALTY, deadlineFrom } from '../settings';
import type { ActionContext, UnoGameState } from '../state';
import { giveCards } from './deck';
import { closeLastCardWindow, drawAndPass, requireTurn } from './turn';

/**
 * RUC-5: o +4 é legal se, ao jogá-lo, quem jogou não tinha nenhuma carta da cor que valia
 * (coringas não contam).
 */
export function isLegalDrawFour(handAfter: readonly UnoCard[], color: UnoColor): boolean {
  return !handAfter.some((card) => !isWild(card) && card.color === color);
}

/**
 * O alvo do +4 desafia (RUC-5). Desafiar encerra o acúmulo:
 *
 * - +4 ilegal: quem jogou compra 4, o resto do acúmulo é perdoado e o desafiante joga normalmente;
 * - +4 legal: o desafiante compra o acúmulo mais 2 e perde a vez.
 */
export function challengeDrawFour(
  state: UnoGameState,
  playerId: PlayerId,
  ctx: ActionContext,
): UnoActionResult {
  const found = requireTurn(state, playerId);
  if (typeof found === 'string') return fail(found);
  const challenge = found.drawFourChallenge;
  if (challenge === null) return fail('nothing-to-challenge');

  const turn = { ...closeLastCardWindow(found), drawFourChallenge: null };
  if (challenge.wasLegal) {
    return ok(drawAndPass(state, turn, turn.drawPenalty + CHALLENGE_FAIL_PENALTY, ctx));
  }

  // Quem jogou pode ter saído da sala: aí só o acúmulo é perdoado.
  const charged = findPlayer(state.players, challenge.playedBy)
    ? giveCards(state, challenge.playedBy, DRAW_FOUR_AMOUNT, ctx.random).state
    : state;
  return ok({
    ...charged,
    phase: {
      ...turn,
      drawPenalty: 0,
      deadline: deadlineFrom(ctx.now, state.settings.turnSeconds),
    },
  });
}
