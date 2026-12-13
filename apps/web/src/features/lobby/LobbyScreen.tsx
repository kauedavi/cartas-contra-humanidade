import { useState } from 'react';
import type { Skin } from '@cah/customization';
import { MIN_PLAYERS, type PlayerId, type PlayerView } from '@cah/engine';
import { isHostSession, type GameSession } from '@cah/protocol';
import { inviteLink, useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { Button } from '@/shared/ui';
import { LobbyLineup } from './LobbyLineup';
import { SettingsPanel } from './SettingsPanel';
import styles from './LobbyScreen.module.css';

interface LobbyScreenProps {
  session: GameSession;
  view: PlayerView;
  skins: Readonly<Record<PlayerId, Skin>>;
  roomCode: string;
  /** Abre o editor de skin (RP-08). */
  onEditSkin: () => void;
}

/** Sala de espera: código para convidar, os bonecos e a lista de jogadores, e o botão de começar. */
export function LobbyScreen({ session, view, skins, roomCode, onEditSkin }: LobbyScreenProps) {
  const { end } = useSessionControl();
  const [copied, setCopied] = useState(false);
  const host = isHostSession(session) ? session : null;
  const activity = useSocialActivity(session);

  // Nesta etapa o anfitrião é sempre o primeiro lugar da mesa (quem criou a sala).
  const hostPlayerId = view.players[0]?.id;
  const connectedCount = view.players.filter((p) => p.connected).length;
  const canStart = connectedCount >= MIN_PLAYERS;

  async function copyInvite() {
    const link = inviteLink(roomCode);
    // A área de transferência só existe em https/localhost; em http na rede local, mostra o link.
    if (!window.isSecureContext) {
      window.prompt('Copie o link de convite:', link);
      return;
    }
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className={styles.screen}>
      <section className={styles.invite}>
        <p className={styles.label}>Código da sala</p>
        <p className={styles.code}>{roomCode}</p>
        <Button variant="secondary" onClick={copyInvite}>
          {copied ? 'Link copiado!' : 'Copiar link de convite'}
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
          <h2>Jogadores ({view.players.length}/10)</h2>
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
                  {player.id === hostPlayerId && <small> 👑 anfitrião</small>}
                </span>
                {host && player.id !== view.playerId && (
                  <button
                    type="button"
                    className={styles.kick}
                    aria-label={`Remover ${player.name}`}
                    onClick={() => host.command({ type: 'kick', playerId: player.id })}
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
        <Button variant="secondary" onClick={end}>
          {host ? 'Fechar sala' : 'Sair'}
        </Button>
      </footer>
    </main>
  );
}
