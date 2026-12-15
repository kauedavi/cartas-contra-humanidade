import { isInTurnOrder, type PlayerId } from '../players';
import type { UnoError } from '../result';
import { deadlineFrom } from '../settings';
import type { ActionContext, UnoDirection, UnoGameState, UnoTurn } from '../state';
import { giveCards } from './deck';

/** Quem recebe a vez, na ordem dos lugares (quem está na mão e conectado; RU-21). */
export function turnOrder(state: UnoGameState): readonly PlayerId[] {
  return state.players.filter(isInTurnOrder).map((player) => player.id);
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

/** A vez atual, se for de `playerId`; senão, o motivo da recusa. */
export function requireTurn(state: UnoGameState, playerId: PlayerId): UnoTurn | UnoError {
  const { phase } = state;
  if (phase.kind !== 'turn') return 'wrong-phase';
  if (phase.currentId !== playerId) return 'not-your-turn';
  return phase;
}

/** Dá a vez a `nextId`, com prazo novo e sem carta comprada pendente. */
export function moveTurn(
  state: UnoGameState,
  turn: UnoTurn,
  nextId: PlayerId,
  ctx: ActionContext,
): UnoGameState {
  return {
    ...state,
    phase: {
      ...turn,
      currentId: nextId,
      drawnCardId: null,
      // O desafio do +4 (RUC-5) só vale para quem recebeu o +4, logo em seguida.
      drawFourChallenge: null,
      deadline: deadlineFrom(ctx.now, state.settings.turnSeconds),
    },
  };
}

/** Passa a vez `steps` lugares adiante (2 = pula o próximo). */
export function advanceTurn(
  state: UnoGameState,
  turn: UnoTurn,
  ctx: ActionContext,
  steps = 1,
): UnoGameState {
  return moveTurn(state, turn, playerAfter(state, turn.currentId, turn.direction, steps), ctx);
}

/** O jogador da vez compra `count` cartas e perde a vez (acúmulo, prazo estourado ou queda). */
export function drawAndPass(
  state: UnoGameState,
  turn: UnoTurn,
  count: number,
  ctx: ActionContext,
): UnoGameState {
  const drawn = giveCards(state, turn.currentId, count, ctx.random);
  return advanceTurn(drawn.state, { ...turn, drawPenalty: 0 }, ctx);
}

/**
 * Qualquer ação do jogador da vez fecha a janela do "Pegou!" (RU-08): quem esqueceu de
 * avisar "SUN!" só pode ser pego antes de o próximo jogador agir.
 */
export function closeLastCardWindow(turn: UnoTurn): UnoTurn {
  return { ...turn, lastCardRisk: null };
}
