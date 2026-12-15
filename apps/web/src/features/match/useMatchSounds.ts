import type { PlayerView } from '@cah/engine';
import { useViewSounds } from '@/shared/match';
import { soundsBetween } from './matchSounds';

/** Toca os sons dos acontecimentos da partida (compra, jogada, revelação, ponto...). */
export function useMatchSounds(view: PlayerView): void {
  useViewSounds(view, soundsBetween);
}
