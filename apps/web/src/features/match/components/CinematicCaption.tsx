import type { CinematicCaption as Caption } from '../table/cinematicCaption';
import styles from './CinematicCaption.module.css';

/** Legenda grande durante uma cena de cinema ("Carta da rodada", "Fulano ganhou!"...). */
export function CinematicCaption({ caption }: { caption: Caption }) {
  return (
    <div className={styles.caption} role="status">
      <p className={styles.title}>{caption.title}</p>
      {caption.subtitle && <p className={styles.subtitle}>{caption.subtitle}</p>}
    </div>
  );
}
