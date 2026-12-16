import type { GameAction } from './actions';
import { fail, ok, type ActionResult } from './result';
import { grantCard, stackBlackCard } from './rules/devTools';
import { chooseWinner, revealNext } from './rules/judge';
import { addPlayer, resetToLobby, startGame, updateSettings } from './rules/lobby';
import { playCards } from './rules/play';
import { removePlayer, setConnected } from './rules/connection';
import { rebootHand } from './rules/reboot';
import { swapHand } from './rules/handSwap';
import { restoreHand } from './rules/restore';
import { beginRound } from './rules/round';
import { timeout } from './rules/timeout';
import { vote } from './rules/vote';
import type { ActionContext, GameState } from './state';

/**
 * Ponto de entrada único do motor: aplica uma ação ao estado.
 *
 * Nunca altera `state`; devolve um novo estado (`ok`) ou o motivo da recusa (`error`).
 */
export function applyAction(
  state: GameState,
  action: GameAction,
  ctx: ActionContext,
): ActionResult {
  switch (action.type) {
    case 'addPlayer':
      return addPlayer(state, action.playerId, action.name, ctx);
    case 'removePlayer':
      return removePlayer(state, action.playerId, ctx);
    case 'setConnected':
      return setConnected(state, action.playerId, action.connected, ctx);
    case 'updateSettings':
      return updateSettings(state, action.settings);
    case 'startGame':
      return startGame(state, ctx);
    case 'playCards':
      return playCards(state, action.playerId, action.cardIds, ctx);
    case 'revealNext':
      return revealNext(state, action.playerId);
    case 'chooseWinner':
      return chooseWinner(state, action.playerId, action.answerIndex, ctx);
    case 'vote':
      return vote(state, action.playerId, action.answerIndex, ctx);
    case 'rebootHand':
      return rebootHand(state, action.playerId, action.cardIds, ctx);
    case 'swapHand':
      return swapHand(state, action.playerId, action.cardIds, ctx);
    case 'restoreHand':
      return restoreHand(state, action.playerId, action.cardIds, ctx);
    case 'grantCard':
      return grantCard(state, action.playerId, action.cardId);
    case 'stackBlackCard':
      return stackBlackCard(state, action.cardId);
    case 'timeout':
      return timeout(state, ctx);
    case 'startNextRound':
      return state.phase.kind === 'roundOver' ? ok(beginRound(state, ctx)) : fail('wrong-phase');
    case 'resetToLobby':
      return resetToLobby(state);
  }
}
