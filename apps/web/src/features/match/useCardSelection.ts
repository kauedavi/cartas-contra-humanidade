import { useState } from 'react';
import type { CardId } from '@cah/engine';
import { toggleCard } from './matchView';

interface Selection {
  readonly round: number;
  readonly ids: readonly CardId[];
}

/**
 * Cartas que o jogador está escolhendo (em ordem de leitura).
 * A escolha pertence a uma rodada: quando a rodada muda, ela volta a ficar vazia
 * sozinha, sem precisar de `useEffect`.
 */
export function useCardSelection(round: number, pick: number) {
  const [selection, setSelection] = useState<Selection>({ round, ids: [] });
  const selected = selection.round === round ? selection.ids : [];

  return {
    selected,
    toggle: (cardId: CardId) => setSelection({ round, ids: toggleCard(selected, cardId, pick) }),
    clear: () => setSelection({ round, ids: [] }),
  };
}
