import { useEffect, useState } from 'react';

/**
 * Segundos restantes até o prazo do anfitrião (convertido para o relógio local),
 * atualizado a cada segundo. `null` quando não há prazo.
 */
export function useCountdown(deadline: number | null, clockOffsetMs: number): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [deadline]);

  if (deadline === null) return null;
  return Math.max(0, Math.ceil((deadline - clockOffsetMs - now) / 1000));
}
