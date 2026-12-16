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
  /** "Deus Está Morto": um jogador vota numa resposta (pela posição). */
  | { readonly type: 'vote'; readonly playerId: PlayerId; readonly answerIndex: number }
  /** "Reiniciar o Universo": gasta 1 ponto para trocar estas cartas da mão. */
  | {
      readonly type: 'rebootHand';
      readonly playerId: PlayerId;
      readonly cardIds: readonly CardId[];
    }
  /** "Trocar cartas": troca estas cartas da mão (até HAND_SWAP_MAX_CARDS) por outras. */
  | {
      readonly type: 'swapHand';
      readonly playerId: PlayerId;
      readonly cardIds: readonly CardId[];
    }
  /**
   * Migração de anfitrião (RF-07): o jogador informa a mão que tinha com o anfitrião anterior.
   * Só o anfitrião envia, e uma vez por jogador; o motor só aceita cartas que estão no monte.
   */
  | {
      readonly type: 'restoreHand';
      readonly playerId: PlayerId;
      readonly cardIds: readonly CardId[];
    }
  /** Sala de admin (ferramenta de teste): põe esta carta branca na mão do jogador. */
  | { readonly type: 'grantCard'; readonly playerId: PlayerId; readonly cardId: CardId }
  /** Sala de admin (ferramenta de teste): esta carta preta é a pergunta da próxima rodada. */
  | { readonly type: 'stackBlackCard'; readonly cardId: CardId }
  /** O anfitrião avisa que o prazo da fase atual acabou. */
  | { readonly type: 'timeout' }
  | { readonly type: 'startNextRound' }
  | { readonly type: 'resetToLobby' };

export type GameActionType = GameAction['type'];
