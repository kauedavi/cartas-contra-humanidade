import { isWild, type UnoCard } from '@cah/engine-uno';
import { COLOR_INFO, cardSymbol } from '../unoMatchView';
import styles from './SunCard.module.css';

export type SunCardSize = 'small' | 'normal' | 'large';

interface SunCardProps {
  card: UnoCard;
  size?: SunCardSize;
}

/**
 * Face de uma carta do SUN, desenhada só com CSS (visual próprio: moldura escura, brilho neon,
 * lente diagonal com o número). Os cantos mostram o ícone da cor, para quem não distingue as cores.
 * É só o desenho: o nome da carta vai no botão ou no texto em volta.
 */
export function SunCard({ card, size = 'normal' }: SunCardProps) {
  const symbol = cardSymbol(card);
  const look = isWild(card) ? card.kind : card.color;
  // 6 e 9 ganham um traço embaixo, para não se confundirem de ponta-cabeça.
  const isAmbiguous = card.kind === 'number' && (card.value === 6 || card.value === 9);
  const icon = isWild(card) ? '' : COLOR_INFO[card.color].icon;
  const corner = (
    <>
      <span className={isAmbiguous ? styles.underline : undefined}>{symbol}</span>
      <span>{icon}</span>
    </>
  );

  return (
    <span className={`${styles.card} ${styles[size]} ${styles[look]}`} aria-hidden="true">
      <span className={styles.corner}>{corner}</span>
      <span className={styles.lens}>
        <span className={isAmbiguous ? `${styles.symbol} ${styles.underline}` : styles.symbol}>
          {symbol}
        </span>
      </span>
      <span className={`${styles.corner} ${styles.cornerEnd}`}>{corner}</span>
    </span>
  );
}
