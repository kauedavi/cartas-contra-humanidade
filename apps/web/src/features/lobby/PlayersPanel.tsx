import { useState } from 'react';
import type { Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import { playerSkin } from '@/shared/skin';
import type { SocialActivity } from '@/shared/social';
import { LobbyPanel } from './LobbyPanel';
import type { PlayerLimits } from './playerLimits';
import { PlayerSpotlight, type LobbyPlayer } from './PlayerSpotlight';
import styles from './PlayersPanel.module.css';

interface PlayersPanelProps {
  players: readonly LobbyPlayer[];
  /** Mínimo e máximo de jogadores do jogo da sala. */
  limits: PlayerLimits;
  skins: Readonly<Record<PlayerId, Skin>>;
  /** Quem está vendo a tela. */
  playerId: PlayerId;
  hostId: PlayerId | null;
  activity: SocialActivity;
  connectedCount: number;
  onEditSkin: () => void;
  /** Só o anfitrião recebe: mostra o ✕ para remover os outros. */
  onKick?: (player: LobbyPlayer) => void;
}

/**
 * Coluna do meio: o boneco em destaque (o seu, ou de quem você clicar na lista),
 * o botão de personalizar e a lista de jogadores, que rola por dentro do painel.
 */
export function PlayersPanel({
  players,
  limits,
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
  const emptySlots = Math.max(0, limits.min - players.length);

  return (
    <LobbyPanel title={`Jogadores (${players.length}/${limits.max})`}>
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

      {connectedCount < limits.min && (
        <p className={styles.warning} role="status">
          <span aria-hidden="true">⚠️</span> São necessários {limits.min} jogadores para começar
        </p>
      )}
    </LobbyPanel>
  );
}
