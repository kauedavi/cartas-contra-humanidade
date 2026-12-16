import { useState } from 'react';
import type { Skin } from '@cah/customization';
import { isCahError, isUnoError, type GameSession } from '@cah/protocol';
import { AdminTools } from '@/features/admin';
import { CreditsDialog } from '@/features/credits';
import { HomeScreen } from '@/features/home';
import { HostLostOverlay } from '@/features/host-migration';
import { LobbyScreen } from '@/features/lobby';
import { MatchScreen } from '@/features/match';
import { SkinEditor } from '@/features/skin-editor';
import { SocialDock } from '@/features/social';
import { UnoMatchScreen } from '@/features/uno-match';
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
  const { session, admin } = useSessionControl();
  if (!session) return <Home />;
  if (!admin) return <ActiveSession session={session} />;
  // Na sala de admin (ADM23), a barra do topo ganha o menu "Admin".
  return (
    <AdminTools room={admin}>
      <ActiveSession session={session} />
    </AdminTools>
  );
}

/** Tela inicial com o editor do boneco (dá para personalizar antes de entrar numa sala). */
function Home() {
  const [skin, setSkin] = useState(loadSavedSkin);
  const [isEditing, setEditing] = useState(false);
  const [isShowingCredits, setShowingCredits] = useState(false);

  function saveEditedSkin(edited: Skin) {
    saveSkin(edited);
    setSkin(edited);
    setEditing(false);
  }

  return (
    <>
      <HomeScreen
        skin={skin}
        onEditSkin={() => setEditing(true)}
        onShowCredits={() => setShowingCredits(true)}
      />
      {isEditing && (
        <SkinEditor initialSkin={skin} onSave={saveEditedSkin} onClose={() => setEditing(false)} />
      )}
      {isShowingCredits && <CreditsDialog onClose={() => setShowingCredits(false)} />}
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
  const [isShowingCredits, setShowingCredits] = useState(false);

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
    // Voltando depois de um F5 e a sala sumiu: o anfitrião saiu e alguém pode assumir.
    const isWaitingForHost = status === 'reconnecting';
    return (
      <StatusScreen
        message={
          isWaitingForHost ? `Voltando para a sala ${roomCode}…` : `Conectando à sala ${roomCode}…`
        }
        hint={
          isWaitingForHost
            ? 'O anfitrião não está respondendo. Se ele saiu (ou era você e a página recarregou), a partida volta quando outro jogador clicar em “Assumir controle”.'
            : undefined
        }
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
          hostId={snapshot.hostId}
          onEditSkin={() => setEditingSkin(loadSavedSkin())}
        />
      ) : view.game === 'cah' ? (
        <MatchScreen
          session={session}
          view={view}
          skins={snapshot.skins}
          clockOffsetMs={snapshot.clockOffsetMs}
          lastError={
            snapshot.lastError && isCahError(snapshot.lastError) ? snapshot.lastError : null
          }
          hostId={snapshot.hostId}
        />
      ) : (
        <UnoMatchScreen
          session={session}
          view={view}
          skins={snapshot.skins}
          clockOffsetMs={snapshot.clockOffsetMs}
          lastError={
            snapshot.lastError && isUnoError(snapshot.lastError) ? snapshot.lastError : null
          }
          hostId={snapshot.hostId}
        />
      )}
      <SocialDock
        session={session}
        playerId={view.playerId}
        players={view.players}
        skins={snapshot.skins}
        isActive={editingSkin === null && !isShowingCredits}
        aimsWithPointer={view.phase.kind !== 'lobby'}
        onShowCredits={() => setShowingCredits(true)}
      />
      {editingSkin && (
        <SkinEditor
          initialSkin={editingSkin}
          onSave={saveEditedSkin}
          onClose={() => setEditingSkin(null)}
        />
      )}
      {isShowingCredits && <CreditsDialog onClose={() => setShowingCredits(false)} />}
      {/* Sem o anfitrião, a partida pausa e alguém pode assumir o controle (RF-07). */}
      {status === 'reconnecting' && <HostLostOverlay session={session} />}
    </>
  );
}
