import type { UnoCard } from '@cah/engine-uno';
import { sunCardImageUrl } from '@/scene/lite';
import styles from './SunCard.module.css';

/** `fill` ocupa a largura de quem a contém (a mão define o tamanho das cartas). */
export type SunCardSize = 'small' | 'normal' | 'large' | 'fill';

interface SunCardProps {
  card: UnoCard;
  size?: SunCardSize;
  /** Brilho pulsando em volta (a carta rara, Troca de Deck, na mão). */
  hasAura?: boolean;
}

/**
 * Face de uma carta do SUN, com o mesmo desenho das cartas da mesa 3D (pintado em canvas uma
 * vez por face e guardado como imagem). Os cantos mostram o ícone da cor, para quem não
 * distingue as cores. É só o desenho: o nome da carta vai no botão ou no texto em volta.
 */
export function SunCard({ card, size = 'normal', hasAura = false }: SunCardProps) {
  return (
    <img
      className={`${styles.card} ${styles[size]} ${hasAura ? styles.aura : ''}`}
      src={sunCardImageUrl(card)}
      alt=""
      draggable={false}
      aria-hidden="true"
    />
  );
}
