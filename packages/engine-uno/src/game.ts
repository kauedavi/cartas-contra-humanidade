import type { UnoAction } from './actions';
import type { UnoActionResult } from './result';
import { removePlayer, setConnected } from './rules/connection';
import { drawCard, passTurn } from './rules/draw';
import { startNextHand } from './rules/hand';
import { callLastCard, catchLastCard } from './rules/lastCard';
import { challengeDrawFour } from './rules/challenge';
import { grantCard } from './rules/devTools';
import { expireEffects } from './rules/expire';
import { addPlayer, resetToLobby, startGame, updateSettings } from './rules/lobby';
import { playCard } from './rules/play';
import { restoreHand } from './rules/restore';
import { timeout } from './rules/timeout';
import type { ActionContext, UnoGameState } from './state';

/**
 * Ponto de entrada único do motor do SUN: aplica uma ação ao estado.
 *
 * Nunca altera `state`; devolve um novo estado (`ok`) ou o motivo da recusa (`error`).
 */
export function applyUnoAction(
  state: UnoGameState,
  action: UnoAction,
  ctx: ActionContext,
): UnoActionResult {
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
    case 'playCard':
      return playCard(
        state,
        action.playerId,
        action.cardId,
        {
          color: action.color,
          targetId: action.targetId,
          chainIds: action.chainIds,
          giftIds: action.giftIds,
        },
        ctx,
      );
    case 'drawCard':
      return drawCard(state, action.playerId, ctx);
    case 'passTurn':
      return passTurn(state, action.playerId, ctx);
    case 'callLastCard':
      return callLastCard(state, action.playerId);
    case 'catchLastCard':
      return catchLastCard(state, action.playerId, action.targetId, ctx);
    case 'challengeDrawFour':
      return challengeDrawFour(state, action.playerId, ctx);
    case 'restoreHand':
      return restoreHand(state, action.playerId, action.cardIds, ctx);
    case 'timeout':
      return timeout(state, ctx);
    case 'expireEffects':
      return expireEffects(state, ctx);
    case 'startNextHand':
      return startNextHand(state, ctx);
    case 'resetToLobby':
      return resetToLobby(state);
    case 'grantCard':
      return grantCard(state, action.playerId, action.cardId);
  }
}
