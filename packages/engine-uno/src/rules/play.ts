import { discardCards } from '@cah/game-kit';
import { drawAmount, isWild, type UnoCard, type UnoCardId, type UnoColor } from '../cards';
import { isPlayable } from '../playable';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult, type UnoError } from '../result';
import { topCard, type ActionContext, type UnoGameState, type UnoTurn } from '../state';
import { giveCards } from './deck';
import { finishHand } from './hand';
import { advanceTurn, closeLastCardWindow, playerAfter, requireTurn, turnOrder } from './turn';

/** Com 2 jogadores, Inverter funciona como Pular (seção 2.1). */
const HEADS_UP_PLAYERS = 2;

/** Descarta uma carta da mão (RU-04, RU-05) e aplica o efeito dela (RU-07). */
export function playCard(
  state: UnoGameState,
  playerId: PlayerId,
  cardId: UnoCardId,
  chosenColor: UnoColor | undefined,
  ctx: ActionContext,
): UnoActionResult {
  const turn = requireTurn(state, playerId);
  if (typeof turn === 'string') return fail(turn);

  const player = findPlayer(state.players, playerId);
  const card = player?.hand.find((c) => c.id === cardId);
  if (!player || !card) return fail('card-not-in-hand');
  if (turn.drawnCardId !== null && turn.drawnCardId !== cardId) return fail('only-drawn-card');

  const resolved = resolveColor(card, chosenColor);
  if ('error' in resolved) return fail(resolved.error);
  if (!isPlayable(card, topCard(state), turn.color, turn.drawPenalty)) {
    return fail(turn.drawPenalty > 0 ? 'penalty-pending' : 'card-not-playable');
  }

  const hand = player.hand.filter((c) => c.id !== cardId);
  const discarded: UnoGameState = {
    ...state,
    pile: discardCards(state.pile, [card]),
    players: updatePlayer(state.players, playerId, (p) => ({ ...p, hand })),
  };
  const played: UnoTurn = {
    ...closeLastCardWindow(turn),
    color: resolved.color,
    drawnCardId: null,
    // Ficou com 1 carta sem ter avisado: os outros podem apertar "Pegou!" (RU-08).
    lastCardRisk: hand.length === 1 && !player.calledLastCard ? playerId : null,
  };

  if (hand.length === 0) return ok(finishHand(discarded, played, card, ctx));
  return ok(applyCardEffect(discarded, played, card, ctx));
}

/** Coringa exige a cor escolhida; as outras cartas ficam com a própria cor. */
function resolveColor(
  card: UnoCard,
  chosen: UnoColor | undefined,
): { readonly color: UnoColor } | { readonly error: UnoError } {
  if (isWild(card)) return chosen === undefined ? { error: 'color-required' } : { color: chosen };
  return chosen === undefined ? { color: card.color } : { error: 'color-not-allowed' };
}

function applyCardEffect(
  state: UnoGameState,
  turn: UnoTurn,
  card: UnoCard,
  ctx: ActionContext,
): UnoGameState {
  switch (card.kind) {
    case 'number':
    case 'wild':
      return advanceTurn(state, turn, ctx);
    case 'skip':
      return advanceTurn(state, turn, ctx, 2);
    case 'reverse': {
      const reversed: UnoTurn = { ...turn, direction: turn.direction === 1 ? -1 : 1 };
      const actsAsSkip = turnOrder(state).length === HEADS_UP_PLAYERS;
      return advanceTurn(state, reversed, ctx, actsAsSkip ? 2 : 1);
    }
    case 'drawTwo':
    case 'wildDrawFour':
      return applyDrawPenalty(state, turn, turn.drawPenalty + drawAmount(card), ctx);
  }
}

/**
 * +2 e +4. Com acúmulo (RUC-1), o total passa para o próximo, que pode responder.
 * Sem acúmulo, o próximo compra na hora e perde a vez.
 */
function applyDrawPenalty(
  state: UnoGameState,
  turn: UnoTurn,
  total: number,
  ctx: ActionContext,
): UnoGameState {
  if (state.settings.houseRules.stacking) {
    return advanceTurn(state, { ...turn, drawPenalty: total }, ctx);
  }
  const victimId = playerAfter(state, turn.currentId, turn.direction);
  const drawn = giveCards(state, victimId, total, ctx.random);
  return advanceTurn(drawn.state, { ...turn, drawPenalty: 0 }, ctx, 2);
}
