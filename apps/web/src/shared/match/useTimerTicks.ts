import { useEffect } from 'react';
import { playSound } from '@/shared/audio';
import { isTicking } from './timerTicks';

/** "Tique" a cada segundo quando o prazo está acabando. */
export function useTimerTicks(secondsLeft: number | null): void {
  useEffect(() => {
    if (isTicking(secondsLeft)) playSound('tick');
  }, [secondsLeft]);
}
