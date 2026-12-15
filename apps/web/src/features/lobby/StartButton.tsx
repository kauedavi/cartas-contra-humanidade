import styles from './StartButton.module.css';

interface StartButtonProps {
  connectedCount: number;
  /** Mínimo de jogadores conectados do jogo da sala. */
  minPlayers: number;
  /** Ausente para quem não é o anfitrião: o botão vira um aviso de espera. */
  onStart?: () => void;
}

/** Botão grande de fliperama para começar a partida, com o status embaixo. */
export function StartButton({ connectedCount, minPlayers, onStart }: StartButtonProps) {
  const canStart = connectedCount >= minPlayers;
  const status = !onStart
    ? 'Aguardando o anfitrião começar…'
    : canStart
      ? 'Tudo pronto!'
      : `Aguardando jogadores (${connectedCount}/${minPlayers})`;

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
