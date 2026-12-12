import type { PhaseView } from '@cah/engine';
import { useCallback, useEffect, useState } from 'react';
import { cinematicsFor, type Cinematic } from './cinematics';

/** Quantas cenas terminadas lembrar: basta cobrir a sequência da fase atual. */
const REMEMBERED_SCENES = 4;

/**
 * Cena cinematográfica ativa: começa quando a fase muda, acaba sozinha após a duração
 * e pode ser pulada; quando a fase tem uma sequência de cenas, a próxima entra em seguida.
 * Com `isEnabled` falso (movimento reduzido), nunca toca.
 */
export function useCinematic(phase: PhaseView, isEnabled: boolean) {
  const [finishedKeys, setFinishedKeys] = useState<readonly string[]>([]);
  const candidates = isEnabled ? cinematicsFor(phase) : [];
  const cinematic: Cinematic | null =
    candidates.find((candidate) => !finishedKeys.includes(candidate.key)) ?? null;
  const activeKey = cinematic?.key ?? null;
  const durationMs = cinematic?.durationMs ?? null;

  useEffect(() => {
    if (activeKey === null || durationMs === null) return;
    const timer = setTimeout(() => setFinishedKeys(finish(activeKey)), durationMs);
    return () => clearTimeout(timer);
  }, [activeKey, durationMs]);

  const skip = useCallback(() => {
    if (activeKey !== null) setFinishedKeys(finish(activeKey));
  }, [activeKey]);

  return { cinematic, skip };
}

function finish(key: string) {
  return (finished: readonly string[]) => [...finished, key].slice(-REMEMBERED_SCENES);
}
