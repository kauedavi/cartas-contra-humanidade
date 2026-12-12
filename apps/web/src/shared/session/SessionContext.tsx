import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { GameSession } from '@cah/protocol';
import { forgetRoom } from './identity';

interface SessionControl {
  /** Sessão atual (anfitrião ou jogador), ou `null` na tela inicial. */
  readonly session: GameSession | null;
  start(session: GameSession): void;
  /** Sai da sala (se ainda estiver nela) e volta à tela inicial. */
  end(): void;
}

const SessionContext = createContext<SessionControl | null>(null);

interface SessionProviderProps {
  /** Sessão retomada após um F5 (criada fora do React, para não duplicar no StrictMode). */
  initialSession: GameSession | null;
  children: ReactNode;
}

export function SessionProvider({ initialSession, children }: SessionProviderProps) {
  const [session, setSession] = useState(initialSession);

  const end = useCallback(() => {
    session?.leave();
    forgetRoom();
    setSession(null);
  }, [session]);

  const value = useMemo(() => ({ session, start: setSession, end }), [session, end]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionControl(): SessionControl {
  const control = useContext(SessionContext);
  if (!control) throw new Error('useSessionControl precisa estar dentro de <SessionProvider>');
  return control;
}
