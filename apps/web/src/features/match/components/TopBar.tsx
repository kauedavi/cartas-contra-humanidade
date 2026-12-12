import type { PlayerView } from '@cah/engine';
import { Button } from '@/shared/ui';
import { czarIdOf, deadlineOf, nameOf, roundNumberOf } from '../matchView';
import { useCountdown } from '../useCountdown';
import styles from './TopBar.module.css';

/** Abaixo disso o relógio fica em destaque (está acabando o tempo). */
const LOW_TIME_SEC = 10;

interface TopBarProps {
  view: PlayerView;
  clockOffsetMs: number;
  isHost: boolean;
  onLeave: () => void;
}

/** Barra do topo: rodada, Czar, tempo restante, meta de pontos e botão de sair. */
export function TopBar({ view, clockOffsetMs, isHost, onLeave }: TopBarProps) {
  const secondsLeft = useCountdown(deadlineOf(view.phase), clockOffsetMs);
  const round = roundNumberOf(view.phase);
  const czarId = czarIdOf(view.phase);

  function confirmLeave() {
    const question = isHost
      ? 'Fechar a sala? A partida acaba para todos.'
      : 'Sair da partida? Seus pontos ficam guardados se você voltar.';
    if (window.confirm(question)) onLeave();
  }

  return (
    <header className={styles.bar}>
      {round !== null && <span className={styles.round}>Rodada {round}</span>}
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
      <Button variant="secondary" className={styles.leave} onClick={confirmLeave}>
        {isHost ? 'Fechar sala' : 'Sair'}
      </Button>
    </header>
  );
}
