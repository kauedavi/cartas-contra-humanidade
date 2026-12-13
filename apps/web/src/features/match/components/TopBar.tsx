import type { PlayerView } from '@cah/engine';
import { Button } from '@/shared/ui';
import { czarIdOf, deadlineOf, nameOf, roundNumberOf } from '../matchView';
import { useCountdown } from '../useCountdown';
import { useTimerTicks } from '../useMatchSounds';
import type { ViewMode } from '../useViewMode';
import styles from './TopBar.module.css';

/** Abaixo disso o relógio fica em destaque (está acabando o tempo). */
const LOW_TIME_SEC = 10;

interface TopBarProps {
  view: PlayerView;
  clockOffsetMs: number;
  isHost: boolean;
  onLeave: () => void;
  /** Troca entre mesa 3D e interface 2D; ausente quando o navegador não tem 3D. */
  viewToggle?: { mode: ViewMode; onToggle: () => void };
}

/** Barra do topo: rodada, Czar, tempo restante, meta de pontos e botão de sair. */
export function TopBar({ view, clockOffsetMs, isHost, onLeave, viewToggle }: TopBarProps) {
  const secondsLeft = useCountdown(deadlineOf(view.phase), clockOffsetMs);
  useTimerTicks(secondsLeft);
  const round = roundNumberOf(view.phase);
  const czarId = czarIdOf(view.phase);

  function confirmLeave() {
    const question = isHost
      ? 'Sair da sala? A partida pausa até outro jogador assumir o controle.'
      : 'Sair da partida? Você deixa a mesa e perde seus pontos e suas cartas.';
    if (window.confirm(question)) onLeave();
  }

  return (
    <header className={styles.bar}>
      {round !== null && <span className={styles.round}>Rodada {round}</span>}
      {round !== null && view.settings.ruleStyle === 'godIsDead' && (
        <span title="Sem Czar: todos votam na melhor resposta">💀 Deus Está Morto</span>
      )}
      {czarId && (
        <span>
          👑 Czar:{' '}
          <strong>{czarId === view.playerId ? 'você' : nameOf(view.players, czarId)}</strong>
        </span>
      )}
      <span className={styles.goal}>Meta: {view.settings.pointsToWin} pontos</span>
      {secondsLeft !== null && (
        <span
          className={secondsLeft <= LOW_TIME_SEC ? styles.timerLow : styles.timer}
          role="timer"
          aria-label={`${secondsLeft} segundos restantes`}
        >
          ⏱ {secondsLeft}s
        </span>
      )}
      <span className={styles.actions}>
        {viewToggle && (
          <Button variant="secondary" className={styles.action} onClick={viewToggle.onToggle}>
            {viewToggle.mode === '3d' ? 'Ver em 2D' : 'Ver em 3D'}
          </Button>
        )}
        <Button variant="secondary" className={styles.action} onClick={confirmLeave}>
          Sair
        </Button>
      </span>
    </header>
  );
}
