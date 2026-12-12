import type { PhaseView } from '@cah/engine';
import { useCallback, useEffect, useState } from 'react';
import { cinematicFor, type Cinematic } from './cinematics';

/**
 * Cena cinematográfica ativa: começa quando a fase muda, acaba sozinha após a duração
 * e pode ser pulada. Com `isEnabled` falso (movimento reduzido), nunca toca.
 */
export function useCinematic(phase: PhaseView, isEnabled: boolean) {
  const [finishedKey, setFinishedKey] = useState<string | null>(null);
  const candidate = isEnabled ? cinematicFor(phase) : null;
  const cinematic: Cinematic | null = candidate && candidate.key !== finishedKey ? candidate : null;
  const activeKey = cinematic?.key ?? null;
  const durationMs = cinematic?.durationMs ?? null;

  useEffect(() => {
    if (activeKey === null || durationMs === null) return;
    const timer = setTimeout(() => setFinishedKey(activeKey), durationMs);
    return () => clearTimeout(timer);
  }, [activeKey, durationMs]);

  const skip = useCallback(() => {
    if (activeKey !== null) setFinishedKey(activeKey);
  }, [activeKey]);

  return { cinematic, skip };
}
