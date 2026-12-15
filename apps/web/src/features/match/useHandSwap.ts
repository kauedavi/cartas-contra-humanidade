import { HAND_SWAP_MAX_CARDS, type PlayerView } from '@cah/engine';
import type { GameSession } from '@cah/protocol';
import { handSwapStatus } from './matchView';
import { useCardExchange } from './useCardExchange';

/** "Trocar cartas": marcar até HAND_SWAP_MAX_CARDS cartas e trocá-las de graça. */
export function useHandSwap(session: GameSession, view: PlayerView) {
  const status = handSwapStatus(view);
  const exchange = useCardExchange(view, {
    isAvailable: status?.canSwap === true,
    maxCards: HAND_SWAP_MAX_CARDS,
    onConfirm: (cardIds) => session.send({ game: 'cah', type: 'swapHand', cardIds: [...cardIds] }),
  });
  return { ...exchange, status };
}

export type HandSwapControl = ReturnType<typeof useHandSwap>;
