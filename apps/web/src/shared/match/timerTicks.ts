/** Nos últimos segundos do prazo, o relógio faz "tique" (RA-01: timer acabando). */
const TICKING_SECONDS = 5;

/** O relógio faz "tique" neste segundo? */
export function isTicking(secondsLeft: number | null): boolean {
  return secondsLeft !== null && secondsLeft > 0 && secondsLeft <= TICKING_SECONDS;
}
