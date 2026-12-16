import { discardCards } from '@cah/game-kit';
import { isWild, type UnoCard, type UnoCardId, type UnoColor } from '../cards';
import { isPlayable, stackRuleOf } from '../playable';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult, type UnoError } from '../result';
import { topCard, type ActionContext, type UnoGameState, type UnoTurn } from '../state';
import { isLegalDrawFourPlay, resolvePlayedCards } from './chain';
import { finishHand } from './hand';
import { turnForPlay } from './jumpIn';
import { applyPlayEffect, directionAfter, totalDraw } from './playEffect';
import { applyHandExchange, exchangeCardOf, resolveSwapTarget } from './sevenZero';
import { closeLastCardWindow } from './turn';

/**
 * O que vem junto com a carta: a cor do coringa (RU-05), o alvo do 7 (RUC-4) e as cartas
 * que seguem na mesma jogada (Espelho e Sequência, RUC-6 e RUC-7).
 */
export interface PlayChoices {
  readonly color?: UnoColor;
  readonly targetId?: PlayerId;
  readonly chainIds?: readonly UnoCardId[];
}

/**
 * Descarta uma carta da mão (RU-04, RU-05) e aplica o efeito dela (RU-07). Com o Corte
 * (RUC-3), quem tem uma carta idêntica à do topo pode jogar fora da vez. Com o Espelho e a
 * Sequência, outras cartas vão junto e os efeitos se somam.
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
  const chainIds = choices.chainIds ?? [];
  // Depois de comprar, só a carta comprada pode ir para a mesa, e sozinha.
  if (turn.drawnCardId !== null && (turn.drawnCardId !== cardId || chainIds.length > 0)) {
    return fail('only-drawn-card');
  }

  const { houseRules } = state.settings;
  const cards = resolvePlayedCards(houseRules, player.hand, card, chainIds);
  if (typeof cards === 'string') return fail(cards);
  const last = cards.at(-1) ?? card;
  const resolved = resolveColor(last, choices.color);
  if ('error' in resolved) return fail(resolved.error);
  const exchange = exchangeCardOf(houseRules, cards);
  const swap = resolveSwapTarget(state, exchange, playerId, choices.targetId);
  if ('error' in swap) return fail(swap.error);
  if (!isPlayable(card, topCard(state), turn.color, turn.drawPenalty, stackRuleOf(houseRules))) {
    return fail(turn.drawPenalty > 0 ? 'penalty-pending' : 'card-not-playable');
  }

  const playedIds = new Set(cards.map((c) => c.id));
  const hand = player.hand.filter((c) => !playedIds.has(c.id));
  const discarded: UnoGameState = {
    ...state,
    pile: discardCards(state.pile, cards),
    // O "SUN!" gritado antes da jogada só vale se ela deixou 1 carta (ou nenhuma).
    players: updatePlayer(state.players, playerId, (p) => ({
      ...p,
      hand,
      calledLastCard: p.calledLastCard && hand.length <= 1,
    })),
  };
  const played: UnoTurn = {
    ...closeLastCardWindow(turn),
    color: resolved.color,
    drawnCardId: null,
    drawFourChallenge: null,
    // Ficou com 1 carta sem ter avisado: os outros podem apertar "Pegou!" (RU-08).
    lastCardRisk: hand.length === 1 && !player.calledLastCard ? playerId : null,
    lastPlay: { playedBy: playerId, cards },
  };

  if (hand.length === 0) return ok(finishHand(discarded, played, totalDraw(cards), ctx));
  const direction = directionAfter(turn.direction, cards);
  const exchanged = applyHandExchange(discarded, exchange, playerId, swap.targetId, direction);
  // Depois de uma troca de mãos ninguém pode ser pego: as cartas não foram escolha dele.
  const afterExchange = exchanged === discarded ? played : { ...played, lastCardRisk: null };
  const isLegal = isLegalDrawFourPlay(player.hand, cards, turn.color);
  return ok(applyPlayEffect(exchanged, afterExchange, cards, ctx, isLegal));
}

/** Coringa exige a cor escolhida; as outras cartas ficam com a própria cor. */
function resolveColor(
  card: UnoCard,
  chosen: UnoColor | undefined,
): { readonly color: UnoColor } | { readonly error: UnoError } {
  if (isWild(card)) return chosen === undefined ? { error: 'color-required' } : { color: chosen };
  return chosen === undefined ? { color: card.color } : { error: 'color-not-allowed' };
}
