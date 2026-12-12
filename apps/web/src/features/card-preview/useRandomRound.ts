import { useCallback, useState } from 'react';
import { BR_BASE_DECK } from '@cah/cards';
import { shuffle, type BlackCard, type WhiteCard } from '@cah/engine';

export interface PreviewRound {
  readonly black: BlackCard;
  readonly answers: readonly WhiteCard[];
}

function drawRound(): PreviewRound {
  const [black] = shuffle(BR_BASE_DECK.black, Math.random);
  if (!black) throw new Error('O baralho não tem cartas pretas');
  const answers = shuffle(BR_BASE_DECK.white, Math.random).slice(0, black.pick);
  return { black, answers };
}

/** Sorteia uma carta preta e as cartas brancas para preenchê-la. */
export function useRandomRound() {
  const [round, setRound] = useState(drawRound);
  const redraw = useCallback(() => setRound(drawRound()), []);
  return { round, redraw };
}
