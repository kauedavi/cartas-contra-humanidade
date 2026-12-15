import { useEffect, useRef } from 'react';
import { playSound, type SoundId } from '@/shared/audio';

/**
 * Toca os sons dos acontecimentos da partida, comparando cada visão com a anterior (RA-01).
 * `soundsBetween` é a regra de cada jogo; `previous` é `null` quando a partida acabou de aparecer.
 */
export function useViewSounds<View>(
  view: View,
  soundsBetween: (previous: View | null, next: View) => readonly SoundId[],
): void {
  const previous = useRef<View | null>(null);
  useEffect(() => {
    for (const sound of soundsBetween(previous.current, view)) playSound(sound);
    previous.current = view;
  }, [view, soundsBetween]);
}
