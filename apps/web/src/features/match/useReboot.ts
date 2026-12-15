import { useState } from 'react';
import type { CardId, PlayerView } from '@cah/engine';
import type { GameSession } from '@cah/protocol';
import { canReboot, roundNumberOf } from './matchView';

interface RebootPick {
  readonly round: number;
  readonly ids: readonly CardId[];
}

/**
 * Modo "Reiniciar o Universo": o jogador marca na mão as cartas que quer trocar e confirma.
 * A escolha pertence a uma rodada e some sozinha quando a regra deixa de valer (ex.: começou
 * a sua jogada), sem precisar de `useEffect`.
 */
export function useReboot(session: GameSession, view: PlayerView) {
  const round = roundNumberOf(view.phase) ?? 0;
  const [pick, setPick] = useState<RebootPick | null>(null);
  const isAvailable = canReboot(view);
  const isActive = isAvailable && pick !== null && pick.round === round;
  const selected = isActive ? pick.ids : [];

  return {
    isAvailable,
    isActive,
    selected,
    start: () => setPick({ round, ids: [] }),
    cancel: () => setPick(null),
    toggle: (cardId: CardId) =>
      setPick({
        round,
        ids: selected.includes(cardId)
          ? selected.filter((id) => id !== cardId)
          : [...selected, cardId],
      }),
    confirm() {
      if (selected.length === 0) return;
      session.send({ game: 'cah', type: 'rebootHand', cardIds: [...selected] });
      setPick(null);
    },
  };
}

export type RebootControl = ReturnType<typeof useReboot>;
