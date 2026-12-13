import { useState } from 'react';
import type { Skin } from '@cah/customization';
import type { GameSession } from '@cah/protocol';
import { HomeScreen } from '@/features/home';
import { HostLostOverlay } from '@/features/host-migration';
import { LobbyScreen } from '@/features/lobby';
import { MatchScreen } from '@/features/match';
import { SkinEditor } from '@/features/skin-editor';
import { SocialDock } from '@/features/social';
import { SessionProvider, useLeaveWarning, useSessionControl, useSnapshot } from '@/shared/session';
import { loadSavedSkin, saveSkin } from '@/shared/skin';
import { CLOSE_TEXT, REJECTION_TEXT } from '@/shared/text/messages';
import { StatusScreen } from './StatusScreen';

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
  return session ? <ActiveSession session={session} /> : <Home />;
}

/** Tela inicial com o editor do boneco (dá para personalizar antes de entrar numa sala). */
function Home() {
  const [skin, setSkin] = useState(loadSavedSkin);
  const [isEditing, setEditing] = useState(false);

  function saveEditedSkin(edited: Skin) {
    saveSkin(edited);
    setSkin(edited);
    setEditing(false);
  }

  return (
    <>
      <HomeScreen skin={skin} onEditSkin={() => setEditing(true)} />
      {isEditing && (
        <SkinEditor initialSkin={skin} onSave={saveEditedSkin} onClose={() => setEditing(false)} />
      )}
    </>
  );
}

/** Escolhe a tela conforme o estado da conexão e a fase da partida. */
function ActiveSession({ session }: { session: GameSession }) {
  const { end } = useSessionControl();
  const snapshot = useSnapshot(session);
  const { status, view, roomCode } = snapshot;
  /** Skin em edição (o editor está aberto) ou `null`. */
  const [editingSkin, setEditingSkin] = useState<Skin | null>(null);

  function saveEditedSkin(skin: Skin) {
    saveSkin(skin);
    session.setSkin(skin);
    setEditingSkin(null);
  }

  // Fechar a aba do anfitrião pausa a partida de todos (até alguém assumir): pede confirmação.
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
        <LobbyScreen
          session={session}
          view={view}
          skins={snapshot.skins}
          roomCode={roomCode}
          onEditSkin={() => setEditingSkin(loadSavedSkin())}
        />
      ) : (
        <MatchScreen
          session={session}
          view={view}
          skins={snapshot.skins}
          clockOffsetMs={snapshot.clockOffsetMs}
          lastError={snapshot.lastError}
        />
      )}
      <SocialDock
        session={session}
        playerId={view.playerId}
        players={view.players}
        skins={snapshot.skins}
        isActive={editingSkin === null}
        aimsWithPointer={view.phase.kind !== 'lobby'}
      />
      {editingSkin && (
        <SkinEditor
          initialSkin={editingSkin}
          onSave={saveEditedSkin}
          onClose={() => setEditingSkin(null)}
        />
      )}
      {/* Sem o anfitrião, a partida pausa e alguém pode assumir o controle (RF-07). */}
      {status === 'reconnecting' && <HostLostOverlay session={session} />}
    </>
  );
}
