import { useEffect, useSyncExternalStore } from 'react';
import type { GameSession, SessionSnapshot } from '@cah/protocol';

/** Estado atual da sessão; o componente re-renderiza a cada mudança. */
export function useSnapshot(session: GameSession): SessionSnapshot {
  return useSyncExternalStore(session.subscribe, session.getSnapshot);
}

/** Avisa antes de fechar/recarregar a aba (ex.: o anfitrião fecharia a sala de todos). */
export function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);
}
