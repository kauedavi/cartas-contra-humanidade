import { useState } from 'react';
import type { UnoView } from '@cah/protocol';
import { gotDeckSwapFromPile } from './deckSwapLuck';

/**
 * Liga a aparição do fantasma quando o jogador local tira a Troca de Deck do monte.
 * A comparação com a visão anterior acontece durante a renderização (guardando a anterior no
 * estado), sem `useEffect`. `appearance` muda a cada aparição, para servir de `key`.
 */
export function useDeckSwapCutscene(view: UnoView) {
  const [previous, setPrevious] = useState(view);
  const [appearance, setAppearance] = useState<number | null>(null);
  if (previous !== view) {
    setPrevious(view);
    if (gotDeckSwapFromPile(previous, view)) setAppearance((count) => (count ?? 0) + 1);
  }
  return { appearance, dismiss: () => setAppearance(null) };
}
