import type { Skin } from '@cah/customization';
import { MIN_PLAYERS, type PlayerId, type PublicPlayer } from '@cah/engine';
import { isHostSession, type GameSession, type GameView } from '@cah/protocol';
import { useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { DeckPicker } from './DeckPicker';
import { GamePicker } from './GamePicker';
import { LobbyPanel } from './LobbyPanel';
import { PlayersPanel } from './PlayersPanel';
import { RoomBanner } from './RoomBanner';
import { SettingsPanel } from './SettingsPanel';
import { StartButton } from './StartButton';
import styles from './LobbyScreen.module.css';

/** Sem o anfitrião a sala para: ele confirma antes de sair se houver mais gente. */
const HOST_LEAVE_QUESTION =
  'Sair da sala? Sem você, os outros jogadores precisam que alguém assuma o controle para continuar.';

interface LobbyScreenProps {
  session: GameSession;
  view: GameView;
  skins: Readonly<Record<PlayerId, Skin>>;
  roomCode: string;
  /** Jogador que é o anfitrião (marcado na lista), se já se sabe. */
  hostId: PlayerId | null;
  /** Abre o editor de skin (RP-08). */
  onEditSkin: () => void;
}

/**
 * Sala de espera em três colunas: o jogo e os pacotes, os jogadores (com o boneco em destaque)
 * e as regras. O código da sala fica no letreiro do topo e o botão de começar, embaixo.
 */
export function LobbyScreen({
  session,
  view,
  skins,
  roomCode,
  hostId,
  onEditSkin,
}: LobbyScreenProps) {
  const { end } = useSessionControl();
  const host = isHostSession(session) ? session : null;
  const activity = useSocialActivity(session);
  const settings = view.settings;

  const connectedCount = view.players.filter((p) => p.connected).length;
  const hasOthersConnected = connectedCount > 1;

  function kick(player: PublicPlayer) {
    if (window.confirm(`Remover ${player.name} da sala?`)) {
      host?.command({ type: 'kick', playerId: player.id });
    }
  }

  function leave() {
    if (host && hasOthersConnected && !window.confirm(HOST_LEAVE_QUESTION)) return;
    end();
  }

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <RoomBanner roomCode={roomCode} />
        <p className={styles.connected}>
          <span aria-hidden="true">👤</span>{' '}
          <strong>
            {connectedCount} {connectedCount === 1 ? 'jogador conectado' : 'jogadores conectados'}
          </strong>{' '}
          (mín. {MIN_PLAYERS})
        </p>
      </header>

      <div className={styles.columns}>
        <LobbyPanel title="Escolher jogo" subtitle="Modo de jogo" icon="🕹️" tone="accent">
          <GamePicker activeGame={view.game} />
          <DeckPicker
            excludedDeckIds={settings.excludedDeckIds}
            onChange={
              host
                ? (excludedDeckIds) =>
                    host.command({
                      type: 'updateSettings',
                      settings: { ...settings, excludedDeckIds },
                    })
                : undefined
            }
          />
        </LobbyPanel>

        <PlayersPanel
          players={view.players}
          skins={skins}
          playerId={view.playerId}
          hostId={hostId}
          activity={activity}
          connectedCount={connectedCount}
          onEditSkin={onEditSkin}
          onKick={host ? kick : undefined}
        />

        <div className={styles.side}>
          <SettingsPanel
            settings={settings}
            onChange={
              host ? (next) => host.command({ type: 'updateSettings', settings: next }) : undefined
            }
          />
          <StartButton
            connectedCount={connectedCount}
            onStart={host ? () => host.command({ type: 'startGame' }) : undefined}
          />
        </div>
      </div>

      <footer className={styles.footer}>
        <button type="button" className={styles.leave} onClick={leave}>
          Sair
        </button>
      </footer>
    </main>
  );
}
