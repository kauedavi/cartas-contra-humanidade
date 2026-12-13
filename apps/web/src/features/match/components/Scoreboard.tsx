import type { PlayerId, PlayerView, PublicPlayer } from '@cah/engine';
import type { HostSession } from '@cah/protocol';
import { czarIdOf } from '../matchView';
import styles from './Scoreboard.module.css';

interface ScoreboardProps {
  view: PlayerView;
  /** Presente só no anfitrião: habilita o botão de remover jogador (RF-08). */
  host: HostSession | null;
  /** Quem é o anfitrião (todos veem quem controla a partida). */
  hostId: PlayerId | null;
}

/** Placar lateral, na ordem dos lugares da mesa, com a situação de cada um na rodada. */
export function Scoreboard({ view, host, hostId }: ScoreboardProps) {
  const czarId = czarIdOf(view.phase);
  const submitted = view.phase.kind === 'playing' ? view.phase.submittedIds : [];
  const voted = view.phase.kind === 'judging' ? view.phase.votedIds : [];

  function kick(player: PublicPlayer) {
    if (window.confirm(`Remover ${player.name} da sala?`)) {
      host?.command({ type: 'kick', playerId: player.id });
    }
  }

  return (
    <aside className={styles.board} aria-label="Placar">
      <h2 className={styles.title}>Placar</h2>
      <ul className={styles.list}>
        {view.players.map((player) => (
          <li key={player.id} className={player.connected ? styles.player : styles.offline}>
            <span className={styles.score}>{player.score}</span>
            <span className={styles.name}>
              {player.name}
              {player.id === view.playerId && <small> (você)</small>}
              {player.id === hostId && (
                <small role="img" aria-label="anfitrião" title="Anfitrião: controla a partida">
                  {' '}
                  🏠
                </small>
              )}
            </span>
            <PlayerBadge
              isCzar={player.id === czarId}
              hasPlayed={submitted.includes(player.id)}
              hasVoted={voted.includes(player.id)}
              player={player}
            />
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
    </aside>
  );
}

interface PlayerBadgeProps {
  player: PublicPlayer;
  isCzar: boolean;
  hasPlayed: boolean;
  hasVoted: boolean;
}

/** Ícone com a situação do jogador (um por vez, do mais importante para o menos). */
function PlayerBadge({ player, isCzar, hasPlayed, hasVoted }: PlayerBadgeProps) {
  if (!player.connected) return <Badge icon="📴" label="Desconectado" />;
  if (player.status === 'waiting') return <Badge icon="⏳" label="Entra na próxima rodada" />;
  if (isCzar) return <Badge icon="👑" label="Czar desta rodada" />;
  if (hasPlayed) return <Badge icon="✅" label="Já jogou" />;
  if (hasVoted) return <Badge icon="🗳️" label="Já votou" />;
  return null;
}

function Badge({ icon, label }: { icon: string; label: string }) {
  return (
    <span role="img" aria-label={label} title={label}>
      {icon}
    </span>
  );
}
