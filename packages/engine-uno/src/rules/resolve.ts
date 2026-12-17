import { discardCards } from '@cah/game-kit';
import { withEffect } from '../effects';
import { findPlayer, updatePlayer } from '../players';
import { BLACKOUT_MISS_PENALTY } from '../packRules';
import type { ActionContext, LastPlay, UnoGameState, UnoTurn } from '../state';
import { echoableKind } from './echo';
import { finishHand } from './hand';
import { TO_NEXT, handOff } from './handoff';
import {
  advanceConstellation,
  applyCardEffect,
  applyExchange,
  applyFinalDraws,
  passComet,
  satelliteToll,
} from './packEffects';
import { directionAfter, penaltyPlan, penaltyWaits, skippedBy } from './playEffect';
import type { BlackoutMiss, PreparedPlay } from './prepare';
import { blockedByShield, commit, drawFor, resolutionOf, type Resolution } from './resolution';
import { canTakeTurn, closeLastCardWindow, playerAfter, withoutPenalty } from './turn';

/**
 * Põe a jogada na mesa (RU-07 e seção 2.7): descarta, confere a Constelação, aplica os efeitos
 * na ordem das cartas e passa a vez. Se a mão de quem jogou acabou, só os efeitos de compra
 * acontecem (RU-11) e a mão termina.
 */
export function resolvePlay(
  state: UnoGameState,
  play: PreparedPlay,
  ctx: ActionContext,
): UnoGameState {
  const discarded = resolutionOf(discard(state, play), playedTurn(play));
  const checked = advanceConstellation(discarded, play, ctx);
  const hand = findPlayer(checked.state.players, play.player.id)?.hand ?? [];
  if (hand.length === 0) return finishPlay(checked, play, ctx);

  const directed: Resolution = {
    ...checked,
    turn: {
      ...checked.turn,
      direction: directionAfter(
        checked.turn.direction,
        play.effects.map((e) => e.kind),
      ),
    },
  };
  const effected = play.effects.reduce(
    (res, effect) => applyCardEffect(res, effect, play, ctx),
    passComet(applyExchange(directed, play), play),
  );
  return commit(settlePlayer(routePlay(satelliteToll(effected, play, ctx), play, ctx), play));
}

/** As cartas saem da mão e vão para o descarte (os números da Erupção Solar por baixo). */
function discard(state: UnoGameState, play: PreparedPlay): UnoGameState {
  const cards = [...play.extras, ...play.cards];
  const ids = new Set(cards.map((card) => card.id));
  return {
    ...state,
    pile: discardCards(state.pile, cards),
    players: updatePlayer(state.players, play.player.id, (p) => ({
      ...p,
      hand: p.hand.filter((card) => !ids.has(card.id)),
    })),
  };
}

/** A vez com a jogada registrada: a jogada válida também acende de novo o selo do Apagão. */
function playedTurn(play: PreparedPlay): UnoTurn {
  const lastPlay: LastPlay = {
    playedBy: play.player.id,
    cards: [...play.extras, ...play.cards],
    ...(play.targetId === null ? {} : { targetId: play.targetId }),
  };
  return {
    ...closeLastCardWindow(play.turn),
    color: play.color,
    drawnCardId: null,
    drawFourChallenge: null,
    miss: null,
    topEffect: echoableKind(play.effects.at(-1)?.kind ?? null),
    effects: play.turn.effects.filter((effect) => effect.kind !== 'blackout'),
    lastPlay,
  };
}

/** O acúmulo segue (ou a vez passa pulando quem a jogada pula). */
function routePlay(res: Resolution, play: PreparedPlay, ctx: ActionContext): Resolution {
  const plan = penaltyPlan(res.state, play);
  const turn: UnoTurn =
    plan.total > 0
      ? {
          ...res.turn,
          drawPenalty: plan.total,
          penaltyFloor: plan.floor,
          penaltyFrom: play.player.id,
        }
      : withoutPenalty(res.turn);
  const delivery = {
    skipped: skippedBy(
      res.state,
      play.effects.map((e) => e.kind),
    ),
    waits: penaltyWaits(res.state, plan),
    toId: plan.toId,
  };
  const handed = handOff({ ...res, turn }, delivery, ctx);
  const lock = play.effects.find((effect) => effect.kind === 'colorLock');
  const locked: UnoTurn = lock
    ? {
        ...handed.turn,
        effects: withEffect(handed.turn.effects, {
          kind: 'colorLock',
          playerId: handed.turn.currentId,
          color: lock.color,
        }),
      }
    : handed.turn;
  // RUC-5: a vítima que recebeu o +4/+10 pendente pode desafiar.
  const challenge = locked.drawPenalty > 0 ? plan.challenge : null;
  return { ...handed, turn: { ...locked, drawFourChallenge: challenge } };
}

/**
 * Depois da jogada: o "SUN!" avisado antes só fica se sobrou 1 carta (ou nenhuma); quem ficou com
 * 1 carta sem avisar pode ser pego (RU-08), a não ser que as mãos tenham mudado de dono.
 */
function settlePlayer(res: Resolution, play: PreparedPlay): Resolution {
  const playerId = play.player.id;
  const player = findPlayer(res.state.players, playerId);
  if (!player) return res;
  const hasCalled = player.calledLastCard && player.hand.length <= 1;
  const isAtRisk = player.hand.length === 1 && !hasCalled && !res.handsMixed;
  const lastPlay = res.turn.lastPlay;
  return {
    ...res,
    state: {
      ...res.state,
      players: updatePlayer(res.state.players, playerId, (p) => ({
        ...p,
        calledLastCard: hasCalled,
      })),
    },
    turn: {
      ...res.turn,
      lastCardRisk: isAtRisk ? playerId : null,
      lastPlay: lastPlay && res.notes.length > 0 ? { ...lastPlay, notes: res.notes } : lastPlay,
    },
  };
}

/**
 * A carta era a última da mão (RU-11): o acúmulo vai para quem o receberia (o Escudo ainda
 * protege), a Chuva e o Imposto acontecem, e a mão termina. Alvos e efeitos de mesa não valem.
 */
function finishPlay(res: Resolution, play: PreparedPlay, ctx: ActionContext): UnoGameState {
  const plan = penaltyPlan(res.state, play);
  const winnerId = play.player.id;
  const victimId =
    plan.toId !== undefined && canTakeTurn(res.state, plan.toId)
      ? plan.toId
      : playerAfter(res.state, winnerId, play.turn.direction);
  const charged =
    plan.total > 0
      ? (blockedByShield(res, victimId) ?? drawFor(res, victimId, plan.total, ctx))
      : res;
  const drawn = applyFinalDraws(charged, play, ctx);
  return finishHand(drawn.state, drawn.turn);
}

/**
 * Apagão Solar: a carta não combinava com a cor escondida. Ela volta para a mão, quem tentou
 * compra 2 e passa a vez, e a mesa vê a tentativa. O apagão continua.
 */
export function missBlackout(
  state: UnoGameState,
  miss: BlackoutMiss,
  ctx: ActionContext,
): UnoGameState {
  const turn: UnoTurn = { ...closeLastCardWindow(miss.turn), drawnCardId: null };
  const drawn = drawFor(resolutionOf(state, turn), miss.playerId, BLACKOUT_MISS_PENALTY, ctx);
  const passed = handOff(drawn, TO_NEXT, ctx);
  return commit({
    ...passed,
    turn: { ...passed.turn, miss: { playerId: miss.playerId, card: miss.card } },
  });
}
