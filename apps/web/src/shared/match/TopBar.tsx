import type { ReactNode } from 'react';
import { Button, useToolbarSlot } from '@/shared/ui';
import { useCountdown } from './useCountdown';
import { useTimerTicks } from './useTimerTicks';
import styles from './TopBar.module.css';

/** Abaixo disso o relógio fica em destaque (está acabando o tempo). */
const LOW_TIME_SEC = 10;

interface TopBarProps {
  /** Prazo da vez ou da fase atual (relógio do anfitrião), ou `null` sem prazo. */
  deadline: number | null;
  clockOffsetMs: number;
  isHost: boolean;
  onLeave: () => void;
  /** Troca entre mesa 3D e interface 2D; ausente quando o navegador não tem 3D. */
  viewToggle?: { mode: '3d' | '2d'; onToggle: () => void };
  /** Informações do jogo (rodada, de quem é a vez, meta...), mostradas antes do relógio. */
  children?: ReactNode;
}

/** Barra do topo da partida, igual nos dois jogos: informações do jogo, relógio e botões. */
export function TopBar({
  deadline,
  clockOffsetMs,
  isHost,
  onLeave,
  viewToggle,
  children,
}: TopBarProps) {
  const secondsLeft = useCountdown(deadline, clockOffsetMs);
  const extras = useToolbarSlot();
  useTimerTicks(secondsLeft);

  function confirmLeave() {
    const question = isHost
      ? 'Sair da sala? A partida pausa até outro jogador assumir o controle.'
      : 'Sair da partida? Você deixa a mesa e perde seus pontos e suas cartas.';
    if (window.confirm(question)) onLeave();
  }

  return (
    <header className={styles.bar}>
      {children}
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
        {extras}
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
