import { MIN_PLAYERS } from '@cah/engine';
import styles from './StartButton.module.css';

interface StartButtonProps {
  connectedCount: number;
  /** Ausente para quem não é o anfitrião: o botão vira um aviso de espera. */
  onStart?: () => void;
}

/** Botão grande de fliperama para começar a partida, com o status embaixo. */
export function StartButton({ connectedCount, onStart }: StartButtonProps) {
  const canStart = connectedCount >= MIN_PLAYERS;
  const status = !onStart
    ? 'Aguardando o anfitrião começar…'
    : canStart
      ? 'Tudo pronto!'
      : `Aguardando jogadores (${connectedCount}/${MIN_PLAYERS})`;

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.start}
        disabled={!onStart || !canStart}
        onClick={onStart}
        aria-describedby="start-status"
      >
        Começar partida
      </button>
      <p id="start-status" className={styles.status}>
        {status}
      </p>
    </div>
  );
}
