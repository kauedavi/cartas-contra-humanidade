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
  /**
   * Descarta uma carta. `color` é obrigatório nas cartas sem cor e proibido nas outras (RU-05);
   * `targetId` é obrigatório no 7 com a regra 7 e 0 (RUC-4), na Troca de Deck e nas cartas de
   * pacote com alvo, e proibido nas outras. Com o Corte (RUC-3), pode vir de quem não tem a vez.
   * `chainIds` são as cartas que vão junto, na ordem (Espelho e Sequência, RUC-6 e RUC-7); a cor
   * vale para a última. `giftIds` são as cartas dadas no Presente de Grego (Eclipse).
   */
  | {
      readonly type: 'playCard';
      readonly playerId: PlayerId;
      readonly cardId: UnoCardId;
      readonly color?: UnoColor;
      readonly targetId?: PlayerId;
      readonly chainIds?: readonly UnoCardId[];
      readonly giftIds?: readonly UnoCardId[];
    }
  /** Compra 1 carta (ou até poder jogar, com RUC-2), ou paga o acúmulo de +2/+4 (RUC-1). */
  | { readonly type: 'drawCard'; readonly playerId: PlayerId }
  /** Guarda a carta comprada e passa a vez (só depois de comprar). */
  | { readonly type: 'passTurn'; readonly playerId: PlayerId }
  /** Grita "SUN!" (com 2 cartas na própria vez, ou com 1 carta a qualquer momento). */
  | { readonly type: 'callLastCard'; readonly playerId: PlayerId }
  /** "Pegou!": aponta quem ficou com 1 carta sem avisar. */
  | { readonly type: 'catchLastCard'; readonly playerId: PlayerId; readonly targetId: PlayerId }
  /** Desafia o +4 recebido (RUC-5). */
  | { readonly type: 'challengeDrawFour'; readonly playerId: PlayerId }
  /** O anfitrião avisa que o prazo da vez acabou. */
  | { readonly type: 'timeout' }
  /** O anfitrião avisa que acabou o tempo de um efeito (Telescópio). */
  | { readonly type: 'expireEffects' }
  | { readonly type: 'startNextHand' }
  /** Migração (seção 4.4): a mão que o jogador diz que tinha com o anfitrião anterior. */
  | {
      readonly type: 'restoreHand';
      readonly playerId: PlayerId;
      readonly cardIds: readonly UnoCardId[];
    }
  | { readonly type: 'resetToLobby' }
  /**
   * Sala de admin (ferramenta de teste): o jogador "compra" uma carta com a mesma face de
   * `cardId` (qualquer cópia livre no monte ou no descarte).
   */
  | { readonly type: 'grantCard'; readonly playerId: PlayerId; readonly cardId: UnoCardId };

export type UnoActionType = UnoAction['type'];
