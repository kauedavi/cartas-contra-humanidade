import { useEffect, useState } from 'react';

/** `false` até passar `delayMs` desde que o componente apareceu; depois, `true`. */
export function useAfterDelay(delayMs: number): boolean {
  const [isDone, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  return isDone;
}
