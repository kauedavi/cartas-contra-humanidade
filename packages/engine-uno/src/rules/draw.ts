import { findEffect } from '../effects';
import { canPlayCard } from '../playable';
import { playContextOf } from '../playContext';
import type { PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import type { ActionContext, UnoGameState, UnoTurn } from '../state';
import { drawUntilPlayable, giveCards, type Drawn } from './deck';
import { drawAndPass, passToNext } from './handoff';
import { closeLastCardWindow, requireTurn } from './turn';

/**
 * Compra na própria vez (RU-06), uma vez só.
 *
 * - Com acúmulo pendente (RUC-1): compra o total e perde a vez.
 * - Senão compra 1 (ou até poder jogar, com RUC-2). Se a última carta comprada serve,
 *   o jogador pode jogá-la ou passar; se não serve, a vez passa sozinha.
 * - Apagão Solar: compra 1 "às cegas" e sempre pode tentar jogá-la ou passar (passar sozinho
 *   contaria a todos que a carta não era da cor escondida).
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

  const drawn = drawOnTurn(state, turn, ctx);
  const last = drawn.cards.at(-1);
  const isBlind = findEffect(turn.effects, 'blackout') !== undefined;
  if (last && (isBlind || canPlayCard(last, playContextOf(state, turn, playerId)))) {
    return ok({ ...drawn.state, phase: { ...turn, drawnCardId: last.id } });
  }
  return ok(passToNext(drawn.state, turn, ctx));
}

/**
 * A compra normal da vez: 1 carta ou, com RUC-2, até sair uma que serve (com a Trava de Cor ou a
 * Gravidade, uma que serve apesar delas). No Apagão Solar, sempre 1: comprar até servir
 * revelaria a cor escondida.
 */
export function drawOnTurn(state: UnoGameState, turn: UnoTurn, ctx: ActionContext): Drawn {
  const isBlind = findEffect(turn.effects, 'blackout') !== undefined;
  if (isBlind || !state.settings.houseRules.drawUntilPlayable) {
    return giveCards(state, turn.currentId, 1, ctx.random);
  }
  return drawUntilPlayable(
    state,
    turn.currentId,
    playContextOf(state, turn, turn.currentId),
    ctx.random,
  );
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
  return ok(passToNext(state, closeLastCardWindow(turn), ctx));
}
