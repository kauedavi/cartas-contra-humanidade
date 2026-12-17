import { findEffect, roundOwnerOf, type UnoEffect } from '../effects';
import { COMET_DRAW, FREEZE_TURNS } from '../packRules';
import type { PlayerId } from '../players';
import type { ActionContext, UnoGameState, UnoTurn } from '../state';
import {
  addNotes,
  blockedByShield,
  drawFor,
  resolutionOf,
  updateEffects,
  type Resolution,
} from './resolution';
import { canTakeTurn, playerAfter, seatsWalked, turnFor, turnOrder, withoutPenalty } from './turn';

/**
 * Para onde a vez vai. O acúmulo pendente (`turn.drawPenalty`) vai junto, para a "vítima": o
 * primeiro jogador depois dos pulados.
 */
export interface Delivery {
  /** Quantos jogadores a jogada pula (cartas Pular; Inverter com 2 jogadores). */
  readonly skipped: number;
  /** O acúmulo espera a vítima responder; senão ela compra na hora e perde a vez. */
  readonly waits: boolean;
  /** Para quem a vez vai direto (Refletor), sem andar pelos lugares. */
  readonly toId?: PlayerId;
}

/** A vez vai para o próximo, sem pular ninguém. */
export const TO_NEXT: Delivery = { skipped: 0, waits: true };

/** Um passo da caminhada da vez pelos lugares da mesa. */
interface Walk {
  readonly res: Resolution;
  readonly candidate: PlayerId;
  /** Lugares por onde a vez passou (encerram os efeitos de "uma volta" de quem está neles). */
  readonly passed: readonly PlayerId[];
}

/**
 * Passa a vez (a peça central dos pacotes, seção 2.7):
 *
 * 1. a vez de quem sai termina (Satélite conta, Constelação não cumprida se apaga, Trava acaba);
 * 2. a vez anda pelos pulados; um Escudo Orbital em quem seria pulado para o ataque ali;
 * 3. quem a receberia e está congelado ou na Mira perde a vez (pagando o acúmulo, sem responder);
 * 4. o acúmulo chega à vítima: o Escudo o desfaz; sem espera, ela compra e perde a vez;
 * 5. a vez começa para quem a recebe (Cometa compra 1, Constelação passa a contar).
 */
export function handOff(res: Resolution, delivery: Delivery, ctx: ActionContext): Resolution {
  const left = leaveTurn(res);
  const arrived = arrive(firstCandidate(left, delivery), delivery.waits, ctx);
  return startTurn(expireRounds(arrived), ctx);
}

/** Passa a vez ao próximo (compra sem carta boa, prazo estourado, queda...). */
export function passToNext(state: UnoGameState, turn: UnoTurn, ctx: ActionContext): UnoGameState {
  return handOff(resolutionOf(state, turn), TO_NEXT, ctx).state;
}

/** O jogador da vez compra `count` cartas e perde a vez (acúmulo, desafio perdido, prazo...). */
export function drawAndPass(
  state: UnoGameState,
  turn: UnoTurn,
  count: number,
  ctx: ActionContext,
): UnoGameState {
  const drawn = drawFor(resolutionOf(state, withoutPenalty(turn)), turn.currentId, count, ctx);
  return handOff(drawn, TO_NEXT, ctx).state;
}

/** Fim da vez de quem sai: os efeitos que contam as vezes dele andam. */
function leaveTurn(res: Resolution): Resolution {
  const leaving = res.turn.currentId;
  const mission = findEffect(res.turn.effects, 'constellation', leaving);
  const isMissionBroken = mission?.isAwaiting === true;
  const updated = updateEffects(res, (effects) =>
    effects.flatMap((effect): UnoEffect[] => {
      if (effect.kind === 'colorLock' && effect.playerId === leaving) return [];
      if (effect === mission && isMissionBroken) return [];
      if (effect.kind !== 'satellite' || effect.playerId !== leaving) return [effect];
      return effect.turns > 1 ? [{ ...effect, turns: effect.turns - 1 }] : [];
    }),
  );
  // Constelação: passou a vez sem jogar a cor dela (comprou, passou ou errou): se apaga.
  return isMissionBroken
    ? addNotes(updated, { kind: 'constellation', isComplete: false })
    : updated;
}

/** Com 2 jogadores, ou pulando todos: quantos lugares a vez anda até quem a recebe. */
function stepsOf(order: number, skipped: number, hasPenalty: boolean): number {
  // A vítima de um acúmulo nunca é quem jogou: pulando todos, ela é o último dos outros.
  if (hasPenalty) return Math.max(1, Math.min(skipped + 1, order - 1));
  // Sem acúmulo, pular todos os outros devolve a vez a quem jogou.
  return Math.min(skipped + 1, order);
}

function firstCandidate(res: Resolution, delivery: Delivery): Walk {
  const { state, turn } = res;
  if (delivery.toId !== undefined && canTakeTurn(state, delivery.toId)) {
    return { res, candidate: delivery.toId, passed: [delivery.toId] };
  }
  const steps = stepsOf(turnOrder(state).length, delivery.skipped, turn.drawPenalty > 0);
  let walk: Walk = { res, candidate: turn.currentId, passed: [] };
  for (let step = 1; step <= steps; step++) {
    const next = playerAfter(state, walk.candidate, turn.direction);
    const passed = [...walk.passed, ...seatsWalked(state, walk.candidate, next, turn.direction)];
    const isSkipped = step < steps;
    // Escudo em quem seria pulado: o ataque para nele, que recebe a vez (sem o acúmulo).
    const blocked = isSkipped ? blockedByShield(walk.res, next) : null;
    if (blocked)
      return { res: { ...blocked, turn: withoutPenalty(blocked.turn) }, candidate: next, passed };
    walk = { res: walk.res, candidate: next, passed };
  }
  return walk;
}

/** Quem receberia a vez e perde (Congelar, Mira) é pulado; o acúmulo chega à vítima. */
function arrive(walk: Walk, waits: boolean, ctx: ActionContext): Walk {
  const limit = walk.res.state.players.length * (FREEZE_TURNS + 2) + 2;
  let current = walk;
  for (let guard = 0; guard < limit; guard++) {
    const { res, candidate } = current;
    const hasPenalty = res.turn.drawPenalty > 0;
    const lost = loseTurn(res, candidate);
    if (!lost && !hasPenalty) return current;
    if (!lost) {
      const blocked = blockedByShield(res, candidate);
      if (blocked) return { ...current, res: { ...blocked, turn: withoutPenalty(blocked.turn) } };
      if (waits) return current;
    }
    // Perde a vez: paga o acúmulo que chegou (sem poder responder) e a vez segue.
    const paid = hasPenalty ? payPenalty(lost ?? res, candidate, ctx) : (lost ?? res);
    const next = playerAfter(paid.state, candidate, paid.turn.direction);
    current = {
      res: paid,
      candidate: next,
      passed: [...current.passed, ...seatsWalked(paid.state, candidate, next, paid.turn.direction)],
    };
  }
  throw new Error('A vez não encontrou ninguém para jogar');
}

function payPenalty(res: Resolution, playerId: PlayerId, ctx: ActionContext): Resolution {
  const paid = drawFor(res, playerId, res.turn.drawPenalty, ctx);
  return { ...paid, turn: withoutPenalty(paid.turn) };
}

/** Congelar e Mira: `playerId` perde esta vez (a Mira some; o Congelar conta uma). */
function loseTurn(res: Resolution, playerId: PlayerId): Resolution | null {
  const { effects } = res.turn;
  const frozen = findEffect(effects, 'frozen', playerId);
  const marked = findEffect(effects, 'marked', playerId);
  if (!frozen && !marked) return null;
  return updateEffects(res, (all) =>
    all.flatMap((effect): UnoEffect[] => {
      if (effect === marked) return [];
      if (effect !== frozen) return [effect];
      return effect.turns > 1 ? [{ ...effect, turns: effect.turns - 1 }] : [];
    }),
  );
}

/** Efeitos de "uma volta" acabam quando a vez chega ao lugar de quem jogou (ou passa por ele). */
function expireRounds(walk: Walk): Walk {
  const passed = new Set(walk.passed);
  const res = updateEffects(walk.res, (effects) =>
    effects.filter((effect) => {
      const owner = roundOwnerOf(effect);
      return owner === null || !passed.has(owner);
    }),
  );
  return { ...walk, res };
}

/** A vez começa: o Cometa faz comprar 1 e a Constelação passa a esperar a cor. */
function startTurn(walk: Walk, ctx: ActionContext): Resolution {
  const { candidate } = walk;
  const holdsComet = findEffect(walk.res.turn.effects, 'comet', candidate) !== undefined;
  const drawn = holdsComet ? drawFor(walk.res, candidate, COMET_DRAW, ctx) : walk.res;
  const res = updateEffects(drawn, (effects) =>
    effects.map((effect) =>
      effect.kind === 'constellation' && effect.playerId === candidate
        ? { ...effect, isAwaiting: true }
        : effect,
    ),
  );
  const pending = res.turn.drawPenalty > 0 ? res.turn : withoutPenalty(res.turn);
  const turn = turnFor(res.state, pending, candidate, ctx);
  return { ...res, turn, state: { ...res.state, phase: turn } };
}
