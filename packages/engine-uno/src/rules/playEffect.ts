import { drawAmount, type UnoCard } from '../cards';
import type { ActionContext, UnoDirection, UnoGameState, UnoTurn } from '../state';
import { giveCards } from './deck';
import { advanceTurn, playerAfter, turnOrder } from './turn';

/** Com 2 jogadores, Inverter funciona como Pular (seção 2.1). */
const HEADS_UP_PLAYERS = 2;

/** Quantas cartas a jogada manda comprar (+2 e +4 somados). */
export function totalDraw(cards: readonly UnoCard[]): number {
  return cards.reduce((sum, card) => sum + drawAmount(card), 0);
}

/** O sentido depois da jogada: cada Inverter vira o sentido (em par, ele não muda). */
export function directionAfter(direction: UnoDirection, cards: readonly UnoCard[]): UnoDirection {
  const flips = cards.filter((card) => card.kind === 'reverse').length % 2 === 1;
  if (!flips) return direction;
  return direction === 1 ? -1 : 1;
}

/**
 * Efeito da jogada (RU-07). Numa jogada com várias cartas (Espelho e Sequência), cada carta
 * conta: cada Pular pula mais um jogador, cada Inverter vira o sentido e os +2/+4 somam as
 * compras, que vão para quem receberia a vez depois dos pulados.
 */
export function applyPlayEffect(
  state: UnoGameState,
  turn: UnoTurn,
  cards: readonly UnoCard[],
  ctx: ActionContext,
  wasLegalDrawFour: boolean,
): UnoGameState {
  const directed: UnoTurn = { ...turn, direction: directionAfter(turn.direction, cards) };
  const skipped = skippedBy(state, cards);
  const draw = totalDraw(cards);
  if (draw === 0) return advanceTurn(state, directed, ctx, skipSteps(state, skipped));

  const penalty: DrawPenalty = {
    total: turn.drawPenalty + draw,
    victimSteps: victimSteps(state, skipped),
    hasDrawFour: cards.some((card) => card.kind === 'wildDrawFour'),
    wasLegalDrawFour,
  };
  return applyDraw(state, directed, penalty, ctx);
}

/** Quantos jogadores a jogada pula: os Pular e, com 2 jogadores, também os Inverter. */
function skippedBy(state: UnoGameState, cards: readonly UnoCard[]): number {
  const isHeadsUp = turnOrder(state).length === HEADS_UP_PLAYERS;
  return cards.filter((card) => card.kind === 'skip' || (isHeadsUp && card.kind === 'reverse'))
    .length;
}

/**
 * Quantos lugares a vez anda quando `skipped` jogadores são pulados. Nunca dá a volta passando
 * por quem jogou: pular todos os outros devolve a vez a ele.
 */
function skipSteps(state: UnoGameState, skipped: number): number {
  return Math.min(skipped + 1, turnOrder(state).length);
}

/**
 * Quantos lugares adiante está quem recebe as compras: o primeiro depois dos pulados. Nunca é
 * quem jogou: se a jogada pulou todos os outros, as compras ficam com o último deles.
 */
function victimSteps(state: UnoGameState, skipped: number): number {
  return Math.max(1, Math.min(skipped + 1, turnOrder(state).length - 1));
}

/** As compras de uma jogada com +2/+4 e para quem elas vão. */
interface DrawPenalty {
  /** O acúmulo que já estava pendente mais as compras da jogada. */
  readonly total: number;
  /** Quantos lugares adiante está quem recebe as compras. */
  readonly victimSteps: number;
  readonly hasDrawFour: boolean;
  readonly wasLegalDrawFour: boolean;
}

/** +2 e +4: com o Desafio do +4 (RUC-5) o alvo pode desafiar; senão, o acúmulo segue. */
function applyDraw(
  state: UnoGameState,
  turn: UnoTurn,
  penalty: DrawPenalty,
  ctx: ActionContext,
): UnoGameState {
  if (!penalty.hasDrawFour || !state.settings.houseRules.wildDrawFourChallenge) {
    return applyDrawPenalty(state, turn, penalty, ctx);
  }
  // RUC-5: o alvo recebe o +4 pendente e decide entre pagar (ou responder) e desafiar.
  const pending: UnoTurn = { ...turn, drawPenalty: penalty.total };
  const next = advanceTurn(state, pending, ctx, penalty.victimSteps);
  if (next.phase.kind !== 'turn') return next;
  const challenge = { playedBy: turn.currentId, wasLegal: penalty.wasLegalDrawFour };
  return { ...next, phase: { ...next.phase, drawFourChallenge: challenge } };
}

/**
 * +2 e +4. Com acúmulo (RUC-1), o total passa para quem recebe as compras, que pode responder.
 * Sem acúmulo, ele compra na hora e perde a vez.
 */
function applyDrawPenalty(
  state: UnoGameState,
  turn: UnoTurn,
  penalty: DrawPenalty,
  ctx: ActionContext,
): UnoGameState {
  const { total, victimSteps: steps } = penalty;
  if (state.settings.houseRules.stacking) {
    return advanceTurn(state, { ...turn, drawPenalty: total }, ctx, steps);
  }
  const victimId = playerAfter(state, turn.currentId, turn.direction, steps);
  const drawn = giveCards(state, victimId, total, ctx.random);
  return advanceTurn(drawn.state, { ...turn, drawPenalty: 0 }, ctx, skipSteps(state, steps));
}
