import type { ReactNode } from 'react';
import type { HostSession } from '@cah/protocol';
import styles from './Scoreboard.module.css';

/** O que o placar precisa de cada jogador (vale para os dois jogos). */
export interface ScoreboardPlayer {
  readonly id: string;
  readonly name: string;
  readonly score: number;
  readonly connected: boolean;
}

interface ScoreboardProps<P extends ScoreboardPlayer> {
  /** Jogadores na ordem dos lugares da mesa. */
  players: readonly P[];
  /** O jogador desta tela. */
  playerId: string;
  /** Presente só no anfitrião: habilita o botão de remover jogador (RF-08). */
  host: HostSession | null;
  /** Quem é o anfitrião (todos veem quem controla a partida). */
  hostId: string | null;
  /** Ícone com a situação do jogador nesta rodada ou vez (cada jogo tem os seus). */
  renderBadge?: (player: P) => ReactNode;
}

/** Placar lateral, na ordem dos lugares da mesa, com a situação de cada um. */
export function Scoreboard<P extends ScoreboardPlayer>({
  players,
  playerId,
  host,
  hostId,
  renderBadge,
}: ScoreboardProps<P>) {
  function kick(player: P) {
    if (window.confirm(`Remover ${player.name} da sala?`)) {
      host?.command({ type: 'kick', playerId: player.id });
    }
  }

  return (
    <aside className={styles.board} aria-label="Placar">
      <h2 className={styles.title}>Placar</h2>
      <ul className={styles.list}>
        {players.map((player) => (
          <li key={player.id} className={player.connected ? styles.player : styles.offline}>
            <span className={styles.score}>{player.score}</span>
            <span className={styles.name}>
              {player.name}
              {player.id === playerId && <small> (você)</small>}
              {player.id === hostId && (
                <small role="img" aria-label="anfitrião" title="Anfitrião: controla a partida">
                  {' '}
                  🏠
                </small>
              )}
            </span>
            {renderBadge?.(player)}
            {host && player.id !== playerId && (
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

/** Ícone com texto acessível, para a situação de um jogador no placar. */
export function StatusBadge({ icon, label }: { icon: string; label: string }) {
  return (
    <span role="img" aria-label={label} title={label}>
      {icon}
    </span>
  );
}
