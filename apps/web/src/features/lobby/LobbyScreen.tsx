import type { Skin } from '@cah/customization';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  type PlayerId,
  type PlayerView,
  type PublicPlayer,
} from '@cah/engine';
import { isHostSession, type GameSession } from '@cah/protocol';
import { useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { Button } from '@/shared/ui';
import { LobbyLineup } from './LobbyLineup';
import { SettingsPanel } from './SettingsPanel';
import { useInviteLink } from './useInviteLink';
import styles from './LobbyScreen.module.css';

/** Sem o anfitrião a sala para: ele confirma antes de sair se houver mais gente. */
const HOST_LEAVE_QUESTION =
  'Sair da sala? Sem você, os outros jogadores precisam que alguém assuma o controle para continuar.';

interface LobbyScreenProps {
  session: GameSession;
  view: PlayerView;
  skins: Readonly<Record<PlayerId, Skin>>;
  roomCode: string;
  /** Jogador que é o anfitrião (marcado na lista), se já se sabe. */
  hostId: PlayerId | null;
  /** Abre o editor de skin (RP-08). */
  onEditSkin: () => void;
}

/** Sala de espera: código para convidar, os bonecos e a lista de jogadores, e o botão de começar. */
export function LobbyScreen({
  session,
  view,
  skins,
  roomCode,
  hostId,
  onEditSkin,
}: LobbyScreenProps) {
  const { end } = useSessionControl();
  const invite = useInviteLink(roomCode);
  const host = isHostSession(session) ? session : null;
  const activity = useSocialActivity(session);

  const connectedCount = view.players.filter((p) => p.connected).length;
  const canStart = connectedCount >= MIN_PLAYERS;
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
      <section className={styles.invite}>
        <p className={styles.label}>Código da sala</p>
        <p className={styles.code}>{roomCode}</p>
        <Button variant="secondary" onClick={invite.copy}>
          {invite.isCopied ? 'Link copiado!' : 'Copiar link de convite'}
        </Button>
      </section>

      <section className={styles.lineup} aria-label="Bonecos">
        <LobbyLineup players={view.players} skins={skins} activity={activity} />
        <Button variant="secondary" onClick={onEditSkin}>
          🎨 Personalizar meu boneco
        </Button>
      </section>

      <div className={styles.columns}>
        <section className={styles.players} aria-label="Jogadores na sala">
          <h2>
            Jogadores ({view.players.length}/{MAX_PLAYERS})
          </h2>
          <ul className={styles.list}>
            {view.players.map((player) => (
              <li key={player.id} className={styles.player}>
                <span
                  className={player.connected ? styles.online : styles.offline}
                  aria-label={player.connected ? 'conectado' : 'desconectado'}
                />
                <span className={styles.name}>
                  {player.name}
                  {player.id === view.playerId && <small> (você)</small>}
                  {player.id === hostId && <small> 🏠 anfitrião</small>}
                </span>
                {host && player.id !== view.playerId && (
                  <button
                    type="button"
                    className={styles.kick}
                    aria-label={`Remover ${player.name}`}
                    onClick={() => kick(player)}
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <SettingsPanel
          settings={view.settings}
          onChange={
            host ? (settings) => host.command({ type: 'updateSettings', settings }) : undefined
          }
        />
      </div>

      <footer className={styles.footer}>
        {host ? (
          <>
            <Button disabled={!canStart} onClick={() => host.command({ type: 'startGame' })}>
              Começar partida
            </Button>
            {!canStart && (
              <p className={styles.hint}>São necessários {MIN_PLAYERS} jogadores conectados.</p>
            )}
          </>
        ) : (
          <p className={styles.hint}>Aguardando o anfitrião começar a partida…</p>
        )}
        <Button variant="secondary" onClick={leave}>
          Sair
        </Button>
      </footer>
    </main>
  );
}
