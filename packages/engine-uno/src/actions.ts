import type { UnoCardId, UnoColor } from './cards';
import type { PlayerId } from './players';
import type { UnoSettings } from './settings';

/**
 * Tudo o que pode acontecer numa partida de SUN.
 *
 * - Ações com `playerId` em jogadas (playCard, drawCard, passTurn, callLastCard, catchLastCard)
 *   são **intenções de um jogador**: o motor confere se ele pode fazer aquilo.
 * - As demais são **comandos do anfitrião** (o pacote host decide quem pode enviá-las).
 */
export type UnoAction =
  | { readonly type: 'addPlayer'; readonly playerId: PlayerId; readonly name: string }
  | { readonly type: 'removePlayer'; readonly playerId: PlayerId }
  | { readonly type: 'setConnected'; readonly playerId: PlayerId; readonly connected: boolean }
  | { readonly type: 'updateSettings'; readonly settings: UnoSettings }
  | { readonly type: 'startGame' }
  /** Descarta uma carta. `color` é obrigatório nos coringas e proibido nas outras (RU-05). */
  | {
      readonly type: 'playCard';
      readonly playerId: PlayerId;
      readonly cardId: UnoCardId;
      readonly color?: UnoColor;
    }
  /** Compra 1 carta (ou até poder jogar, com RUC-2), ou paga o acúmulo de +2/+4 (RUC-1). */
  | { readonly type: 'drawCard'; readonly playerId: PlayerId }
  /** Guarda a carta comprada e passa a vez (só depois de comprar). */
  | { readonly type: 'passTurn'; readonly playerId: PlayerId }
  /** Grita "SUN!" (com 2 cartas na própria vez, ou com 1 carta a qualquer momento). */
  | { readonly type: 'callLastCard'; readonly playerId: PlayerId }
  /** "Pegou!": aponta quem ficou com 1 carta sem avisar. */
  | { readonly type: 'catchLastCard'; readonly playerId: PlayerId; readonly targetId: PlayerId }
  /** O anfitrião avisa que o prazo da vez acabou. */
  | { readonly type: 'timeout' }
  | { readonly type: 'startNextHand' }
  | { readonly type: 'resetToLobby' };

export type UnoActionType = UnoAction['type'];
