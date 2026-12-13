import type { PhaseView, PlayerView } from '@cah/engine';
import type { SoundId } from '@/shared/audio';
import { roundNumberOf } from './matchView';

/** Nos últimos segundos do prazo, o relógio faz "tique" (RA-01: timer acabando). */
export const TICKING_SECONDS = 5;

/**
 * Sons causados pela mudança de uma visão da partida para a seguinte (RA-01).
 * `previous` é `null` quando a partida acabou de aparecer na tela.
 */
export function soundsBetween(previous: PlayerView | null, next: PlayerView): SoundId[] {
  const sounds = new Set<SoundId>();
  const round = roundNumberOf(next.phase);
  const previousRound = previous ? roundNumberOf(previous.phase) : null;

  if (round !== null && round !== previousRound) sounds.add(round === 1 ? 'shuffle' : 'flip');
  if (previous && next.hand.length > previous.hand.length) sounds.add('draw');
  if (previous && submittedCount(next.phase) > submittedCount(previous.phase)) sounds.add('play');
  if (previous && revealedCount(next.phase) > revealedCount(previous.phase)) sounds.add('flip');
  if (previous && next.phase.kind !== previous.phase.kind) {
    if (next.phase.kind === 'roundOver') sounds.add('point');
    if (next.phase.kind === 'gameOver') sounds.add('victory');
  }
  return [...sounds];
}

function submittedCount(phase: PhaseView): number {
  return phase.kind === 'playing' ? phase.submittedIds.length : 0;
}

function revealedCount(phase: PhaseView): number {
  return phase.kind === 'judging' ? phase.revealedCount : 0;
}

/** O relógio faz "tique" neste segundo? */
export function isTicking(secondsLeft: number | null): boolean {
  return secondsLeft !== null && secondsLeft > 0 && secondsLeft <= TICKING_SECONDS;
}
