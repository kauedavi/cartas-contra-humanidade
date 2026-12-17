import { isInTurnOrder, type PlayerId } from '../players';
import type { UnoError } from '../result';
import { deadlineFrom } from '../settings';
import type { ActionContext, UnoDirection, UnoGameState, UnoTurn } from '../state';

/** Quem recebe a vez, na ordem dos lugares (quem está na mão e conectado; RU-21). */
export function turnOrder(state: UnoGameState): readonly PlayerId[] {
  return state.players.filter(isInTurnOrder).map((player) => player.id);
}

/** O jogador está na mesa, na mão e conectado (pode receber a vez)? */
export function canTakeTurn(state: UnoGameState, playerId: PlayerId): boolean {
  return turnOrder(state).includes(playerId);
}

/**
 * Jogador `steps` lugares depois de `fromId` no sentido `direction`, contando só quem
 * recebe a vez. `fromId` pode estar fora da ordem (ex.: acabou de cair).
 */
export function playerAfter(
  state: UnoGameState,
  fromId: PlayerId,
  direction: UnoDirection,
  steps = 1,
): PlayerId {
  const seats = state.players;
  const start = seats.findIndex((player) => player.id === fromId);
  if (start === -1) throw new Error(`Jogador ${fromId} não está na mesa`);

  let index = start;
  let remaining = steps;
  for (let walked = 0; walked < seats.length * steps; walked++) {
    index = (index + direction + seats.length) % seats.length;
    const seat = seats[index];
    if (seat && isInTurnOrder(seat)) {
      remaining--;
      if (remaining === 0) return seat.id;
    }
  }
  throw new Error('Nenhum jogador em condições de receber a vez');
}

/**
 * Os lugares por onde a vez passa indo de `fromId` até `toId` no sentido `direction`: sem
 * `fromId`, com `toId`, contando todos os lugares (até de quem caiu). Ir de alguém até ele
 * mesmo é uma volta inteira.
 */
export function seatsWalked(
  state: UnoGameState,
  fromId: PlayerId,
  toId: PlayerId,
  direction: UnoDirection,
): readonly PlayerId[] {
  const seats = state.players;
  const start = seats.findIndex((player) => player.id === fromId);
  if (start === -1) return [toId];
  const walked: PlayerId[] = [];
  for (let step = 1; step <= seats.length; step++) {
    const seat = seats[(((start + direction * step) % seats.length) + seats.length) % seats.length];
    if (!seat) break;
    walked.push(seat.id);
    if (seat.id === toId) break;
  }
  return walked;
}

/** A vez atual, se for de `playerId`; senão, o motivo da recusa. */
export function requireTurn(state: UnoGameState, playerId: PlayerId): UnoTurn | UnoError {
  const { phase } = state;
  if (phase.kind !== 'turn') return 'wrong-phase';
  if (phase.currentId !== playerId) return 'not-your-turn';
  return phase;
}

/** A vez de `nextId`, com prazo novo, sem carta comprada pendente nem desafio. */
export function turnFor(
  state: UnoGameState,
  turn: UnoTurn,
  nextId: PlayerId,
  ctx: ActionContext,
): UnoTurn {
  return {
    ...turn,
    currentId: nextId,
    drawnCardId: null,
    // O desafio do +4 (RUC-5) só vale para quem recebeu o +4, logo em seguida.
    drawFourChallenge: null,
    miss: null,
    deadline: deadlineFrom(ctx.now, state.settings.turnSeconds),
  };
}

/**
 * Dá a vez a `nextId`, sem os efeitos da passagem de vez (é a peça de baixo de `handOff`;
 * sozinha, serve para retomar a mesma vez depois de uma pausa).
 */
export function moveTurn(
  state: UnoGameState,
  turn: UnoTurn,
  nextId: PlayerId,
  ctx: ActionContext,
): UnoGameState {
  return { ...state, phase: turnFor(state, turn, nextId, ctx) };
}

/**
 * Qualquer ação do jogador da vez fecha a janela do "Pegou!" (RU-08): quem esqueceu de
 * avisar "SUN!" só pode ser pego antes de o próximo jogador agir.
 */
export function closeLastCardWindow(turn: UnoTurn): UnoTurn {
  return { ...turn, lastCardRisk: null };
}

/** A vez sem acúmulo pendente (nem o desafio do +4 que dependia dele). */
export function withoutPenalty(turn: UnoTurn): UnoTurn {
  return { ...turn, drawPenalty: 0, penaltyFloor: 0, penaltyFrom: null, drawFourChallenge: null };
}
