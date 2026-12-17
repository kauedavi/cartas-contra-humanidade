import { drawAmountOf, type UnoCardKind } from '../cards';
import { findEffect } from '../effects';
import { MAX_DRAW_PENALTY } from '../packRules';
import type { PlayerId } from '../players';
import type { DrawFourChallenge, UnoDirection, UnoGameState } from '../state';
import { isChallengeableDraw } from './challenge';
import { isLegalDrawFourPlay } from './chain';
import type { PreparedPlay } from './prepare';
import { turnOrder } from './turn';

/** Com 2 jogadores, Inverter funciona como Pular (seção 2.1). */
const HEADS_UP_PLAYERS = 2;

type EffectKinds = readonly (UnoCardKind | null)[];

/** Quantas cartas os efeitos mandam comprar (+2, +4, +6 e +10 somados). */
export function totalDraw(kinds: EffectKinds): number {
  return kinds.reduce((sum, kind) => sum + drawAmountOf(kind), 0);
}

/** O sentido depois da jogada: cada Inverter vira o sentido (em par, ele não muda). */
export function directionAfter(direction: UnoDirection, kinds: EffectKinds): UnoDirection {
  const flips = kinds.filter((kind) => kind === 'reverse').length % 2 === 1;
  if (!flips) return direction;
  return direction === 1 ? -1 : 1;
}

/** Quantos jogadores a jogada pula: os Pular e, com 2 jogadores, também os Inverter. */
export function skippedBy(state: UnoGameState, kinds: EffectKinds): number {
  const isHeadsUp = turnOrder(state).length === HEADS_UP_PLAYERS;
  return kinds.filter((kind) => kind === 'skip' || (isHeadsUp && kind === 'reverse')).length;
}

/** O acúmulo depois da jogada e para onde ele vai. */
export interface PenaltyPlan {
  /** O acúmulo que segue (0 = nenhum). */
  readonly total: number;
  /** A escada: quanto vale a última carta de compra do acúmulo. */
  readonly floor: number;
  /** Refletor: o acúmulo (e a vez) volta direto para quem o mandou. */
  readonly toId?: PlayerId;
  /** +4 ou +10 que a vítima pode desafiar (RUC-5), ou `null`. */
  readonly challenge: DrawFourChallenge | null;
}

/**
 * O acúmulo depois da jogada (RUC-1 e a escada do Supernova). As respostas do Eclipse e do
 * Supernova mexem no acúmulo pendente: o Refletor o devolve, o Desvio o passa adiante, o Anular
 * o zera e o Dobro o dobra. As cartas de compra somam, até o teto de 40.
 */
export function penaltyPlan(state: UnoGameState, play: PreparedPlay): PenaltyPlan {
  const { turn } = play;
  const kept = { total: turn.drawPenalty, floor: turn.penaltyFloor, challenge: null };
  if (turn.drawPenalty > 0) {
    switch (play.effects[0]?.kind) {
      case 'reflect':
        return { ...kept, toId: turn.penaltyFrom ?? undefined };
      case 'deflect':
        return kept;
      case 'doubler':
        return { ...kept, total: Math.min(turn.drawPenalty * 2, MAX_DRAW_PENALTY) };
      case 'nullify':
        return { total: 0, floor: 0, challenge: null };
    }
  }
  const amounts = play.effects.map((e) => drawAmountOf(e.kind)).filter((amount) => amount > 0);
  return {
    total: Math.min(
      turn.drawPenalty + totalDraw(play.effects.map((e) => e.kind)),
      MAX_DRAW_PENALTY,
    ),
    floor: amounts.at(-1) ?? 0,
    challenge: challengeOf(state, play),
  };
}

/**
 * Desafio do +4 (RUC-5), que vale também para o +10. Durante o Apagão Solar ninguém sabia a cor,
 * então não há o que desafiar.
 */
function challengeOf(state: UnoGameState, play: PreparedPlay): DrawFourChallenge | null {
  if (!state.settings.houseRules.wildDrawFourChallenge) return null;
  if (findEffect(play.turn.effects, 'blackout')) return null;
  const amounts = play.cards.filter(isChallengeableDraw).map((card) => drawAmountOf(card.kind));
  if (amounts.length === 0) return null;
  return {
    playedBy: play.player.id,
    wasLegal: isLegalDrawFourPlay(play.player.hand, play.cards, play.turn.color),
    amount: Math.max(...amounts),
  };
}

/**
 * O acúmulo espera a vítima responder? Com Acumular (RUC-1); com o Eclipse e o Supernova, que
 * têm respostas (Refletor, Desvio, Anular, Dobro); e com um +4/+10 à espera de desafio.
 * Senão, a vítima compra na hora e perde a vez.
 */
export function penaltyWaits(state: UnoGameState, plan: PenaltyPlan): boolean {
  const { houseRules, packs } = state.settings;
  return houseRules.stacking || packs.eclipse || packs.supernova || plan.challenge !== null;
}
