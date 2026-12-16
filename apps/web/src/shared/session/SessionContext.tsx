import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { GameSession } from '@cah/protocol';
import type { AdminRoom } from '@/shared/admin';
import { forgetRoom } from './identity';

interface SessionControl {
  /** Sessão atual (anfitrião ou jogador), ou `null` na tela inicial. */
  readonly session: GameSession | null;
  /** A sala de admin (bots e ferramentas de teste), quando a sessão é dela. */
  readonly admin: AdminRoom | null;
  start(session: GameSession, admin?: AdminRoom): void;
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
  const [current, setCurrent] = useState<{ session: GameSession | null; admin: AdminRoom | null }>({
    session: initialSession,
    admin: null,
  });
  const { session, admin } = current;

  const start = useCallback((next: GameSession, nextAdmin?: AdminRoom) => {
    setCurrent({ session: next, admin: nextAdmin ?? null });
  }, []);

  const end = useCallback(() => {
    session?.leave();
    forgetRoom();
    setCurrent({ session: null, admin: null });
  }, [session]);

  const value = useMemo(() => ({ session, admin, start, end }), [session, admin, start, end]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionControl(): SessionControl {
  const control = useContext(SessionContext);
  if (!control) throw new Error('useSessionControl precisa estar dentro de <SessionProvider>');
  return control;
}
