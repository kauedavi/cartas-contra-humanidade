import type { CardId } from './cards';
import type { PlayerId } from './players';
import type { GameSettings } from './settings';

/**
 * Tudo o que pode acontecer numa partida.
 *
 * - Ações com `playerId` em jogadas (playCards, revealNext, chooseWinner) são
 *   **intenções de um jogador**: o motor confere se ele pode fazer aquilo.
 * - As demais são **comandos do anfitrião** (o pacote host decide quem pode enviá-las).
 */
export type GameAction =
  | { readonly type: 'addPlayer'; readonly playerId: PlayerId; readonly name: string }
  | { readonly type: 'removePlayer'; readonly playerId: PlayerId }
  | { readonly type: 'setConnected'; readonly playerId: PlayerId; readonly connected: boolean }
  | { readonly type: 'updateSettings'; readonly settings: GameSettings }
  | { readonly type: 'startGame' }
  | { readonly type: 'playCards'; readonly playerId: PlayerId; readonly cardIds: readonly CardId[] }
  | { readonly type: 'revealNext'; readonly playerId: PlayerId }
  /** O Czar escolhe pela posição da resposta (as respostas são anônimas). */
  | { readonly type: 'chooseWinner'; readonly playerId: PlayerId; readonly answerIndex: number }
  /** O anfitrião avisa que o prazo da fase atual acabou. */
  | { readonly type: 'timeout' }
  | { readonly type: 'startNextRound' }
  | { readonly type: 'resetToLobby' };

export type GameActionType = GameAction['type'];
