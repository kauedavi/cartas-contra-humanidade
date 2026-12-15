import { COLOR_INFO, directionLabel, type TurnPhase } from '../unoMatchView';
import styles from './TurnStatus.module.css';

/**
 * Estado da vez (RUV-5, RUV-6): a cor atual com ícone e nome (nunca só a cor), o sentido e o
 * acúmulo de +2/+4, se houver.
 */
export function TurnStatus({ turn }: { turn: TurnPhase }) {
  const color = COLOR_INFO[turn.color];
  return (
    <div className={styles.status}>
      <p className={`${styles.color} ${styles[turn.color]}`}>
        <span aria-hidden="true">{color.icon}</span> Cor: <strong>{color.label}</strong>
      </p>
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
