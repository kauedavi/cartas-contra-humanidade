import { isWild, type UnoCardKind } from '../cards';
import { findEffect, withEffect } from '../effects';
import { CONSTELLATION_DRAW, CONSTELLATION_GOAL } from '../packRules';
import { isInHand, type PlayerId } from '../players';
import type { ActionContext } from '../state';
import type { PlayedEffect, PreparedPlay } from './prepare';
import { addNotes, blockedByShield, drawFor, updateEffects, type Resolution } from './resolution';
import { applyHandExchange } from './sevenZero';
import { TABLE_HANDLERS } from './tableEffects';
import { TARGET_HANDLERS } from './targetEffects';
import { playerAfter } from './turn';

const hasHandler = <T extends object>(
  handlers: T,
  kind: UnoCardKind | null,
): kind is keyof T & UnoCardKind => kind !== null && kind in handlers;

/** O efeito de uma carta de pacote (as do baralho base agem no acúmulo e na passagem da vez). */
export function applyCardEffect(
  res: Resolution,
  effect: PlayedEffect,
  play: PreparedPlay,
  ctx: ActionContext,
): Resolution {
  const echoed =
    effect.card.kind === 'echo' ? addNotes(res, { kind: 'echoed', cardKind: effect.kind }) : res;
  const { kind } = effect;
  if (hasHandler(TABLE_HANDLERS, kind)) return TABLE_HANDLERS[kind](echoed, effect, play, ctx);
  if (!hasHandler(TARGET_HANDLERS, kind) || play.targetId === null) return echoed;
  return TARGET_HANDLERS[kind](echoed, play, play.targetId, ctx);
}

/**
 * Troca de mãos da jogada (Troca de Deck, 7 e 0 com RUC-4). O Escudo Orbital do alvo bloqueia a
 * troca do 7 e a Troca de Deck; a passagem do 0 é de todos e não se bloqueia.
 */
export function applyExchange(res: Resolution, play: PreparedPlay): Resolution {
  const { exchange, targetId } = play;
  if (exchange === null) return res;
  if (targetId !== null) {
    const blocked = blockedByShield(res, targetId);
    if (blocked) return blocked;
  }
  const playerId = play.player.id;
  const state = applyHandExchange(res.state, exchange, playerId, targetId, res.turn.direction);
  return state === res.state ? res : { ...res, state, handsMixed: true };
}

/** Carta de ação: qualquer carta que não é número (Satélite e Cometa). */
const actionCount = (play: PreparedPlay) =>
  play.cards.filter((card) => card.kind !== 'number').length;

/**
 * Cometa: quem o segura e joga uma carta de ação passa o Cometa para o próximo jogador. Um Escudo
 * Orbital no caminho desfaz o Cometa.
 */
export function passComet(res: Resolution, play: PreparedPlay): Resolution {
  const playerId = play.player.id;
  const comet = findEffect(res.turn.effects, 'comet', playerId);
  if (!comet || actionCount(play) === 0) return res;
  const released = updateEffects(res, (effects) => effects.filter((e) => e !== comet));
  const nextId = playerAfter(res.state, playerId, res.turn.direction);
  const blocked = blockedByShield(released, nextId);
  if (blocked) return addNotes(blocked, { kind: 'comet', playerId: null });
  return addNotes(
    updateEffects(released, (effects) => withEffect(effects, { kind: 'comet', playerId: nextId })),
    { kind: 'comet', playerId: nextId },
  );
}

/** Satélite: cada carta de ação que o vigiado joga faz ele comprar 1. */
export function satelliteToll(res: Resolution, play: PreparedPlay, ctx: ActionContext): Resolution {
  const playerId = play.player.id;
  if (!findEffect(res.turn.effects, 'satellite', playerId)) return res;
  return drawFor(res, playerId, actionCount(play), ctx);
}

/**
 * Constelação: na vez que conta, a jogada só com cartas da cor da missão acende uma estrela;
 * qualquer outra jogada apaga a Constelação. Na terceira estrela, todos os outros compram 2.
 */
export function advanceConstellation(
  res: Resolution,
  play: PreparedPlay,
  ctx: ActionContext,
): Resolution {
  const playerId = play.player.id;
  const mission = findEffect(res.turn.effects, 'constellation', playerId);
  if (!mission?.isAwaiting) return res;
  const without = updateEffects(res, (effects) => effects.filter((e) => e !== mission));
  const isOnColor = play.cards.every((card) => !isWild(card) && card.color === mission.color);
  if (!isOnColor) return addNotes(without, { kind: 'constellation', isComplete: false });

  const progress = mission.progress + 1;
  if (progress < CONSTELLATION_GOAL) {
    return updateEffects(without, (effects) =>
      withEffect(effects, { ...mission, progress, isAwaiting: false }),
    );
  }
  const done = addNotes(without, { kind: 'constellation', isComplete: true });
  return othersOf(done, playerId).reduce(
    (current, id) => drawFor(current, id, CONSTELLATION_DRAW, ctx),
    done,
  );
}

function othersOf(res: Resolution, playerId: PlayerId): readonly PlayerId[] {
  return res.state.players.filter((p) => isInHand(p) && p.id !== playerId).map((p) => p.id);
}

/** Efeitos de compra que acontecem mesmo quando a carta é a última da mão (2.7.1, RU-11). */
const FINAL_DRAW_KINDS: ReadonlySet<UnoCardKind> = new Set(['meteorShower', 'solarTax']);

/** Na última carta da mão, só os efeitos de compra para os outros (Chuva e Imposto). */
export function applyFinalDraws(
  res: Resolution,
  play: PreparedPlay,
  ctx: ActionContext,
): Resolution {
  return play.effects
    .filter((effect) => effect.kind !== null && FINAL_DRAW_KINDS.has(effect.kind))
    .reduce((current, effect) => applyCardEffect(current, effect, play, ctx), res);
}
