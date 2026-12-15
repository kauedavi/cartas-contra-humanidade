import { useState } from 'react';
import type { CardId, PlayerView } from '@cah/engine';
import { roundNumberOf } from './matchView';

interface ExchangePick {
  readonly round: number;
  readonly ids: readonly CardId[];
}

interface CardExchangeOptions {
  /** A troca vale agora? (Só para a interface: quem decide é o anfitrião.) */
  readonly isAvailable: boolean;
  /** Máximo de cartas marcadas; depois dele, novas marcações são ignoradas. */
  readonly maxCards: number;
  readonly onConfirm: (cardIds: readonly CardId[]) => void;
}

/**
 * Modo de troca de cartas ("Reiniciar o Universo", "Trocar cartas"): o jogador marca na mão
 * as cartas que quer trocar e confirma. A escolha pertence a uma rodada e some sozinha quando
 * a troca deixa de valer, sem precisar de `useEffect`.
 */
export function useCardExchange(
  view: PlayerView,
  { isAvailable, maxCards, onConfirm }: CardExchangeOptions,
) {
  const round = roundNumberOf(view.phase) ?? 0;
  const [pick, setPick] = useState<ExchangePick | null>(null);
  const isActive = isAvailable && pick !== null && pick.round === round;
  const selected = isActive ? pick.ids : [];

  function toggle(cardId: CardId) {
    if (selected.includes(cardId)) {
      setPick({ round, ids: selected.filter((id) => id !== cardId) });
    } else if (selected.length < maxCards) {
      setPick({ round, ids: [...selected, cardId] });
    }
  }

  return {
    isAvailable,
    isActive,
    selected,
    start: () => setPick({ round, ids: [] }),
    cancel: () => setPick(null),
    toggle,
    confirm() {
      if (selected.length === 0) return;
      onConfirm(selected);
      setPick(null);
    },
  };
}

export type CardExchangeControl = ReturnType<typeof useCardExchange>;
