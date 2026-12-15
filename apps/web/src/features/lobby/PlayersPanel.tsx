import { useState } from 'react';
import type { Skin } from '@cah/customization';
import { MAX_PLAYERS, MIN_PLAYERS, type PlayerId, type PublicPlayer } from '@cah/engine';
import { playerSkin } from '@/shared/skin';
import type { SocialActivity } from '@/shared/social';
import { LobbyPanel } from './LobbyPanel';
import { PlayerSpotlight } from './PlayerSpotlight';
import styles from './PlayersPanel.module.css';

interface PlayersPanelProps {
  players: readonly PublicPlayer[];
  skins: Readonly<Record<PlayerId, Skin>>;
  /** Quem está vendo a tela. */
  playerId: PlayerId;
  hostId: PlayerId | null;
  activity: SocialActivity;
  connectedCount: number;
  onEditSkin: () => void;
  /** Só o anfitrião recebe: mostra o ✕ para remover os outros. */
  onKick?: (player: PublicPlayer) => void;
}

/**
 * Coluna do meio: o boneco em destaque (o seu, ou de quem você clicar na lista),
 * o botão de personalizar e a lista de jogadores, que rola por dentro do painel.
 */
export function PlayersPanel({
  players,
  skins,
  playerId,
  hostId,
  activity,
  connectedCount,
  onEditSkin,
  onKick,
}: PlayersPanelProps) {
  const [selectedId, setSelectedId] = useState(playerId);
  // Se quem estava em destaque saiu da sala, volta para o próprio boneco.
  const spotlight =
    players.find((p) => p.id === selectedId) ??
    players.find((p) => p.id === playerId) ??
    players[0];
  const emptySlots = Math.max(0, MIN_PLAYERS - players.length);

  return (
    <LobbyPanel title={`Jogadores (${players.length}/${MAX_PLAYERS})`}>
      {spotlight && (
        <PlayerSpotlight
          player={spotlight}
          skin={playerSkin(skins, spotlight.id, players.indexOf(spotlight))}
          isHost={spotlight.id === hostId}
          activity={activity}
        />
      )}
      <button type="button" className={styles.customize} onClick={onEditSkin}>
        <span aria-hidden="true">🎨</span> Personalizar boneco
      </button>

      <ul className={styles.list} aria-label="Jogadores na sala">
        {players.map((player) => (
          <li key={player.id} className={styles.row}>
            <button
              type="button"
              className={player.id === playerId ? `${styles.player} ${styles.me}` : styles.player}
              aria-pressed={player.id === spotlight?.id}
              title="Ver o boneco"
              onClick={() => setSelectedId(player.id)}
            >
              <span
                className={player.connected ? styles.online : styles.offline}
                aria-label={player.connected ? 'conectado' : 'desconectado'}
              />
              <span className={styles.name}>{player.name}</span>
              {player.id === playerId && <span className={styles.tag}>(você)</span>}
              {player.id === hostId && <span className={styles.host}>· Anfitrião</span>}
            </button>
            {onKick && player.id !== playerId && (
              <button
                type="button"
                className={styles.kick}
                aria-label={`Remover ${player.name}`}
                onClick={() => onKick(player)}
              >
                ✕
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: emptySlots }, (_, slot) => (
          <li key={`vaga-${slot}`} className={`${styles.player} ${styles.empty}`}>
            <span className={styles.offline} aria-hidden="true" />
            Aguardando jogador…
          </li>
        ))}
      </ul>

      {connectedCount < MIN_PLAYERS && (
        <p className={styles.warning} role="status">
          <span aria-hidden="true">⚠️</span> São necessários {MIN_PLAYERS} jogadores para começar
        </p>
      )}
    </LobbyPanel>
  );
}
