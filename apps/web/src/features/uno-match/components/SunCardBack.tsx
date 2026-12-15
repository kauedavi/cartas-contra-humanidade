import type { SunCardSize } from './SunCard';
import styles from './SunCard.module.css';

/** Verso das cartas do SUN (monte de compra e cartas dos outros). */
export function SunCardBack({ size = 'normal' }: { size?: SunCardSize }) {
  return (
    <span className={`${styles.card} ${styles[size]} ${styles.back}`} aria-hidden="true">
      <span className={styles.lens}>
        <span className={styles.logo}>SUN</span>
      </span>
    </span>
  );
}
