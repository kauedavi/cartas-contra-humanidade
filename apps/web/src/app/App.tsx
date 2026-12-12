import type { GameSession } from '@cah/protocol';
import { HomeScreen } from '@/features/home';
import { LobbyScreen } from '@/features/lobby';
import { MatchDebugScreen } from '@/features/match-debug';
import { SessionProvider, useLeaveWarning, useSessionControl, useSnapshot } from '@/shared/session';
import { CLOSE_TEXT, REJECTION_TEXT } from '@/shared/text/messages';
import { StatusScreen } from './StatusScreen';
import styles from './App.module.css';

/** Raiz da aplicação: sem sessão mostra a tela inicial; com sessão, a sala. */
export function App({ initialSession }: { initialSession: GameSession | null }) {
  return (
    <SessionProvider initialSession={initialSession}>
      <Router />
    </SessionProvider>
  );
}

function Router() {
  const { session } = useSessionControl();
  return session ? <ActiveSession session={session} /> : <HomeScreen />;
}

/** Escolhe a tela conforme o estado da conexão e a fase da partida. */
function ActiveSession({ session }: { session: GameSession }) {
  const { end } = useSessionControl();
  const snapshot = useSnapshot(session);
  const { status, view, roomCode } = snapshot;

  // Fechar a aba do anfitrião encerra a sala de todos: pede confirmação.
  useLeaveWarning(snapshot.isHost && status === 'connected');

  if (status === 'rejected' && snapshot.rejection) {
    return <StatusScreen message={REJECTION_TEXT[snapshot.rejection]} onBack={end} />;
  }
  if (status === 'closed') {
    return (
      <StatusScreen message={CLOSE_TEXT[snapshot.closeReason ?? 'connection-lost']} onBack={end} />
    );
  }
  if (!view) {
    return (
      <StatusScreen
        message={`Conectando à sala ${roomCode}…`}
        onBack={end}
        backLabel="Cancelar"
        loading
      />
    );
  }

  return (
    <>
      {view.phase.kind === 'lobby' ? (
        <LobbyScreen session={session} view={view} roomCode={roomCode} />
      ) : (
        <MatchDebugScreen
          session={session}
          view={view}
          clockOffsetMs={snapshot.clockOffsetMs}
          lastError={snapshot.lastError}
        />
      )}
      {status === 'reconnecting' && (
        <div className={styles.reconnecting} role="status">
          Conexão perdida. Tentando reconectar…
        </div>
      )}
    </>
  );
}
