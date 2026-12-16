import { sunCardBackImageUrl } from '@/scene/lite';
import type { SunCardSize } from './SunCard';
import styles from './SunCard.module.css';

/** Verso das cartas do SUN (monte de compra), igual ao da mesa 3D. */
export function SunCardBack({ size = 'normal' }: { size?: SunCardSize }) {
  return (
    <img
      className={`${styles.card} ${styles[size]}`}
      src={sunCardBackImageUrl()}
      alt=""
      draggable={false}
      aria-hidden="true"
    />
  );
}
