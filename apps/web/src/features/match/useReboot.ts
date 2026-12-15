import { HAND_SIZE, type PlayerView } from '@cah/engine';
import type { GameSession } from '@cah/protocol';
import { canReboot } from './matchView';
import { useCardExchange } from './useCardExchange';

/** "Reiniciar o Universo": marcar quantas cartas quiser e trocá-las por 1 ponto. */
export function useReboot(session: GameSession, view: PlayerView) {
  return useCardExchange(view, {
    isAvailable: canReboot(view),
    maxCards: HAND_SIZE,
    onConfirm: (cardIds) =>
      session.send({ game: 'cah', type: 'rebootHand', cardIds: [...cardIds] }),
  });
}

export type RebootControl = ReturnType<typeof useReboot>;
