import { discardCards } from '@cah/game-kit';
import { drawAmount, isWild, type UnoCard, type UnoCardId, type UnoColor } from '../cards';
import { isPlayable } from '../playable';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult, type UnoError } from '../result';
import { topCard, type ActionContext, type UnoGameState, type UnoTurn } from '../state';
import { isLegalDrawFour } from './challenge';
import { giveCards } from './deck';
import { finishHand } from './hand';
import { turnForPlay } from './jumpIn';
import { applyHandExchange, resolveSwapTarget } from './sevenZero';
import { advanceTurn, closeLastCardWindow, playerAfter, turnOrder } from './turn';

/** Com 2 jogadores, Inverter funciona como Pular (seção 2.1). */
const HEADS_UP_PLAYERS = 2;

/** O que vem junto com a carta: a cor do coringa (RU-05) e o alvo do 7 (RUC-4). */
export interface PlayChoices {
  readonly color?: UnoColor;
  readonly targetId?: PlayerId;
}

/**
 * Descarta uma carta da mão (RU-04, RU-05) e aplica o efeito dela (RU-07). Com o Corte
 * (RUC-3), quem tem uma carta idêntica à do topo pode jogar fora da vez.
 */
export function playCard(
  state: UnoGameState,
  playerId: PlayerId,
  cardId: UnoCardId,
  choices: PlayChoices,
  ctx: ActionContext,
): UnoActionResult {
  const { phase } = state;
  if (phase.kind !== 'turn') return fail('wrong-phase');
  const player = findPlayer(state.players, playerId);
  const card = player?.hand.find((c) => c.id === cardId);
  const turn = turnForPlay(state, phase, playerId, card);
  if (typeof turn === 'string') return fail(turn);
  if (!player || !card) return fail('card-not-in-hand');
  if (turn.drawnCardId !== null && turn.drawnCardId !== cardId) return fail('only-drawn-card');

  const resolved = resolveColor(card, choices.color);
  if ('error' in resolved) return fail(resolved.error);
  const swap = resolveSwapTarget(state, card, playerId, choices.targetId);
  if ('error' in swap) return fail(swap.error);
  const { stacking } = state.settings.houseRules;
  if (!isPlayable(card, topCard(state), turn.color, turn.drawPenalty, stacking)) {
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
    drawFourChallenge: null,
    // Ficou com 1 carta sem ter avisado: os outros podem apertar "Pegou!" (RU-08).
    lastCardRisk: hand.length === 1 && !player.calledLastCard ? playerId : null,
  };

  if (hand.length === 0) return ok(finishHand(discarded, played, card, ctx));
  const exchanged = applyHandExchange(discarded, card, playerId, swap.targetId, turn.direction);
  // Depois de uma troca de mãos ninguém pode ser pego: as cartas não foram escolha dele.
  const afterExchange = exchanged === discarded ? played : { ...played, lastCardRisk: null };
  return ok(
    applyCardEffect(exchanged, afterExchange, card, ctx, isLegalDrawFour(hand, turn.color)),
  );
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
  wasLegalDrawFour: boolean,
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
      return applyDrawPenalty(state, turn, turn.drawPenalty + drawAmount(card), ctx);
    case 'wildDrawFour': {
      const total = turn.drawPenalty + drawAmount(card);
      if (!state.settings.houseRules.wildDrawFourChallenge) {
        return applyDrawPenalty(state, turn, total, ctx);
      }
      // RUC-5: o alvo recebe o +4 pendente e decide entre pagar (ou responder) e desafiar.
      const next = advanceTurn(state, { ...turn, drawPenalty: total }, ctx);
      if (next.phase.kind !== 'turn') return next;
      const challenge = { playedBy: turn.currentId, wasLegal: wasLegalDrawFour };
      return { ...next, phase: { ...next.phase, drawFourChallenge: challenge } };
    }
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
