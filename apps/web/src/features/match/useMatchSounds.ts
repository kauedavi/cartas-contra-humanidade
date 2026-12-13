import type { PlayerView } from '@cah/engine';
import { useEffect, useRef } from 'react';
import { playSound } from '@/shared/audio';
import { isTicking, soundsBetween } from './matchSounds';

/** Toca os sons dos acontecimentos da partida (compra, jogada, revelação, ponto...). */
export function useMatchSounds(view: PlayerView): void {
  const previous = useRef<PlayerView | null>(null);
  useEffect(() => {
    for (const sound of soundsBetween(previous.current, view)) playSound(sound);
    previous.current = view;
  }, [view]);
}

/** "Tique" a cada segundo quando o prazo está acabando. */
export function useTimerTicks(secondsLeft: number | null): void {
  useEffect(() => {
    if (isTicking(secondsLeft)) playSound('tick');
  }, [secondsLeft]);
}
