import type { Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import { isHostSession, type GameSession, type GameView, type HostSession } from '@cah/protocol';
import { useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { useToolbarSlot } from '@/shared/ui';
import { DeckPicker } from './DeckPicker';
import { SunPackPicker } from './SunPackPicker';
import { GamePicker } from './GamePicker';
import { LobbyPanel } from './LobbyPanel';
import { PLAYER_LIMITS } from './playerLimits';
import type { LobbyPlayer } from './PlayerSpotlight';
import { PlayersPanel } from './PlayersPanel';
import { RoomBanner } from './RoomBanner';
import { SettingsPanel } from './SettingsPanel';
import { StartButton } from './StartButton';
import { UnoSettingsPanel } from './UnoSettingsPanel';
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
  const toolbarExtras = useToolbarSlot();
  const limits = PLAYER_LIMITS[view.game];

  const connectedCount = view.players.filter((p) => p.connected).length;
  const hasOthersConnected = connectedCount > 1;

  function kick(player: LobbyPlayer) {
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
        {toolbarExtras && <div className={styles.toolbar}>{toolbarExtras}</div>}
        <RoomBanner roomCode={roomCode} />
        <p className={styles.connected}>
          <span aria-hidden="true">👤</span>{' '}
          <strong>
            {connectedCount} {connectedCount === 1 ? 'jogador conectado' : 'jogadores conectados'}
          </strong>{' '}
          (mín. {limits.min})
        </p>
      </header>

      <div className={styles.columns}>
        <LobbyPanel title="Escolher jogo" subtitle="Modo de jogo" icon="🕹️" tone="accent">
          <GamePicker
            activeGame={view.game}
            onSelect={host ? (game) => host.command({ type: 'selectGame', game }) : undefined}
          />
          {view.game === 'cah' && (
            <DeckPicker
              excludedDeckIds={view.settings.excludedDeckIds}
              onChange={
                host
                  ? (excludedDeckIds) =>
                      host.command({
                        type: 'updateSettings',
                        game: 'cah',
                        settings: { ...view.settings, excludedDeckIds },
                      })
                  : undefined
              }
            />
          )}
          {view.game === 'uno' && (
            <SunPackPicker
              packs={view.settings.packs}
              onChange={
                host
                  ? (packs) =>
                      host.command({
                        type: 'updateSettings',
                        game: 'uno',
                        settings: { ...view.settings, packs },
                      })
                  : undefined
              }
            />
          )}
        </LobbyPanel>

        <PlayersPanel
          players={view.players}
          limits={limits}
          skins={skins}
          playerId={view.playerId}
          hostId={hostId}
          activity={activity}
          connectedCount={connectedCount}
          onEditSkin={onEditSkin}
          onKick={host ? kick : undefined}
        />

        <div className={styles.side}>
          <GameSettings view={view} host={host} />
          <StartButton
            connectedCount={connectedCount}
            minPlayers={limits.min}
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

/** Painel de regras do jogo da sala; só o anfitrião pode mudar. */
function GameSettings({ view, host }: { view: GameView; host: HostSession | null }) {
  if (view.game === 'uno') {
    return (
      <UnoSettingsPanel
        settings={view.settings}
        onChange={
          host
            ? (settings) => host.command({ type: 'updateSettings', game: 'uno', settings })
            : undefined
        }
      />
    );
  }
  return (
    <SettingsPanel
      settings={view.settings}
      onChange={
        host
          ? (settings) => host.command({ type: 'updateSettings', game: 'cah', settings })
          : undefined
      }
    />
  );
}
