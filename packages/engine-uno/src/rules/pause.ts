import { findPlayer, isInHand, isInTurnOrder } from '../players';
import { UNO_MIN_PLAYERS } from '../settings';
import type { ActionContext, UnoGameState, UnoTurn } from '../state';
import { beginHand } from './hand';
import { drawAndPass } from './handoff';
import { moveTurn, turnOrder, withoutPenalty } from './turn';

/**
 * Ajusta a partida depois de alguém entrar, cair, voltar ou sair (RU-23):
 *
 * - durante a vez, com menos de 2 conectados na mão: pausa, guardando a vez para continuar depois;
 *   se a mão nem tem mais 2 jogadores (alguém saiu de vez), começa outra;
 * - pausada: retoma quando 2 jogadores da mão estiverem conectados, ou começa uma mão nova
 *   se a antiga não tem como continuar.
 */
export function settle(state: UnoGameState, ctx: ActionContext): UnoGameState {
  const { phase } = state;
  if (phase.kind === 'turn') {
    return turnOrder(state).length >= UNO_MIN_PLAYERS ? state : pause(state, phase, ctx);
  }
  if (phase.kind === 'waitingForPlayers') return tryResume(state, phase.paused, ctx);
  return state;
}

/** A mão ainda tem jogadores suficientes (contando quem caiu e pode voltar)? */
function canHandGoOn(state: UnoGameState): boolean {
  return state.players.filter(isInHand).length >= UNO_MIN_PLAYERS;
}

/** Pausa a vez. O tempo do Telescópio não espera a pausa: a espiada acaba aqui. */
function pause(state: UnoGameState, turn: UnoTurn, ctx: ActionContext): UnoGameState {
  if (!canHandGoOn(state)) return beginHand(state, ctx);
  const paused = { ...turn, effects: turn.effects.filter((effect) => effect.kind !== 'peek') };
  return { ...state, phase: { kind: 'waitingForPlayers', paused } };
}

function tryResume(state: UnoGameState, paused: UnoTurn | null, ctx: ActionContext): UnoGameState {
  if (paused === null || !canHandGoOn(state)) return beginHand(state, ctx);
  if (turnOrder(state).length < UNO_MIN_PLAYERS) return state;
  return resumeTurn(state, paused, ctx);
}

/**
 * A vez recomeça do zero (prazo novo, sem carta comprada pendente). Se quem tinha a vez
 * ainda está fora, ela é pulada (pagando o acúmulo, se houver).
 */
function resumeTurn(state: UnoGameState, paused: UnoTurn, ctx: ActionContext): UnoGameState {
  const current = findPlayer(state.players, paused.currentId);
  if (current && isInTurnOrder(current)) return moveTurn(state, paused, current.id, ctx);
  if (current) return drawAndPass(state, paused, paused.drawPenalty, ctx);

  // Quem tinha a vez saiu da sala: ela vai para o primeiro da mesa, sem o acúmulo.
  const [first] = turnOrder(state);
  if (first === undefined) throw new Error('Nenhum jogador para retomar a mão');
  return moveTurn(state, withoutPenalty(paused), first, ctx);
}
