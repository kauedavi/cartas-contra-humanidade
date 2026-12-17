import { COLOR_INFO, directionLabel, type TurnPhase } from '../unoMatchView';
import styles from './TurnStatus.module.css';

/**
 * Estado da vez (RUV-5, RUV-6): a cor atual com ícone e nome (nunca só a cor), o sentido e o
 * acúmulo de compras, se houver. No Apagão Solar (seção 2.7.4) a cor fica escondida.
 */
export function TurnStatus({ turn }: { turn: TurnPhase }) {
  return (
    <div className={styles.status}>
      {turn.color === null ? (
        <p className={`${styles.color} ${styles.hidden}`}>
          <span aria-hidden="true">?</span> Cor: <strong>escondida (Apagão Solar)</strong>
        </p>
      ) : (
        <p className={`${styles.color} ${styles[turn.color]}`}>
          <span aria-hidden="true">{COLOR_INFO[turn.color].icon}</span> Cor:{' '}
          <strong>{COLOR_INFO[turn.color].label}</strong>
        </p>
      )}
      <p
        className={turn.direction === 1 ? styles.clockwise : styles.counter}
        aria-label={directionLabel(turn.direction)}
      >
        <span aria-hidden="true">{turn.direction === 1 ? '↻' : '↺'}</span>{' '}
        {turn.direction === 1 ? 'Horário' : 'Anti-horário'}
      </p>
      {turn.drawPenalty > 0 && (
        <p className={styles.penalty} role="status">
          Acumulado: <strong>+{turn.drawPenalty}</strong>
        </p>
      )}
    </div>
  );
}
